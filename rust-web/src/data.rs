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

#[derive(Clone, Copy, PartialEq, Eq, Debug)]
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

#[derive(Clone, PartialEq, Debug)]
pub struct RiskItem {
    pub id: &'static str,
    pub ticket: &'static str,
    pub title: &'static str,
    pub service: &'static str,
    pub severity: Severity,
    pub score: u8,
    pub owner: &'static str,
    pub source_a: &'static str,
    pub source_b: &'static str,
    pub root_cause: &'static str,
    pub mitigation: &'static str,
    pub impact_delta: i32,
    pub action_id: &'static str,
    pub adr_id: Option<&'static str>,
}

#[derive(Clone, PartialEq, Debug)]
pub struct GraphNode {
    pub id: &'static str,
    pub label: &'static str,
    pub kind: &'static str,
    pub x: i32,
    pub y: i32,
    pub health: &'static str,
    pub risk_id: Option<&'static str>,
    pub action_id: Option<&'static str>,
}

#[derive(Clone, PartialEq, Debug)]
pub struct GraphEdge {
    pub from: &'static str,
    pub to: &'static str,
    pub relation: &'static str,
    pub critical_action: Option<&'static str>,
}

#[derive(Clone, PartialEq, Debug)]
pub struct ArchDecision {
    pub id: &'static str,
    pub title: &'static str,
    pub status: &'static str,
    pub owner: &'static str,
    pub decision_text: &'static str,
    pub runtime_text: &'static str,
    pub action_id: &'static str,
    pub risk_id: &'static str,
}

#[derive(Clone, PartialEq, Debug)]
pub struct RecommendedAction {
    pub id: &'static str,
    pub title: &'static str,
    pub target: &'static str,
    pub channel: &'static str,
    pub priority: Severity,
    pub delta: &'static str,
    pub points: i32,
    pub risk_id: &'static str,
    pub payload_json: &'static str,
}

#[derive(Clone, PartialEq, Debug)]
pub struct ServiceHealth {
    pub name: &'static str,
    pub latency_ms: u32,
    pub error_rate: &'static str,
    pub readiness: u8,
    pub status: &'static str,
    pub action_id: Option<&'static str>,
}

#[derive(Clone, PartialEq, Debug)]
pub struct AuditEntry {
    pub id: u32,
    pub timestamp: &'static str,
    pub action: String,
    pub target: String,
    pub outcome: &'static str,
}

pub fn initial_risks() -> Vec<RiskItem> {
    vec![
        RiskItem {
            id: "r1",
            ticket: "AUTH-104",
            title: "Refresh token TTL exceeds ADR-014",
            service: "Auth Gateway",
            severity: Severity::Critical,
            score: 94,
            owner: "E. Vance",
            source_a: "PR #482 · auth-config.toml",
            source_b: "ADR-014 · Session ceiling",
            root_cause: "refresh_ttl_hours set to 168h vs 24h limit",
            mitigation: "Clamp TTL to 24h + sliding rotation",
            impact_delta: 14,
            action_id: "act-1",
            adr_id: Some("ADR-014"),
        },
        RiskItem {
            id: "r2",
            ticket: "PAY-209",
            title: "Webhook idempotency TTL mismatch",
            service: "Billing Core",
            severity: Severity::Critical,
            score: 89,
            owner: "M. Chen",
            source_a: "Jira PAY-209 · Retry incident",
            source_b: "ADR-019 · Billing ledger",
            root_cause: "Redis deduplication expires in 15m vs 72h retry SLA",
            mitigation: "Move idempotency key to Postgres (72h)",
            impact_delta: 11,
            action_id: "act-2",
            adr_id: Some("ADR-019"),
        },
        RiskItem {
            id: "r3",
            ticket: "CORE-312",
            title: "Unbounded GraphQL batch fan-out",
            service: "API Edge",
            severity: Severity::High,
            score: 76,
            owner: "P. Nair",
            source_a: "Datadog p99 trace",
            source_b: "PR #491 · federation-schema",
            root_cause: "Missing depth and complexity limit on subgraph",
            mitigation: "Enforce max depth 4 and cost ceiling 500",
            impact_delta: 7,
            action_id: "act-3",
            adr_id: Some("ADR-022"),
        },
        RiskItem {
            id: "r4",
            ticket: "QA-88",
            title: "Canary smoke missing routing header",
            service: "Pipeline",
            severity: Severity::Medium,
            score: 54,
            owner: "D. Brooks",
            source_a: "deploy.yml",
            source_b: "Flag v28-routing",
            root_cause: "Playwright canary job omits X-Sentinel-Canary",
            mitigation: "Inject header into CI synthetic matrix",
            impact_delta: 4,
            action_id: "act-4",
            adr_id: None,
        },
    ]
}

pub fn graph_nodes() -> Vec<GraphNode> {
    vec![
        GraphNode { id: "edge", label: "API Edge", kind: "Ingress", x: 110, y: 150, health: "Degraded", risk_id: Some("r3"), action_id: Some("act-3") },
        GraphNode { id: "auth", label: "Auth", kind: "Tier-0", x: 310, y: 72, health: "Blocked", risk_id: Some("r1"), action_id: Some("act-1") },
        GraphNode { id: "billing", label: "Billing", kind: "Tier-0", x: 310, y: 228, health: "Blocked", risk_id: Some("r2"), action_id: Some("act-2") },
        GraphNode { id: "ledger", label: "Ledger", kind: "Data", x: 525, y: 72, health: "Healthy", risk_id: None, action_id: None },
        GraphNode { id: "stripe", label: "Stripe", kind: "External", x: 525, y: 228, health: "Warn", risk_id: Some("r2"), action_id: Some("act-2") },
        GraphNode { id: "release", label: "2.8.0", kind: "Gate", x: 690, y: 150, health: "Hold", risk_id: Some("r4"), action_id: Some("act-4") },
    ]
}

pub fn graph_edges() -> Vec<GraphEdge> {
    vec![
        GraphEdge { from: "edge", to: "auth", relation: "JWT", critical_action: Some("act-1") },
        GraphEdge { from: "edge", to: "billing", relation: "RPC", critical_action: Some("act-2") },
        GraphEdge { from: "auth", to: "ledger", relation: "Audit", critical_action: None },
        GraphEdge { from: "billing", to: "stripe", relation: "Webhook", critical_action: Some("act-2") },
        GraphEdge { from: "auth", to: "release", relation: "Gate", critical_action: Some("act-1") },
        GraphEdge { from: "billing", to: "release", relation: "Gate", critical_action: Some("act-2") },
        GraphEdge { from: "ledger", to: "release", relation: "Attest", critical_action: None },
    ]
}

pub fn initial_decisions() -> Vec<ArchDecision> {
    vec![
        ArchDecision {
            id: "ADR-014",
            title: "Session token ceiling",
            status: "Conflict",
            owner: "Security",
            decision_text: "refresh_ttl_hours <= 24h",
            runtime_text: "refresh_ttl_hours = 168h",
            action_id: "act-1",
            risk_id: "r1",
        },
        ArchDecision {
            id: "ADR-019",
            title: "Idempotent webhook ledger",
            status: "Conflict",
            owner: "Payments",
            decision_text: "Retention >= 72h durable",
            runtime_text: "Redis TTL 15m",
            action_id: "act-2",
            risk_id: "r2",
        },
        ArchDecision {
            id: "ADR-022",
            title: "Subgraph query budget",
            status: "Dry-run",
            owner: "Platform",
            decision_text: "Depth <= 4 · Cost <= 500",
            runtime_text: "Enforce mode off",
            action_id: "act-3",
            risk_id: "r3",
        },
    ]
}

pub fn initial_actions() -> Vec<RecommendedAction> {
    vec![
        RecommendedAction {
            id: "act-1",
            title: "Clamp Auth TTL to 24h",
            target: "PR #482",
            channel: "GitHub",
            priority: Severity::Critical,
            delta: "+14%",
            points: 14,
            risk_id: "r1",
            payload_json: r#"{
  "repo": "atlas/auth-gateway",
  "pr": 482,
  "refresh_ttl_hours": 24
}"#,
        },
        RecommendedAction {
            id: "act-2",
            title: "Migrate idempotency to Postgres",
            target: "PAY-209",
            channel: "Jira",
            priority: Severity::Critical,
            delta: "+11%",
            points: 11,
            risk_id: "r2",
            payload_json: r#"{
  "issue": "PAY-209",
  "retention_hours": 72,
  "store": "postgres"
}"#,
        },
        RecommendedAction {
            id: "act-3",
            title: "Enforce GraphQL cost limiter",
            target: "API Edge",
            channel: "Helm",
            priority: Severity::High,
            delta: "+7%",
            points: 7,
            risk_id: "r3",
            payload_json: r#"{
  "max_depth": 4,
  "max_cost": 500,
  "mode": "enforce"
}"#,
        },
        RecommendedAction {
            id: "act-4",
            title: "Inject canary header",
            target: "deploy.yml",
            channel: "CI",
            priority: Severity::Medium,
            delta: "+4%",
            points: 4,
            risk_id: "r4",
            payload_json: r##"{
  "workflow": "deploy.yml",
  "header": "X-Sentinel-Canary: true"
}"##,
        },
    ]
}

pub fn service_health_rows() -> Vec<ServiceHealth> {
    vec![
        ServiceHealth { name: "Auth Gateway", latency_ms: 42, error_rate: "0.02%", readiness: 61, status: "Drift", action_id: Some("act-1") },
        ServiceHealth { name: "Billing Core", latency_ms: 118, error_rate: "0.41%", readiness: 68, status: "TTL", action_id: Some("act-2") },
        ServiceHealth { name: "API Edge", latency_ms: 29, error_rate: "0.05%", readiness: 84, status: "Dry-run", action_id: Some("act-3") },
        ServiceHealth { name: "Audit Ledger", latency_ms: 16, error_rate: "0.00%", readiness: 99, status: "Pass", action_id: None },
    ]
}

pub fn initial_audit_logs() -> Vec<AuditEntry> {
    vec![
        AuditEntry {
            id: 1,
            timestamp: "18:42 UTC",
            action: "PR #482 checked vs ADR-014".to_string(),
            target: "AUTH-104".to_string(),
            outcome: "Hold",
        },
        AuditEntry {
            id: 2,
            timestamp: "18:39 UTC",
            action: "Redis TTL drift detected".to_string(),
            target: "PAY-209".to_string(),
            outcome: "Flag",
        },
    ]
}
