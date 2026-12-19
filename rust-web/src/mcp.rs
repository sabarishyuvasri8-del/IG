use serde::{Deserialize, Serialize};
use wasm_bindgen::JsCast;
use wasm_bindgen_futures::JsFuture;
use web_sys::{AbortController, Headers, Request, RequestInit, RequestMode, Response};

use crate::data::{
    ArchDecision, AuditEntry, GraphEdge, GraphNode, RecommendedAction, RiskItem, ServiceHealth,
};

const STORAGE_KEY_URL: &str = "sentinel_mcp_url";
const REQUEST_TIMEOUT_MS: i32 = 12_000;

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
    if trimmed.chars().any(|c| c.is_whitespace()) {
        return Err("Server URL cannot contain spaces".to_string());
    }
    let (scheme, rest) = if let Some(r) = trimmed.strip_prefix("https://") {
        ("https", r)
    } else if let Some(r) = trimmed.strip_prefix("http://") {
        ("http", r)
    } else {
        return Err("Use https:// (or http://127.0.0.1 / localhost)".to_string());
    };
    let authority = rest.split('/').next().unwrap_or("");
    if authority.is_empty() || authority.contains('@') {
        return Err("Enter a valid server URL without embedded credentials".to_string());
    }
    if scheme == "http" {
        let host = authority.split(':').next().unwrap_or("");
        if host != "localhost" && host != "127.0.0.1" {
            return Err("Use https:// (or http://127.0.0.1 / localhost)".to_string());
        }
    }
    Ok(trimmed.to_string())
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
        return Err(format!("MCP server returned HTTP {}", resp.status()));
    }

    let text_js = JsFuture::from(resp.text().map_err(|_| "Read failed".to_string())?)
        .await
        .map_err(|_| "Failed reading response body".to_string())?;
    let text = text_js
        .as_string()
        .ok_or_else(|| "Expected JSON string".to_string())?;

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
        return Err(format!("Action rejected (HTTP {})", resp.status()));
    }

    let text_js = JsFuture::from(resp.text().map_err(|_| "Read failed".to_string())?)
        .await
        .map_err(|_| "Failed reading response".to_string())?;
    let text = text_js
        .as_string()
        .ok_or_else(|| "Expected JSON string".to_string())?;

    let parsed: ExecuteResponse = serde_json::from_str(&text)
        .map_err(|_| "Invalid execute response".to_string())?;
    Ok(parsed.audit_entry)
}
