# SENTINEL — Hackathon Submission & Demonstration Guide

## Product Identity
- **Project Name**: SENTINEL
- **Full Title**: Autonomous Engineering Risk Intelligence System
- **Tagline**: *"See the risks before they become incidents."*
- **Platform**: Atlassian Forge (Custom UI + Resolvers + Rovo Agent + Teamwork Graph)

---

## 1. Hackathon Demonstration Scenario: "What Happens If We Deploy Now?"

### The Scenario
The engineering organization is preparing to deploy **Version 2.8.0** to production today.
Developer A has refactored the Authentication Service (`AUTH-104`).
Developer B has committed payment integration updates (`PAY-209`).
At first glance, sprint burn-down charts look acceptable. But what is truly lurking below the surface?

### Step-by-Step Live Demonstration Walkthrough

| Step | Screen / Module | User Action | System Output & Intelligence Provided |
| :---: | :--- | :--- | :--- |
| **1** | **Screen 1: Command Center** | Engineering Manager opens SENTINEL in Jira. | High-level engineering health indicator displays **ELEVATED RISK** (Score: 42/100). Highlights 3 active blockers, 2 architecture conflicts, and 1 unowned component. |
| **2** | **Screen 5: Release Guardian** | Manager selects **Release 2.8.0** and clicks **"What Happens If We Deploy Now?"**. | System runs deterministic cross-source analysis: outputs **NOT READY (Score: 42/100)**. Reveals detailed blast radius, predicted failure modes (Auth outage cascading to payment checkout), and audit timeline. |
| **3** | **Screen 2: Risk Explorer** | Manager inspects identified risks filtered by **Critical Severity**. | Explains root cause: `AUTH-104` (Unresolved Blocker) blocks `PAY-209` (Payment Flow), with full evidentiary trail linking directly to Jira issues. |
| **4** | **Screen 3: Dependency Map** | Manager clicks into the interactive graph. | Graph highlights the circular and critical path in red. Visualizes: `Developer -> Issue -> Component -> Release`, with clearly labeled data provenance (`JIRA_REST`, `SYNTHESIZED_LOCAL_RELATIONSHIP`). |
| **5** | **Screen 6: Decision Intelligence** | Manager views architectural alerts. | Confluence ADR `#ADR-014 (Dual-Auth Policy)` is flagged: changes to authentication require mandatory InfoSec signoff, which has not occurred. |
| **6** | **Screen 4: AI Investigator** | Manager asks: *"Can we deploy payments without the auth changes?"* | SENTINEL AI provides an explainable 4-part response: **Retrieved Facts**, **Reasoned Conclusions**, **Unverified Assumptions**, and **Recommended Next Steps**. |
| **7** | **Screen 7: Action Center** | Manager clicks **"Create Security Review Mitigation Task"**. | Human-in-the-Loop confirmation dialog previews Jira payload. Manager clicks **"Approve & Execute"**. Task is created in Jira via REST API with audit confirmation. |

---

## 2. Bonus Categories & Evidence

### 2.1 Atlassian Rovo Agent Integration
- **Manifest Module**: `rovo:agent` key `sentinel-risk-agent` registered in `manifest.yml`.
- **Rovo Actions**: Exposes 3 custom Forge actions:
  1. `investigate-release-risks-action`
  2. `inspect-dependency-chain-action`
  3. `recommend-mitigations-action`
- **Native Experience**: Users in Jira or Confluence can summon `@Sentinel` in Atlassian Rovo chat to investigate release readiness on any issue or version.

### 2.2 Atlassian Teamwork Graph Integration
- Connects to Atlassian Teamwork Graph GraphQL endpoint (`/graphql/twg`) via `@forge/api`.
- Discovers entity relationships across work items, teams, and components.
- Transparent fallback: Where Teamwork Graph EAP access is pending, gracefully synthesizes graph relationships from Jira link types and labels all data provenance explicitly.

### 2.3 Atlassian Model Context Protocol (MCP) Server
- SENTINEL provides an enterprise-grade MCP Server in `mcp-server/` allowing external AI clients (Claude Desktop, Antigravity, Cursor, Windsurf, custom runners) to connect directly through their live Atlassian Cloud account.
- **Multi-Auth Account Connectivity**: Users authenticate with `ATLASSIAN_SITE_URL`, `ATLASSIAN_EMAIL`, and `ATLASSIAN_API_TOKEN` (Basic Auth) or `ATLASSIAN_BEARER_TOKEN` (PAT / OAuth 3LO) to run live risk intelligence over their own Jira issues, Confluence ADRs, and components.
- **Dual Transport Support**: Zero-config `stdio` for local desktop clients and HTTP `sse` (Server-Sent Events on configurable port) for cloud/remote agent deployments with an embedded status dashboard.
- **Exposed Tools (16 Enterprise Tools)**:
  - `sentinel_test_connection`: Verifies Atlassian Cloud credentials, latency, and accessible projects.
  - `sentinel_get_release_readiness`: 100-point explainable readiness score and transparent deductions.
  - `sentinel_simulate_deployment_what_if`: Signature "What Happens If We Deploy Now?" simulator.
  - `sentinel_get_risks`: 7-category risk intelligence with blast radius and severity.
  - `sentinel_traverse_dependency_graph`: Traverses multi-service dependency topology.
  - `sentinel_find_circular_dependencies`: Topological cycle detector.
  - `sentinel_query_architecture_decisions`: Indexes Confluence ADRs & detects policy drift.
  - `sentinel_investigate_issue`: 360° deep investigation with 4-tier structured reasoning.
  - `sentinel_stage_mitigation_action`: Human-in-the-loop mitigation staging (zero autonomous writes).
  - `sentinel_execute_approved_action`: Executes Jira creation/linking with human authorization (`confirmed: true`).
  - `sentinel_get_audit_trail`: Immutable SOC2 compliance audit log.
  - `sentinel_jql_search_issues`: Arbitrary JQL search enriched with SENTINEL risk scoring.
  - `sentinel_analyze_pr_impact`: Pre-merge PR architecture drift & ADR policy compliance analyzer.
  - `sentinel_generate_release_notes`: Changelog-grounded executive release notes with risk disclosures.
  - `sentinel_reassess_after_mitigation`: Continuous reassessment delta producing before/after scoring.
  - `sentinel_export_compliance_report`: Formal Change Advisory Board (CAB) & SOC2 certification export.
- **Dynamic Resource Templates**: `sentinel://release/{name}/readiness`, `sentinel://issue/{key}/investigation`, `sentinel://risks/active`, `sentinel://audit/trail`.
- **Pre-Engineered Prompts**: `audit_release_gate`, `resolve_blocker_cycle`, `release_go_no_go_meeting`.
- **Interactive Diagnostic Wizard**: `node dist/index.js --test` or `npm run test:mcp:diag` for end-to-end automated verification.


---

## 3. Judge Installation & Quickstart Instructions

### Prerequisites
- Node.js 22.x or 24.x
- Atlassian Forge CLI (`npm install -g @forge/cli` or via `npx @forge/cli`)
- Access to an Atlassian Cloud Developer Site (Jira Cloud + Confluence Cloud)

### Deployment Commands
```bash
# 1. Clone repository & install dependencies
git clone <repo-url>
cd Atlas
npm install
cd static/frontend && npm install && npm run build && cd ../..

# 2. Log in to Forge
forge login

# 3. Register and deploy to your developer environment
forge register
forge deploy

# 4. Install into your Jira Cloud site
forge install
```

### Standalone Local Preview Mode (Instant Evaluation)
For instant evaluation without deploying to a live cloud tenant:
```bash
cd static/frontend
npm install
npm run dev
```
Open `http://localhost:5173` to test the full enterprise UI, interactive dependency graph, risk calculation engine, and simulated Atlassian data bridge.

