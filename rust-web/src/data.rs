use serde::{Deserialize, Serialize};

#[derive(Clone, Copy, PartialEq, Eq, Debug)]
pub enum ScreenId {
    Overview,
    Risks,
    Graph,
    Readiness,
    Investigator,
    Decisions,
    Actions,
    Settings,
}

impl ScreenId {
    pub fn title(self) -> &'static str {
        match self {
            ScreenId::Overview => "Overview",
            ScreenId::Risks => "Risks",
            ScreenId::Graph => "Topology",
            ScreenId::Readiness => "Release gate",
            ScreenId::Investigator => "Trace",
            ScreenId::Decisions => "Decisions",
            ScreenId::Actions => "Actions",
            ScreenId::Settings => "Settings",
        }
    }
}

#[derive(Clone, Copy, PartialEq, Eq, Debug, Serialize, Deserialize)]
#[serde(rename_all = "UPPERCASE")]
pub enum Severity {
    Critical,
    High,
    Medium,
}

impl Severity {
    pub fn label(self) -> &'static str {
        match self {
            Severity::Critical => "Critical",
            Severity::High => "High",
            Severity::Medium => "Medium",
        }
    }

    pub fn badge_class(self) -> &'static str {
        match self {
            Severity::Critical => "badge badge-red",
            Severity::High => "badge badge-orange",
            Severity::Medium => "badge badge-blue",
        }
    }
}

#[derive(Clone, PartialEq, Debug, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct RiskItem {
    pub id: String,
    pub ticket: String,
    pub title: String,
    pub service: String,
    pub severity: Severity,
    pub score: u8,
    pub owner: String,
    pub source_a: String,
    pub source_b: String,
    pub root_cause: String,
    pub mitigation: String,
    pub impact_delta: i32,
    pub action_id: String,
    #[serde(default)]
    pub adr_id: Option<String>,
}

#[derive(Clone, PartialEq, Debug, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct GraphNode {
    pub id: String,
    pub label: String,
    pub kind: String,
    pub x: i32,
    pub y: i32,
    pub health: String,
    #[serde(default)]
    pub risk_id: Option<String>,
    #[serde(default)]
    pub action_id: Option<String>,
}

#[derive(Clone, PartialEq, Debug, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct GraphEdge {
    pub from: String,
    pub to: String,
    pub relation: String,
    #[serde(default)]
    pub critical_action: Option<String>,
}

#[derive(Clone, PartialEq, Debug, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ArchDecision {
    pub id: String,
    pub title: String,
    pub status: String,
    pub owner: String,
    pub decision_text: String,
    pub runtime_text: String,
    pub action_id: String,
    pub risk_id: String,
}

#[derive(Clone, PartialEq, Debug, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct RecommendedAction {
    pub id: String,
    pub title: String,
    pub target: String,
    pub channel: String,
    pub priority: Severity,
    pub delta: String,
    pub points: i32,
    pub risk_id: String,
    pub payload_json: String,
}

#[derive(Clone, PartialEq, Debug, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ServiceHealth {
    pub name: String,
    pub latency_ms: u32,
    pub error_rate: String,
    pub readiness: u8,
    pub status: String,
    #[serde(default)]
    pub action_id: Option<String>,
}

#[derive(Clone, PartialEq, Debug, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct AuditEntry {
    pub id: u32,
    pub timestamp: String,
    pub action: String,
    pub target: String,
    pub outcome: String,
}

pub fn initial_risks() -> Vec<RiskItem> {
    vec![
        RiskItem {
            id: "r1".into(),
            ticket: "AUTH-104".into(),
            title: "Refresh token TTL exceeds ADR-014".into(),
            service: "Auth Gateway".into(),
            severity: Severity::Critical,
            score: 94,
            owner: "E. Vance".into(),
            source_a: "PR #482 · auth-config.toml".into(),
            source_b: "ADR-014 · Session ceiling".into(),
            root_cause: "refresh_ttl_hours set to 168h vs 24h limit".into(),
            mitigation: "Clamp TTL to 24h + sliding rotation".into(),
            impact_delta: 14,
            action_id: "act-1".into(),
            adr_id: Some("ADR-014".into()),
        },
        RiskItem {
            id: "r2".into(),
            ticket: "PAY-209".into(),
            title: "Webhook idempotency TTL mismatch".into(),
            service: "Billing Core".into(),
            severity: Severity::Critical,
            score: 89,
            owner: "M. Chen".into(),
            source_a: "Jira PAY-209 · Retry incident".into(),
            source_b: "ADR-019 · Billing ledger".into(),
            root_cause: "Redis deduplication expires in 15m vs 72h retry SLA".into(),
            mitigation: "Move idempotency key to Postgres (72h)".into(),
            impact_delta: 11,
            action_id: "act-2".into(),
            adr_id: Some("ADR-019".into()),
        },
        RiskItem {
            id: "r3".into(),
            ticket: "CORE-312".into(),
            title: "Unbounded GraphQL batch fan-out".into(),
            service: "API Edge".into(),
            severity: Severity::High,
            score: 76,
            owner: "P. Nair".into(),
            source_a: "Datadog p99 trace".into(),
            source_b: "PR #491 · federation-schema".into(),
            root_cause: "Missing depth and complexity limit on subgraph".into(),
            mitigation: "Enforce max depth 4 and cost ceiling 500".into(),
            impact_delta: 7,
            action_id: "act-3".into(),
            adr_id: Some("ADR-022".into()),
        },
        RiskItem {
            id: "r4".into(),
            ticket: "QA-88".into(),
            title: "Canary smoke missing routing header".into(),
            service: "Pipeline".into(),
            severity: Severity::Medium,
            score: 54,
            owner: "D. Brooks".into(),
            source_a: "deploy.yml".into(),
            source_b: "Flag v28-routing".into(),
            root_cause: "Playwright canary job omits X-Sentinel-Canary".into(),
            mitigation: "Inject header into CI synthetic matrix".into(),
            impact_delta: 4,
            action_id: "act-4".into(),
            adr_id: None,
        },
    ]
}

pub fn initial_graph_nodes() -> Vec<GraphNode> {
    vec![
        GraphNode { id: "edge".into(), label: "API Edge".into(), kind: "Ingress".into(), x: 110, y: 150, health: "Degraded".into(), risk_id: Some("r3".into()), action_id: Some("act-3".into()) },
        GraphNode { id: "auth".into(), label: "Auth".into(), kind: "Tier-0".into(), x: 310, y: 72, health: "Blocked".into(), risk_id: Some("r1".into()), action_id: Some("act-1".into()) },
        GraphNode { id: "billing".into(), label: "Billing".into(), kind: "Tier-0".into(), x: 310, y: 228, health: "Blocked".into(), risk_id: Some("r2".into()), action_id: Some("act-2".into()) },
        GraphNode { id: "ledger".into(), label: "Ledger".into(), kind: "Data".into(), x: 525, y: 72, health: "Healthy".into(), risk_id: None, action_id: None },
        GraphNode { id: "stripe".into(), label: "Stripe".into(), kind: "External".into(), x: 525, y: 228, health: "Warn".into(), risk_id: Some("r2".into()), action_id: Some("act-2".into()) },
        GraphNode { id: "release".into(), label: "2.8.0".into(), kind: "Gate".into(), x: 690, y: 150, health: "Hold".into(), risk_id: Some("r4".into()), action_id: Some("act-4".into()) },
    ]
}

pub fn initial_graph_edges() -> Vec<GraphEdge> {
    vec![
        GraphEdge { from: "edge".into(), to: "auth".into(), relation: "JWT".into(), critical_action: Some("act-1".into()) },
        GraphEdge { from: "edge".into(), to: "billing".into(), relation: "RPC".into(), critical_action: Some("act-2".into()) },
        GraphEdge { from: "auth".into(), to: "ledger".into(), relation: "Audit".into(), critical_action: None },
        GraphEdge { from: "billing".into(), to: "stripe".into(), relation: "Webhook".into(), critical_action: Some("act-2".into()) },
        GraphEdge { from: "auth".into(), to: "release".into(), relation: "Gate".into(), critical_action: Some("act-1".into()) },
        GraphEdge { from: "billing".into(), to: "release".into(), relation: "Gate".into(), critical_action: Some("act-2".into()) },
        GraphEdge { from: "ledger".into(), to: "release".into(), relation: "Attest".into(), critical_action: None },
    ]
}

pub fn initial_decisions() -> Vec<ArchDecision> {
    vec![
        ArchDecision {
            id: "ADR-014".into(),
            title: "Session token ceiling".into(),
            status: "Conflict".into(),
            owner: "Security".into(),
            decision_text: "refresh_ttl_hours <= 24h".into(),
            runtime_text: "refresh_ttl_hours = 168h".into(),
            action_id: "act-1".into(),
            risk_id: "r1".into(),
        },
        ArchDecision {
            id: "ADR-019".into(),
            title: "Idempotent webhook ledger".into(),
            status: "Conflict".into(),
            owner: "Payments".into(),
            decision_text: "Retention >= 72h durable".into(),
            runtime_text: "Redis TTL 15m".into(),
            action_id: "act-2".into(),
            risk_id: "r2".into(),
        },
        ArchDecision {
            id: "ADR-022".into(),
            title: "Subgraph query budget".into(),
            status: "Dry-run".into(),
            owner: "Platform".into(),
            decision_text: "Depth <= 4 · Cost <= 500".into(),
            runtime_text: "Enforce mode off".into(),
            action_id: "act-3".into(),
            risk_id: "r3".into(),
        },
    ]
}

pub fn initial_actions() -> Vec<RecommendedAction> {
    vec![
        RecommendedAction {
            id: "act-1".into(),
            title: "Clamp Auth TTL to 24h".into(),
            target: "PR #482".into(),
            channel: "GitHub".into(),
            priority: Severity::Critical,
            delta: "+14%".into(),
            points: 14,
            risk_id: "r1".into(),
            payload_json: r#"{
  "repo": "atlas/auth-gateway",
  "pr": 482,
  "refresh_ttl_hours": 24
}"#.into(),
        },
        RecommendedAction {
            id: "act-2".into(),
            title: "Migrate idempotency to Postgres".into(),
            target: "PAY-209".into(),
            channel: "Jira".into(),
            priority: Severity::Critical,
            delta: "+11%".into(),
            points: 11,
            risk_id: "r2".into(),
            payload_json: r#"{
  "issue": "PAY-209",
  "retention_hours": 72,
  "store": "postgres"
}"#.into(),
        },
        RecommendedAction {
            id: "act-3".into(),
            title: "Enforce GraphQL cost limiter".into(),
            target: "API Edge".into(),
            channel: "Helm".into(),
            priority: Severity::High,
            delta: "+7%".into(),
            points: 7,
            risk_id: "r3".into(),
            payload_json: r#"{
  "max_depth": 4,
  "max_cost": 500,
  "mode": "enforce"
}"#.into(),
        },
        RecommendedAction {
            id: "act-4".into(),
            title: "Inject canary header".into(),
            target: "deploy.yml".into(),
            channel: "CI".into(),
            priority: Severity::Medium,
            delta: "+4%".into(),
            points: 4,
            risk_id: "r4".into(),
            payload_json: r##"{
  "workflow": "deploy.yml",
  "header": "X-Sentinel-Canary: true"
}"##.into(),
        },
    ]
}

pub fn initial_services() -> Vec<ServiceHealth> {
    vec![
        ServiceHealth { name: "Auth Gateway".into(), latency_ms: 42, error_rate: "0.02%".into(), readiness: 61, status: "Drift".into(), action_id: Some("act-1".into()) },
        ServiceHealth { name: "Billing Core".into(), latency_ms: 118, error_rate: "0.41%".into(), readiness: 68, status: "TTL".into(), action_id: Some("act-2".into()) },
        ServiceHealth { name: "API Edge".into(), latency_ms: 29, error_rate: "0.05%".into(), readiness: 84, status: "Dry-run".into(), action_id: Some("act-3".into()) },
        ServiceHealth { name: "Audit Ledger".into(), latency_ms: 16, error_rate: "0.00%".into(), readiness: 99, status: "Pass".into(), action_id: None },
    ]
}

pub fn initial_audit_logs() -> Vec<AuditEntry> {
    vec![
        AuditEntry {
            id: 1,
            timestamp: "18:42 UTC".into(),
            action: "PR #482 checked vs ADR-014".into(),
            target: "AUTH-104".into(),
            outcome: "Hold".into(),
        },
        AuditEntry {
            id: 2,
            timestamp: "18:39 UTC".into(),
            action: "Redis TTL drift detected".into(),
            target: "PAY-209".into(),
            outcome: "Flag".into(),
        },
    ]
}
