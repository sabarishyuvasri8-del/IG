# SENTINEL Model Context Protocol (MCP) Server

[![MCP Version](https://img.shields.io/badge/MCP%20Spec-v1.32.2-blue)](https://modelcontextprotocol.io)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.4-blue)](https://www.typescriptlang.org)
[![Tools](https://img.shields.io/badge/Enterprise%20Tools-16-success)](https://modelcontextprotocol.io)
[![Transports](https://img.shields.io/badge/Transports-stdio%20%7C%20sse-orange)](https://modelcontextprotocol.io)
[![Atlassian Cloud](https://img.shields.io/badge/Atlassian-Jira%20%2B%20Confluence-0052CC)](https://developer.atlassian.com)

The **SENTINEL MCP Server** connects any MCP-compatible AI client (**Claude Desktop**, **Antigravity**, **Cursor**, **Windsurf**, or custom autonomous agents) directly to your live **Atlassian Cloud** account (Jira Software & Confluence) and the **SENTINEL Autonomous Engineering Risk Intelligence Engine**.

---

## 1. Key Capabilities

- **Direct Atlassian Cloud Connectivity**: Authenticates via Jira Cloud Basic Auth (Email + API token), Personal Access Tokens (PAT), or Bearer OAuth 3LO.
- **16 Enterprise Tools**: End-to-end coverage across release readiness auditing, "What-If" deployment simulations, circular blocker detection, Confluence ADR policy checking, 360° issue investigation, arbitrary JQL search with risk enrichment, PR impact analysis, changelog release notes generation, continuous reassessment deltas, and Change Advisory Board (CAB) SOC2 compliance exports.
- **Dual Transport Flexibility**:
  - `stdio`: Zero-config standard I/O for local AI desktop clients (Claude Desktop, Cursor, Antigravity).
  - `sse`: HTTP Server-Sent Events with `/sse`, `/message`, `/health`, and an embedded real-time web dashboard for distributed AI agents and cloud deployments.
- **Explainable 100-Point Scoring Formula**: Deterministic deductions with mathematical proof and direct source citations—never arbitrary LLM hallucinations.
- **Human-in-the-Loop Governance (Zero Autonomous Writes)**: Safety-by-design. Any state modification (ticket creation, assignee changes, comments) requires explicit confirmation (`confirmed: true`) and is recorded in an immutable local JSON audit log (`.sentinel_audit_log.json`).
- **Instant Sandbox Benchmark Fallback**: When run without live credentials, the server seamlessly falls back to a deterministic sandbox benchmark environment with realistic mock issues, ADRs, and dependency graph topology.

---

## 2. Quickstart & Diagnostic Wizard

Verify your setup in seconds using the built-in diagnostic runner:

```bash
cd mcp-server
npm install
npm run build

# Run interactive 5-stage diagnostic probe
node dist/index.js --test
# Or from workspace root:
npm run test:mcp:diag
```

The diagnostic wizard checks:
1. **Atlassian Connection & Auth Mode** (Tenant ping, latency, user identity)
2. **Jira Issue Ingestion** (Target release tickets, status, priority, component mapping)
3. **Confluence ADR Indexing** (Architecture Decision Records & governed components)
4. **Graph & Blocker Cycle Traversal** (Critical blocking chain detection)
5. **Deductive Readiness Score Calculation** (Transparent point deduction breakdown)

---

## 3. Connecting Your Live Atlassian Account

### Step 1: Generate an Atlassian API Token
1. Log in to [id.atlassian.com/manage-profile/security/api-tokens](https://id.atlassian.com/manage-profile/security/api-tokens).
2. Click **Create API token**.
3. Name it `SENTINEL-MCP` and copy the generated token string.

### Step 2: Configure Environment Variables
You can pass credentials via a `.env` file in the project root or via client configuration JSON:

| Environment Variable | Description | Example | Default |
| :--- | :--- | :--- | :--- |
| `ATLASSIAN_SITE_URL` | Atlassian Cloud site URL | `https://your-domain.atlassian.net` | Sandbox |
| `ATLASSIAN_EMAIL` | Account email address | `lead.architect@company.com` | Sandbox |
| `ATLASSIAN_API_TOKEN` | Generated Atlassian API Token | `ATATT3xFfGF0...` | Sandbox |
| `ATLASSIAN_BEARER_TOKEN`| (Alternative) OAuth / PAT Bearer token | `eyAiYWxnIjoi...` | None |
| `ATLASSIAN_PROJECT_KEY` | Target default Jira project key | `ATLAS` | `ATLAS` |
| `ATLASSIAN_TARGET_RELEASE`| Target default release version name | `2.8.0` | `2.8.0` |
| `PORT` or `--port` | HTTP / SSE port | `3001` | `3001` |
| `MCP_TRANSPORT` | Transport mode (`stdio` or `sse`) | `stdio` | `stdio` |

---

## 4. Client Configuration Guides

### A. Claude Desktop

Add SENTINEL to your Claude Desktop configuration file:
- **macOS**: `~/Library/Application Support/Claude/claude_desktop_config.json`
- **Windows**: `%APPDATA%\Claude\claude_desktop_config.json`

```json
{
  "mcpServers": {
    "sentinel": {
      "command": "node",
      "args": [
        "/Users/sabarish/Atlas/mcp-server/dist/index.js"
      ],
      "env": {
        "ATLASSIAN_SITE_URL": "https://your-domain.atlassian.net",
        "ATLASSIAN_EMAIL": "your-email@your-domain.com",
        "ATLASSIAN_API_TOKEN": "your-api-token",
        "ATLASSIAN_PROJECT_KEY": "ATLAS",
        "ATLASSIAN_TARGET_RELEASE": "2.8.0"
      }
    }
  }
}
```

> **Note**: Omit the `env` dictionary if you want Claude Desktop to run in instant **Sandbox Benchmark Mode**.

---

### B. Cursor / Windsurf

Add SENTINEL to `.cursor/mcp.json` in your repository root:

```json
{
  "mcpServers": {
    "sentinel": {
      "command": "node",
      "args": [
        "/Users/sabarish/Atlas/mcp-server/dist/index.js"
      ],
      "env": {
        "ATLASSIAN_SITE_URL": "https://your-domain.atlassian.net",
        "ATLASSIAN_EMAIL": "your-email@your-domain.com",
        "ATLASSIAN_API_TOKEN": "your-api-token"
      }
    }
  }
}
```

---

### C. HTTP / Server-Sent Events (SSE) Server Mode

For remote agents, browser-based chat interfaces, or microservice orchestration, start SENTINEL in SSE mode:

```bash
# Start SSE server on port 3001
node mcp-server/dist/index.js --transport sse --port 3001
# Or using npm
npm --prefix mcp-server run start:sse
```

Once started:
- **SSE Stream**: `GET http://localhost:3001/sse`
- **JSON-RPC Message Dispatch**: `POST http://localhost:3001/message`
- **Health & Tenant Diagnostics**: `GET http://localhost:3001/health`
- **Web Status Dashboard**: `http://localhost:3001/`

---

## 5. Complete 16 Enterprise Tools Reference

| # | Tool Identifier | Description | Inputs |
| :---: | :--- | :--- | :--- |
| **1** | `sentinel_test_connection` | Tests authentication and connectivity to Atlassian Cloud (or reports sandbox benchmark status). | None |
| **2** | `sentinel_get_release_readiness` | Computes deterministic release readiness score (0–100), verdict (`READY_FOR_REVIEW`, `READY_WITH_IDENTIFIED_RISKS`, `NOT_READY`), failure probability, and full transparent deduction breakdown. | `releaseName` (str), `projectKey` (str) |
| **3** | `sentinel_simulate_deployment_what_if` | **Signature Simulator**: Models immediate production deployment risks and runs what-if analysis showing how hypothetically resolving blockers/ADRs restores points and cuts outage probability. | `releaseName` (str), `mitigatedKeys` (array of str) |
| **4** | `sentinel_get_risks` | Retrieves classified engineering risks across 7 deterministic categories (Release, Dependency, Architecture, Ownership, Testing, Security, Operational) with severity and blast radius scoring. | `releaseName` (str), `severity` (enum), `category` (str) |
| **5** | `sentinel_traverse_dependency_graph` | Traverses the connected relationship graph across Jira issues, components, Confluence ADRs, and teams. Detects critical blocking paths. | `rootNodeId` (str) |
| **6** | `sentinel_find_circular_dependencies` | Detects circular blocking dependency loops across Jira issues and components using topological cycle detection. | None |
| **7** | `sentinel_query_architecture_decisions` | Indexes and queries Confluence Architecture Decision Records (ADRs) and RFCs to detect architectural conflicts with in-flight code changes. | `component` (str), `searchQuery` (str) |
| **8** | `sentinel_investigate_issue` | Deep 360-degree investigation of a specific Jira issue or blocker with 4-tier structured reasoning (Facts, Conclusions, Assumptions, Recommendations). | `issueKey` (str) |
| **9** | `sentinel_stage_mitigation_action` | Stages a proposed engineering mitigation workflow in the Action Center for Human-in-the-Loop review (zero unconfirmed autonomous writes). | `actionType` (enum), `targetKey` (str), `title` (str), `reason` (str), `supportingEvidence` (str) |
| **10** | `sentinel_execute_approved_action` | Human-in-the-Loop execution: executes the action on Jira Cloud and logs to the immutable audit trail. Requires `confirmed: true`. | `actionId` (str), `actionType` (str), `targetKey` (str), `executedBy` (str), `confirmed` (bool) |
| **11** | `sentinel_get_audit_trail` | Retrieves the immutable audit log of all actions authorized and dispatched through SENTINEL for SOC2 compliance. | `limit` (num) |
| **12** | `sentinel_jql_search_issues` | Executes an arbitrary JQL query against Jira Cloud and enriches every returned issue with SENTINEL risk classifications and blocker status. | `jql` (str), `maxResults` (num) |
| **13** | `sentinel_analyze_pr_impact` | Analyzes in-flight pull requests or code branches against Jira issues, component ownership, and Confluence ADRs to flag architecture drift before merge. | `prKey` (str), `changedComponents` (array of str), `description` (str) |
| **14** | `sentinel_generate_release_notes` | Generates executive, changelog-grounded release notes combining completed features, resolved blockers, and transparent disclosures of known risks. | `releaseName` (str), `projectKey` (str) |
| **15** | `sentinel_reassess_after_mitigation` | Runs continuous reassessment after a mitigation workflow was executed, producing a before/after score delta and updated readiness report. | `releaseName` (str), `resolvedActionKey` (str) |
| **16** | `sentinel_export_compliance_report` | Generates a formal, printable Change Advisory Board (CAB) & SOC2 compliance certification export for target release in Markdown or JSON. | `releaseName` (str), `format` (`MARKDOWN` \| `JSON`) |

---

## 6. Dynamic URI Resource Templates

Clients can query live data via MCP resources without tool invocation overhead:

| Resource URI | Description | MIME Type |
| :--- | :--- | :--- |
| `sentinel://release/{name}/readiness` | Dynamic parameterized release readiness assessment | `application/json` |
| `sentinel://issue/{key}/investigation` | Dynamic 360-degree structured issue investigation | `application/json` |
| `sentinel://risks/active` | Full active engineering risks register | `application/json` |
| `sentinel://audit/trail` | Immutable action execution audit records | `application/json` |

---

## 7. Prompts Library

SENTINEL exposes pre-engineered MCP Prompts to orchestrate multi-step AI reasoning workflows:

1. **`audit_release_gate`**
   - *Parameters*: `release` (default: `"2.8.0"`)
   - *Workflow*: Runs release readiness, triggers what-if deployment simulation, and formulates an executive deployment decision memo.
2. **`resolve_blocker_cycle`**
   - *Parameters*: None
   - *Workflow*: Analyzes circular blocker loops and topological dependencies, recommending a prioritized resolution order with human-in-the-loop mitigation actions.
3. **`release_go_no_go_meeting`**
   - *Parameters*: `release` (default: `"2.8.0"`)
   - *Workflow*: Prepares a Change Advisory Board (CAB) meeting briefing covering blockers, architectural compliance, rollback scenarios, and formal recommendation.

---

## 8. Verification & Test Suite

The MCP server includes a comprehensive Vitest suite covering live Atlassian client fallbacks, risk algorithms, graph cycle traversal, audit persistence, and all new tools:

```bash
# Run MCP test suite
npm --prefix mcp-server test

# Run monorepo test suite (34 tests passing across frontend, engine, and MCP)
npm run test:all
```
