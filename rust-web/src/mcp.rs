use serde::{Deserialize, Serialize};
use wasm_bindgen::JsCast;
use wasm_bindgen_futures::JsFuture;
use web_sys::{Headers, Request, RequestInit, RequestMode, Response};

use crate::data::{
    ArchDecision, AuditEntry, GraphEdge, GraphNode, RecommendedAction, RiskItem, ServiceHealth,
};

const STORAGE_KEY_URL: &str = "sentinel_mcp_url";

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
    let is_https = trimmed.starts_with("https://");
    let is_local_http = trimmed.starts_with("http://localhost")
        || trimmed.starts_with("http://127.0.0.1");
    if !is_https && !is_local_http {
        return Err("Use https:// (or http://127.0.0.1 / localhost)".to_string());
    }
    Ok(trimmed.to_string())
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

    let opts = RequestInit::new();
    opts.set_method("GET");
    opts.set_mode(RequestMode::Cors);
    let headers = build_headers(token, false)?;
    opts.set_headers(&headers);

    let request = Request::new_with_str_and_init(&endpoint, &opts)
        .map_err(|_| "Invalid request URL".to_string())?;

    let win = web_sys::window().ok_or_else(|| "No browser window".to_string())?;
    let resp_value = JsFuture::from(win.fetch_with_request(&request))
        .await
        .map_err(|_| "Cannot reach MCP server (check URL & CORS)".to_string())?;
    let resp: Response = resp_value
        .dyn_into()
        .map_err(|_| "Invalid fetch response".to_string())?;

    if resp.status() == 401 {
        return Err("Unauthorized (check Bearer token)".to_string());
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

    let opts = RequestInit::new();
    opts.set_method("POST");
    opts.set_mode(RequestMode::Cors);
    let headers = build_headers(token, true)?;
    opts.set_headers(&headers);
    opts.set_body(&wasm_bindgen::JsValue::from_str(&body_json));

    let request = Request::new_with_str_and_init(&endpoint, &opts)
        .map_err(|_| "Invalid request URL".to_string())?;

    let win = web_sys::window().ok_or_else(|| "No browser window".to_string())?;
    let resp_value = JsFuture::from(win.fetch_with_request(&request))
        .await
        .map_err(|_| "Failed sending action to MCP server".to_string())?;
    let resp: Response = resp_value
        .dyn_into()
        .map_err(|_| "Invalid fetch response".to_string())?;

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
