use serde::{Deserialize, Serialize};
use wasm_bindgen::JsCast;
use wasm_bindgen_futures::JsFuture;
use web_sys::{AbortController, Headers, Request, RequestInit, RequestMode, Response};

use crate::data::{
    ArchDecision, AuditEntry, GraphEdge, GraphNode, RecommendedAction, RiskItem, ServiceHealth,
};

const STORAGE_KEY_URL: &str = "sentinel_mcp_url";
const REQUEST_TIMEOUT_MS: i32 = 12_000;
const MAX_SNAPSHOT_BYTES: usize = 2 * 1024 * 1024;
const MAX_EXECUTE_BYTES: usize = 64 * 1024;

#[derive(Clone, PartialEq, Eq, Debug)]
pub enum McpStatus {
    Disconnected,
    Connecting,
    Connected { mode: String, site_url: String, latency_ms: u32, release: String },
    Error(String),
}

#[derive(Clone, Debug, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct LiveSnapshot {
    pub mode: String,
    pub site_url: String,
    #[allow(dead_code)]
    pub project_key: String,
    pub release_name: String,
    #[allow(dead_code)]
    pub synced_at: String,
    pub latency_ms: u32,
    pub base_score: i32,
    pub risks: Vec<RiskItem>,
    pub nodes: Vec<GraphNode>,
    pub edges: Vec<GraphEdge>,
    pub decisions: Vec<ArchDecision>,
    pub actions: Vec<RecommendedAction>,
    pub services: Vec<ServiceHealth>,
    pub audit_logs: Vec<AuditEntry>,
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
struct ExecuteRequest {
    action_id: String,
    target_key: String,
    title: String,
}

#[derive(Clone, Debug, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ExecuteResponse {
    pub audit_entry: AuditEntry,
}

pub fn load_saved_url() -> String {
    web_sys::window()
        .and_then(|w| w.local_storage().ok().flatten())
        .and_then(|s| s.get_item(STORAGE_KEY_URL).ok().flatten())
        .filter(|u| !u.trim().is_empty())
        .unwrap_or_else(|| "http://127.0.0.1:3001".to_string())
}

pub fn save_url(url: &str) {
    if let Some(storage) = web_sys::window().and_then(|w| w.local_storage().ok().flatten()) {
        let _ = storage.set_item(STORAGE_KEY_URL, url.trim());
    }
}

pub fn validate_server_url(raw: &str) -> Result<String, String> {
    let trimmed = raw.trim().trim_end_matches('/');
    if trimmed.is_empty() {
        return Err("Enter an MCP server URL".to_string());
    }
    if trimmed
        .chars()
        .any(|c| c.is_whitespace() || c.is_control() || matches!(c, '?' | '#' | '\\'))
    {
        return Err("Server URL cannot contain spaces, control chars, query, fragment, or backslashes".to_string());
    }
    let lower = trimmed.to_ascii_lowercase();
    let (scheme, rest) = if lower.starts_with("https://") {
        ("https", &trimmed[8..])
    } else if lower.starts_with("http://") {
        ("http", &trimmed[7..])
    } else {
        return Err("Use https:// (or http://127.0.0.1 / [::1] / localhost)".to_string());
    };
    let authority = rest.split('/').next().unwrap_or("");
    if authority.is_empty() || authority.contains('@') {
        return Err("Enter a valid server URL without embedded credentials".to_string());
    }

    let (host, port_opt) = if let Some(after_open) = authority.strip_prefix('[') {
        let Some((ipv6, tail)) = after_open.split_once(']') else {
            return Err("Invalid IPv6 host in server URL".to_string());
        };
        if ipv6.is_empty() {
            return Err("Enter a valid host in server URL".to_string());
        }
        let port_str = if tail.is_empty() {
            None
        } else if let Some(p) = tail.strip_prefix(':') {
            Some(p)
        } else {
            return Err("Invalid port syntax after IPv6 host".to_string());
        };
        (format!("[{}]", ipv6.to_ascii_lowercase()), port_str)
    } else if let Some((h, p)) = authority.split_once(':') {
        if p.contains(':') {
            return Err("Wrap IPv6 addresses in brackets, e.g. http://[::1]:3001".to_string());
        }
        (h.to_ascii_lowercase(), Some(p))
    } else {
        (authority.to_ascii_lowercase(), None)
    };

    if host.is_empty() {
        return Err("Enter a valid server host".to_string());
    }
    if let Some(port_s) = port_opt {
        if port_s.is_empty() || !port_s.chars().all(|c| c.is_ascii_digit()) {
            return Err("Server URL port must be numeric (1–65535)".to_string());
        }
        match port_s.parse::<u16>() {
            Ok(p) if p >= 1 => {}
            _ => return Err("Server URL port must be between 1 and 65535".to_string()),
        }
    }

    if scheme == "http" && host != "localhost" && host != "127.0.0.1" && host != "[::1]" {
        return Err("Use https:// (or http://127.0.0.1 / [::1] / localhost)".to_string());
    }
    let path = &rest[authority.len()..];
    Ok(format!("{scheme}://{host}{}{path}", port_opt.map(|p| format!(":{p}")).unwrap_or_default()))
}

fn check_content_length(resp: &Response, max_bytes: usize) -> Result<(), String> {
    if let Ok(Some(cl)) = resp.headers().get("content-length") {
        if let Ok(bytes) = cl.trim().parse::<usize>() {
            if bytes > max_bytes {
                return Err(format!("Response exceeds {} KB safety limit", max_bytes / 1024));
            }
        }
    }
    Ok(())
}

fn format_json_err(text: &str, fallback: &str) -> String {
    if let Ok(v) = serde_json::from_str::<serde_json::Value>(text) {
        if let Some(msg) = v.get("error").or_else(|| v.get("message")).and_then(|x| x.as_str()) {
            let clean: String = msg
                .chars()
                .filter(|c| !c.is_control())
                .take(160)
                .collect();
            let clean = clean.trim();
            if !clean.is_empty() {
                return format!("{fallback}: {clean}");
            }
        }
    }
    fallback.to_string()
}

struct TimeoutGuard {
    controller: Option<AbortController>,
    timer_id: Option<i32>,
    _cb: Option<wasm_bindgen::closure::Closure<dyn FnMut()>>,
}

impl TimeoutGuard {
    fn new(ms: i32) -> Self {
        let Ok(controller) = AbortController::new() else {
            return Self { controller: None, timer_id: None, _cb: None };
        };
        let abort_ctrl = controller.clone();
        let cb = wasm_bindgen::closure::Closure::once(move || {
            abort_ctrl.abort();
        });
        let timer_id = web_sys::window().and_then(|win| {
            win.set_timeout_with_callback_and_timeout_and_arguments_0(
                cb.as_ref().unchecked_ref(),
                ms,
            )
            .ok()
        });
        Self { controller: Some(controller), timer_id, _cb: Some(cb) }
    }

    fn signal(&self) -> Option<web_sys::AbortSignal> {
        self.controller.as_ref().map(|c| c.signal())
    }

    fn aborted(&self) -> bool {
        self.controller.as_ref().is_some_and(|c| c.signal().aborted())
    }
}

impl Drop for TimeoutGuard {
    fn drop(&mut self) {
        if let (Some(win), Some(id)) = (web_sys::window(), self.timer_id.take()) {
            win.clear_timeout_with_handle(id);
        }
    }
}

fn build_headers(token: &str, json_body: bool) -> Result<Headers, String> {
    let headers = Headers::new().map_err(|_| "Failed to create headers".to_string())?;
    headers
        .set("Accept", "application/json")
        .map_err(|_| "Failed to set Accept header".to_string())?;
    if json_body {
        headers
            .set("Content-Type", "application/json")
            .map_err(|_| "Failed to set Content-Type".to_string())?;
    }
    let t = token.trim();
    if !t.is_empty() {
        headers
            .set("Authorization", &format!("Bearer {}", t))
            .map_err(|_| "Failed to set Authorization header".to_string())?;
    }
    Ok(headers)
}

pub async fn fetch_snapshot(base_url: &str, token: &str) -> Result<LiveSnapshot, String> {
    let clean_url = validate_server_url(base_url)?;
    let endpoint = format!("{}/api/snapshot", clean_url);

    let timeout = TimeoutGuard::new(REQUEST_TIMEOUT_MS);
    let opts = RequestInit::new();
    opts.set_method("GET");
    opts.set_mode(RequestMode::Cors);
    if let Some(sig) = timeout.signal() {
        opts.set_signal(Some(&sig));
    }
    let headers = build_headers(token, false)?;
    opts.set_headers(&headers);

    let request = Request::new_with_str_and_init(&endpoint, &opts)
        .map_err(|_| "Invalid request URL".to_string())?;

    let win = web_sys::window().ok_or_else(|| "No browser window".to_string())?;
    let resp_value = JsFuture::from(win.fetch_with_request(&request))
        .await
        .map_err(|_| {
            if timeout.aborted() {
                "Connection timed out (12s). Check that the MCP server is running.".to_string()
            } else {
                "Cannot reach MCP server (check URL & MCP_ALLOWED_ORIGIN)".to_string()
            }
        })?;
    let resp: Response = resp_value
        .dyn_into()
        .map_err(|_| "Invalid fetch response".to_string())?;

    if resp.status() == 401 {
        return Err("Unauthorized (check Bearer token)".to_string());
    }
    if resp.status() == 404 {
        return Err("Endpoint /api/snapshot not found (check server version)".to_string());
    }
    if !resp.ok() {
        let fallback = format!("MCP server returned HTTP {}", resp.status());
        let body = match resp.text() {
            Ok(p) => JsFuture::from(p).await.ok().and_then(|v| v.as_string()).unwrap_or_default(),
            Err(_) => String::new(),
        };
        return Err(format_json_err(&body, &fallback));
    }

    check_content_length(&resp, MAX_SNAPSHOT_BYTES)?;

    let text_js = JsFuture::from(resp.text().map_err(|_| "Read failed".to_string())?)
        .await
        .map_err(|_| "Failed reading response body".to_string())?;
    let text = text_js
        .as_string()
        .ok_or_else(|| "Expected JSON string".to_string())?;
    if text.len() > MAX_SNAPSHOT_BYTES {
        return Err(format!(
            "Snapshot response exceeds {} KB safety limit",
            MAX_SNAPSHOT_BYTES / 1024
        ));
    }

    serde_json::from_str::<LiveSnapshot>(&text)
        .map_err(|_| "Snapshot JSON schema mismatch".to_string())
}

pub async fn execute_remote_action(
    base_url: &str,
    token: &str,
    action_id: &str,
    target_key: &str,
    title: &str,
) -> Result<AuditEntry, String> {
    let clean_url = validate_server_url(base_url)?;
    let endpoint = format!("{}/api/actions/execute", clean_url);

    let body_json = serde_json::to_string(&ExecuteRequest {
        action_id: action_id.to_string(),
        target_key: target_key.to_string(),
        title: title.to_string(),
    })
    .map_err(|_| "Failed serializing request".to_string())?;

    let timeout = TimeoutGuard::new(REQUEST_TIMEOUT_MS);
    let opts = RequestInit::new();
    opts.set_method("POST");
    opts.set_mode(RequestMode::Cors);
    if let Some(sig) = timeout.signal() {
        opts.set_signal(Some(&sig));
    }
    let headers = build_headers(token, true)?;
    opts.set_headers(&headers);
    opts.set_body(&wasm_bindgen::JsValue::from_str(&body_json));

    let request = Request::new_with_str_and_init(&endpoint, &opts)
        .map_err(|_| "Invalid request URL".to_string())?;

    let win = web_sys::window().ok_or_else(|| "No browser window".to_string())?;
    let resp_value = JsFuture::from(win.fetch_with_request(&request))
        .await
        .map_err(|_| {
            if timeout.aborted() {
                "Action request timed out (12s)".to_string()
            } else {
                "Failed sending action to MCP server".to_string()
            }
        })?;
    let resp: Response = resp_value
        .dyn_into()
        .map_err(|_| "Invalid fetch response".to_string())?;

    if resp.status() == 401 {
        return Err("Action rejected: Unauthorized (check Bearer token)".to_string());
    }
    if !resp.ok() {
        let fallback = format!("Action rejected (HTTP {})", resp.status());
        let body = match resp.text() {
            Ok(p) => JsFuture::from(p).await.ok().and_then(|v| v.as_string()).unwrap_or_default(),
            Err(_) => String::new(),
        };
        return Err(format_json_err(&body, &fallback));
    }

    check_content_length(&resp, MAX_EXECUTE_BYTES)?;

    let text_js = JsFuture::from(resp.text().map_err(|_| "Read failed".to_string())?)
        .await
        .map_err(|_| "Failed reading response".to_string())?;
    let text = text_js
        .as_string()
        .ok_or_else(|| "Expected JSON string".to_string())?;
    if text.len() > MAX_EXECUTE_BYTES {
        return Err(format!(
            "Action response exceeds {} KB safety limit",
            MAX_EXECUTE_BYTES / 1024
        ));
    }

    let parsed: ExecuteResponse = serde_json::from_str(&text)
        .map_err(|_| "Invalid execute response".to_string())?;
    Ok(parsed.audit_entry)
}
