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
            ScreenId::Overview => "Command Center",
            ScreenId::Risks => "Risk Explorer",
            ScreenId::Graph => "Dependency Map",
            ScreenId::Readiness => "Release Guardian",
            ScreenId::Investigator => "AI Investigator",
            ScreenId::Decisions => "Decision Intel",
            ScreenId::Actions => "Action Center",
            ScreenId::Settings => "Settings",
        }
    }

    pub fn subtitle(self) -> &'static str {
        match self {
            ScreenId::Overview => "Executive telemetry & launch readiness",
            ScreenId::Risks => "Cross-system blockers & security drift",
            ScreenId::Graph => "Blast-radius & dependency topology",
            ScreenId::Readiness => "What-if simulation & CAB signoff",
            ScreenId::Investigator => "Autonomous 4-step root-cause trace",
            ScreenId::Decisions => "ADR governance & spec conflict guard",
            ScreenId::Actions => "Staged Jira, GitHub & Slack mutations",
            ScreenId::Settings => "Engine, audio & privacy preferences",
        }
    }
}

#[derive(Clone, Copy, PartialEq, Eq, Debug)]
pub enum Severity {
    Critical,
    High,
    Medium,
    Low,
}

impl Severity {
    pub fn label(self) -> &'static str {
        match self {
            Severity::Critical => "Critical",
            Severity::High => "High",
            Severity::Medium => "Medium",
            Severity::Low => "Low",
        }
    }

    pub fn badge_class(self) -> &'static str {
        match self {
            Severity::Critical => "badge badge-red",
            Severity::High => "badge badge-orange",
            Severity::Medium => "badge badge-blue",
            Severity::Low => "badge badge-neutral",
        }
    }
}

#[derive(Clone, PartialEq, Debug)]
pub struct RiskItem {
    pub id: &'static str,
    pub ticket: &'static str,
    pub title: &'static str,
    pub service: &'static str,
    pub domain: &'static str,
    pub severity: Severity,
    pub score: u8,
    pub owner: &'static str,
    pub source_a: &'static str,
    pub source_b: &'static str,
    pub summary: &'static str,
    pub root_cause: &'static str,
    pub mitigation: &'static str,
    pub impact_delta: i32,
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
}

#[derive(Clone, PartialEq, Debug)]
pub struct GraphEdge {
    pub from: &'static str,
    pub to: &'static str,
    pub relation: &'static str,
    pub critical: bool,
}

#[derive(Clone, PartialEq, Debug)]
pub struct ArchDecision {
    pub id: &'static str,
    pub title: &'static str,
    pub status: &'static str,
    pub owner: &'static str,
    pub date: &'static str,
    pub conflict: Option<&'static str>,
    pub decision_text: &'static str,
    pub runtime_text: &'static str,
}

#[derive(Clone, PartialEq, Debug)]
pub struct RecommendedAction {
    pub id: &'static str,
    pub title: &'static str,
    pub target: &'static str,
    pub channel: &'static str,
    pub priority: Severity,
    pub delta: &'static str,
    pub description: &'static str,
    pub payload_json: &'static str,
}

#[derive(Clone, PartialEq, Debug)]
pub struct ServiceHealth {
    pub name: &'static str,
    pub latency_ms: u32,
    pub error_rate: &'static str,
    pub readiness: u8,
    pub status: &'static str,
}

#[derive(Clone, PartialEq, Debug)]
pub struct AuditEntry {
    pub id: u32,
    pub timestamp: &'static str,
    pub actor: &'static str,
    pub action: String,
    pub target: String,
    pub outcome: &'static str,
}

pub fn initial_risks() -> Vec<RiskItem> {
    vec![
        RiskItem {
            id: "r1",
            ticket: "AUTH-104",
            title: "Token revocation TTL exceeds ADR-014 ceiling",
            service: "Auth Gateway",
            domain: "Identity & Security",
            severity: Severity::Critical,
            score: 94,
            owner: "Elena Vance",
            source_a: "GitHub PR #482 (auth-config.toml)",
            source_b: "Confluence ADR-014 (Zero-Trust Session Policy)",
            summary: "PR #482 sets refresh_ttl_hours = 168 (7 days) while ADR-014 mandates <= 24h revocation window across Tier-0 services.",
            root_cause: "Legacy mobile offline sync flag silently bumped refresh token TTL during v2.8 migration.",
            mitigation: "Clamp refresh_ttl_hours to 24h and issue sliding session rotation on Auth Gateway.",
            impact_delta: 14,
        },
        RiskItem {
            id: "r2",
            ticket: "PAY-209",
            title: "Stripe webhook idempotency window mismatch",
            service: "Billing Core",
            domain: "Payments",
            severity: Severity::Critical,
            score: 89,
            owner: "Marcus Chen",
            source_a: "Jira PAY-209 (Retry Storm Incident)",
            source_b: "Slack #payments-ops (Timeout Config)",
            summary: "Billing Core Redis deduplication key expires in 15m while Stripe retry backoff spans up to 72h.",
            root_cause: "Redis cluster memory eviction policy switched to volatile-ttl without adjusting idempotency prefix.",
            mitigation: "Move idempotency ledger to Postgres unique constraint with 72h retention.",
            impact_delta: 11,
        },
        RiskItem {
            id: "r3",
            ticket: "CORE-312",
            title: "Unbounded fan-out on GraphQL batch resolver",
            service: "API Edge",
            domain: "Platform",
            severity: Severity::High,
            score: 76,
            owner: "Priya Nair",
            source_a: "Datadog Trace p99 Latency",
            source_b: "GitHub PR #491 (federation-schema)",
            summary: "Nested workspace -> members -> audit_events query bypasses dataloader batching under concurrent load.",
            root_cause: "Missing complexity cap on federated subgraph edge resolution.",
            mitigation: "Enforce max depth = 4 and enable query cost limit (500 points) at API Edge.",
            impact_delta: 7,
        },
        RiskItem {
            id: "r4",
            ticket: "QA-88",
            title: "Canary synthetic suite missing dark-launch header",
            service: "Release Pipeline",
            domain: "QA & Infra",
            severity: Severity::Medium,
            score: 54,
            owner: "Devon Brooks",
            source_a: "GitHub Actions deploy.yml",
            source_b: "LaunchDarkly Flag v28-routing",
            summary: "Synthetic checkout probes test legacy v2.7 path because X-Sentinel-Canary header is omitted in CI.",
            root_cause: "Playwright smoke matrix wasn't updated after v2.8 canary header rename.",
            mitigation: "Inject X-Sentinel-Canary: true into canary synthetic runner environment.",
            impact_delta: 4,
        },
    ]
}

pub fn graph_nodes() -> Vec<GraphNode> {
    vec![
        GraphNode { id: "edge", label: "API Edge", kind: "Ingress", x: 110, y: 150, health: "Degraded", risk_id: Some("r3") },
        GraphNode { id: "auth", label: "Auth Gateway", kind: "Tier-0", x: 310, y: 72, health: "Blocked", risk_id: Some("r1") },
        GraphNode { id: "billing", label: "Billing Core", kind: "Tier-0", x: 310, y: 228, health: "Blocked", risk_id: Some("r2") },
        GraphNode { id: "ledger", label: "Audit Ledger", kind: "Data", x: 525, y: 72, health: "Healthy", risk_id: None },
        GraphNode { id: "stripe", label: "Stripe / Webhooks", kind: "External", x: 525, y: 228, health: "Warning", risk_id: Some("r2") },
        GraphNode { id: "release", label: "Release 2.8.0", kind: "Gate", x: 690, y: 150, health: "Hold", risk_id: Some("r4") },
    ]
}

pub fn graph_edges() -> Vec<GraphEdge> {
    vec![
        GraphEdge { from: "edge", to: "auth", relation: "JWT Verify", critical: true },
        GraphEdge { from: "edge", to: "billing", relation: "Checkout RPC", critical: true },
        GraphEdge { from: "auth", to: "ledger", relation: "Session Audit", critical: false },
        GraphEdge { from: "billing", to: "stripe", relation: "Webhook Sink", critical: true },
        GraphEdge { from: "auth", to: "release", relation: "Gate Check", critical: true },
        GraphEdge { from: "billing", to: "release", relation: "Gate Check", critical: true },
        GraphEdge { from: "ledger", to: "release", relation: "SOC2 Attest", critical: false },
    ]
}

pub fn initial_decisions() -> Vec<ArchDecision> {
    vec![
        ArchDecision {
            id: "ADR-014",
            title: "Zero-Trust Session & Refresh Token Ceiling",
            status: "Conflict Detected",
            owner: "Security Architecture Board",
            date: "2026-10-12",
            conflict: Some("AUTH-104"),
            decision_text: "All Tier-0 identity tokens must enforce refresh_ttl_hours <= 24h with immediate revocation broadcast.",
            runtime_text: "PR #482 (auth-config.toml) currently sets refresh_ttl_hours = 168h.",
        },
        ArchDecision {
            id: "ADR-019",
            title: "Idempotent Financial Mutation Ledger",
            status: "Conflict Detected",
            owner: "Payments Platform Guild",
            date: "2026-11-01",
            conflict: Some("PAY-209"),
            decision_text: "Payment webhooks must be deduplicated in durable storage for >= 72h to match provider retry SLAs.",
            runtime_text: "Billing Core Redis TTL is configured to 900s (15 minutes).",
        },
        ArchDecision {
            id: "ADR-022",
            title: "Bounded GraphQL Subgraph Complexity",
            status: "Compliant (Warn)",
            owner: "Core API Team",
            date: "2026-11-18",
            conflict: Some("CORE-312"),
            decision_text: "Federated queries must be bounded to depth <= 4 and complexity <= 500.",
            runtime_text: "Cost limiter enabled in staging; enforcement mode is currently dry-run.",
        },
    ]
}

pub fn initial_actions() -> Vec<RecommendedAction> {
    vec![
        RecommendedAction {
            id: "act-1",
            title: "Clamp Auth Refresh TTL to 24h",
            target: "GitHub PR #482",
            channel: "GitHub Patch",
            priority: Severity::Critical,
            delta: "+14 pts",
            description: "Commits auth-config.toml patch setting refresh_ttl_hours = 24 and notifies Security Reviewers.",
            payload_json: r#"{
  "repo": "atlas/auth-gateway",
  "pr": 482,
  "patch": { "refresh_ttl_hours": 24, "sliding_rotation": true },
  "policy": "ADR-014"
}"#,
        },
        RecommendedAction {
            id: "act-2",
            title: "Migrate Idempotency Keys to Postgres",
            target: "Jira PAY-209",
            channel: "Jira + Runbook",
            priority: Severity::Critical,
            delta: "+11 pts",
            description: "Transitions PAY-209 to Ready for Deploy and triggers 72h durable idempotency migration.",
            payload_json: r#"{
  "issue": "PAY-209",
  "transition": "Apply Durable Ledger",
  "retention_hours": 72,
  "target_service": "billing-core"
}"#,
        },
        RecommendedAction {
            id: "act-3",
            title: "Enable GraphQL Cost Limiter Enforcement",
            target: "API Edge Config",
            channel: "Helm Values",
            priority: Severity::High,
            delta: "+7 pts",
            description: "Switches federation-schema complexity limiter from dry-run to strict enforcement.",
            payload_json: r#"{
  "service": "api-edge",
  "max_depth": 4,
  "max_cost": 500,
  "mode": "enforce"
}"#,
        },
        RecommendedAction {
            id: "act-4",
            title: "Inject Canary Header in Smoke Suite",
            target: "Slack #release-2-8",
            channel: "CI / Slack",
            priority: Severity::Medium,
            delta: "+4 pts",
            description: "Updates Playwright CI matrix with X-Sentinel-Canary: true and posts verification update.",
            payload_json: r##"{
  "workflow": "deploy.yml",
  "header": "X-Sentinel-Canary: true",
  "notify": "#release-2-8"
}"##,
        },
    ]
}

pub fn service_health_rows() -> Vec<ServiceHealth> {
    vec![
        ServiceHealth { name: "Auth Gateway", latency_ms: 42, error_rate: "0.02%", readiness: 61, status: "Policy Drift" },
        ServiceHealth { name: "Billing Core", latency_ms: 118, error_rate: "0.41%", readiness: 68, status: "TTL Mismatch" },
        ServiceHealth { name: "API Edge", latency_ms: 29, error_rate: "0.05%", readiness: 84, status: "Dry-Run Cap" },
        ServiceHealth { name: "Audit Ledger", latency_ms: 16, error_rate: "0.00%", readiness: 99, status: "Healthy" },
    ]
}

pub fn initial_audit_logs() -> Vec<AuditEntry> {
    vec![
        AuditEntry {
            id: 1,
            timestamp: "18:42:09 UTC",
            actor: "SENTINEL Engine",
            action: "Correlated PR #482 against ADR-014".to_string(),
            target: "AUTH-104".to_string(),
            outcome: "Blocked",
        },
        AuditEntry {
            id: 2,
            timestamp: "18:39:51 UTC",
            actor: "SENTINEL Engine",
            action: "Detected Redis TTL drift vs Stripe SLA".to_string(),
            target: "PAY-209".to_string(),
            outcome: "Flagged",
        },
    ]
}
