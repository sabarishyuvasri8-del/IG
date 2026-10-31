# SENTINEL Model Context Protocol (MCP) Server

The **SENTINEL MCP Server** connects any MCP-compatible AI client (Claude Desktop, Antigravity, Cursor, Windsurf, or custom AI agents) directly to your **Atlassian Cloud** account (Jira Software & Confluence) and the **SENTINEL Autonomous Engineering Risk Intelligence Engine**.

---

## 1. Key Capabilities

- **Direct Atlassian Cloud Integration**: Securely connects to your real Jira Cloud & Confluence Cloud tenant using your Atlassian account credentials.
- **11 Enterprise Tools**: Release readiness audits, What-If deployment simulations, circular blocker detection, Confluence ADR policy checking, 360° issue investigation, and human-in-the-loop Jira workflow dispatching.
- **Deterministic Risk Scoring**: 100-point explainable readiness formula and transparent deduction breakdown.
- **Zero Autonomous Writes**: Safety-by-design. Write operations require explicit human authorization (`confirmed: true`) and are logged to an immutable audit trail.
- **Instant Sandbox Benchmark Fallback**: When run without credentials, the server automatically provides a simulated benchmark environment for instant testing and demonstration.

---

## 2. Connecting Your Atlassian Account

### Step 1: Create an Atlassian API Token
1. Go to [Atlassian API Tokens](https://id.atlassian.com/manage-profile/security/api-tokens).
2. Click **Create API token**.
3. Label it `SENTINEL-MCP` and copy the generated token.

### Step 2: Configure Environment Variables
Set the following environment variables:

| Variable | Description | Example |
| :--- | :--- | :--- |
| `ATLASSIAN_SITE_URL` | Your Atlassian Cloud instance URL | `https://your-company.atlassian.net` |
| `ATLASSIAN_EMAIL` | The email address of your Atlassian account | `engineer@your-company.com` |
| `ATLASSIAN_API_TOKEN` | The API token generated in Step 1 | `ATATT3xFfGF0...` |
| `ATLASSIAN_PROJECT_KEY` | (Optional) Default Jira project key | `ATLAS` |
| `ATLASSIAN_TARGET_RELEASE` | (Optional) Default target release version | `2.8.0` |

---

## 3. Client Configuration Guides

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
        "ATLASSIAN_SITE_URL": "https://your-company.atlassian.net",
        "ATLASSIAN_EMAIL": "your-email@your-company.com",
        "ATLASSIAN_API_TOKEN": "your-api-token",
        "ATLASSIAN_PROJECT_KEY": "ATLAS",
        "ATLASSIAN_TARGET_RELEASE": "2.8.0"
      }
    }
  }
}
```

> **Note**: If you omit the `env` variables, the server will run in **Sandbox Benchmark Mode** using sample project data.

---

### B. Cursor / Windsurf
Add to `.cursor/mcp.json` or your IDE settings:

```json
{
  "mcpServers": {
    "sentinel": {
      "command": "node",
      "args": ["/Users/sabarish/Atlas/mcp-server/dist/index.js"],
      "env": {
        "ATLASSIAN_SITE_URL": "https://your-company.atlassian.net",
        "ATLASSIAN_EMAIL": "your-email@your-company.com",
        "ATLASSIAN_API_TOKEN": "your-api-token"
      }
    }
  }
}
```

---

### C. Command Line / Local Testing
You can run the server directly or run the automated test suite:

```bash
cd mcp-server
npm install
npm run build

# Run automated integration tests
npm test

# Launch server over stdio
npm start
```

---

## 4. Exposed MCP Tools Reference

### 1. `sentinel_test_connection`
- **Description**: Verifies Atlassian Cloud credentials and reports user profile, site URL, and accessible Jira projects.
- **Inputs**: None.

### 2. `sentinel_get_release_readiness`
- **Description**: Computes release readiness score (0-100), verdict (`READY_FOR_REVIEW`, `READY_WITH_IDENTIFIED_RISKS`, `NOT_READY`), and deductive breakdown.
- **Inputs**:
  - `releaseName` (string, default: `"2.8.0"`): Target release version.
  - `projectKey` (string, optional): Jira project key.

### 3. `sentinel_simulate_deployment_what_if` *(Signature Feature)*
- **Description**: Simulates immediate deployment outcome and models how hypothetically resolving blockers clears deduction points and reduces outage probability.
- **Inputs**:
  - `releaseName` (string): Target release version.
  - `mitigatedKeys` (array of strings): Blockers resolved (e.g. `["AUTH-104", "ADR-014"]`).

### 4. `sentinel_get_risks`
- **Description**: Retrieves classified risks across 7 deterministic categories with severity and blast radius scoring.
- **Inputs**:
  - `releaseName` (string, optional): Target release name.
  - `severity` (enum: `"CRITICAL"`, `"HIGH"`, `"MEDIUM"`, `"LOW"`, optional).
  - `category` (string, optional): e.g. `"DEPENDENCY"`, `"ARCHITECTURE"`, `"OWNERSHIP"`.

### 5. `sentinel_traverse_dependency_graph`
- **Description**: Traverses the connected relationship graph across Jira issues, components, Confluence ADRs, and teams.
- **Inputs**:
  - `rootNodeId` (string, default: `"rel-280"`): Root node ID to center on.

### 6. `sentinel_find_circular_dependencies`
- **Description**: Detects all circular blocking dependency loops using topological cycle detection.
- **Inputs**:
  - `projectKey` (string, optional): Jira project key.

### 7. `sentinel_query_architecture_decisions`
- **Description**: Indexes and searches Confluence Architecture Decision Records (ADRs) and RFCs to flag conflicts with in-flight code changes.
- **Inputs**:
  - `component` (string, optional): Governed component name.
  - `searchQuery` (string, optional): Keyword search in ADR summaries.

### 8. `sentinel_investigate_issue`
- **Description**: 360-degree deep investigation of any Jira issue or blocker with 4-tier structured reasoning (Facts, Conclusions, Assumptions, Recommendations).
- **Inputs**:
  - `issueKey` (string): Jira issue key (e.g. `"AUTH-104"`).

### 9. `sentinel_stage_mitigation_action`
- **Description**: Stages an engineering workflow action in the Action Center for human approval.
- **Inputs**:
  - `actionType` (enum: `CREATE_JIRA_ISSUE`, `ASSIGN_ISSUE`, `ADD_COMMENT`, `LINK_ISSUES`, `REQUEST_REVIEW`).
  - `targetKey` (string): Target entity key.
  - `title` (string): Action title.
  - `reason` (string): Technical justification.
  - `supportingEvidence` (string): Source citation.

### 10. `sentinel_execute_approved_action`
- **Description**: Human-in-the-Loop execution: executes the action on Jira Cloud and logs to the immutable audit trail.
- **Inputs**:
  - `actionId` (string): ID of staged action.
  - `actionType` (string): Action type.
  - `targetKey` (string): Target entity key.
  - `executedBy` (string): Human authorizer name.
  - `confirmed` (boolean): Safety assertion (must be `true`).
  - `summary` (string, optional): Ticket summary.
  - `details` (string, optional): Execution notes.

### 11. `sentinel_get_audit_trail`
- **Description**: Retrieves the immutable audit log of all actions dispatched through SENTINEL for SOC2 compliance.
- **Inputs**:
  - `limit` (number, optional, default: 20): Maximum records.

---

## 5. MCP Resources & Prompts

### Resources
- `sentinel://release/2.8.0/readiness`: Live release readiness certification JSON.
- `sentinel://risks/active`: Active risk register JSON.

### Prompts
- `audit_release_gate`: Directs AI to investigate a release gate and formulate an executive deployment decision memo.
- `resolve_blocker_cycle`: Directs AI to analyze circular dependencies and propose a step-by-step unblocking resolution sequence.
