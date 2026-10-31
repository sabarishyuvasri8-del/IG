# SENTINEL — API Integrations & Scopes Reference

This document provides a detailed specification of all Atlassian APIs, Forge scopes, modules, and integration behaviors utilized by SENTINEL.

---

## 1. Forge Manifest Modules

```yaml
modules:
  # 1. Main Global Command Center in Jira
  jira:globalPage:
    - key: sentinel-command-center
      title: SENTINEL Risk Intelligence
      resource: main-ui
      resolver:
        function: resolver-fn

  # 2. Project-level Release Guardian & Risk View
  jira:projectPage:
    - key: sentinel-project-guardian
      title: SENTINEL Guardian
      resource: main-ui
      resolver:
        function: resolver-fn

  # 3. Backend Resolver Function
  function:
    - key: resolver-fn
      handler: index.handler

  # 4. Forge Rovo Agent Module
  rovo:agent:
    - key: sentinel-risk-agent
      name: Sentinel Risk Guardian
      description: Autonomous Engineering Risk Intelligence System that detects release risks, cross-team blockers, and architecture conflicts.
      prompt: >
        You are Sentinel, an autonomous engineering risk intelligence assistant.
        You investigate software releases, Jira dependencies, Confluence architecture decisions,
        and Bitbucket pull requests to detect risks before production deployment.
        Always ground your analysis in verified facts, cite specific Jira issue keys and Confluence URLs,
        distinguish confirmed blockers from potential risks, and propose actionable mitigations.
      conversationStarters:
        - "What happens if we deploy version 2.8.0 right now?"
        - "Are there unresolved blockers or dependency risks in the current sprint?"
        - "Show me architectural decisions conflicting with recent changes."
        - "Which components in the upcoming release lack clear ownership?"
      actions:
        - investigate-release-risks-action
        - inspect-dependency-chain-action
        - recommend-mitigations-action

  # 5. Rovo Actions
  action:
    - key: investigate-release-risks-action
      name: Investigate Release Risks
      function: resolver-fn
      description: Queries connected Jira issues, versions, and blockers to calculate release readiness and risk factors.
    - key: inspect-dependency-chain-action
      name: Inspect Dependency Chain
      function: resolver-fn
      description: Traverses the engineering dependency graph for a specific issue or component to identify upstream blockers.
    - key: recommend-mitigations-action
      name: Recommend Mitigations
      function: resolver-fn
      description: Suggests corrective workflows such as creating follow-up tasks, requesting reviews, or assigning owners.

resources:
  - key: main-ui
    path: static/frontend/build
```

---

## 2. Required Scopes & Least Privilege Model

| Scope | Purpose | Usage Type |
| :--- | :--- | :--- |
| `read:jira-work` | Ingest Jira issues, issue links, priorities, changelogs, and statuses | Mandatory Read |
| `read:jira-user` | Identify issue assignees, reporters, and component leads | Mandatory Read |
| `read:project:jira` | Ingest project metadata, components, and project versions | Mandatory Read |
| `read:issue-details:jira` | Fetch complete issue descriptions and field values | Mandatory Read |
| `write:jira-work` | Execute user-approved mitigation tasks, issue linkings, and comments | Conditional Write (Human-in-the-Loop) |
| `read:confluence-content.all` | Ingest architecture decision records (ADRs) and technical docs | Optional Read (ADR matching) |
| `read:confluence-space.summary` | List relevant engineering spaces | Optional Read |
| `search:confluence` | Search Confluence for architectural guidelines matching components | Optional Read |
| `storage:app` | Persist audit trails, custom risk weightings, and cache snapshots | Platform Storage |

---

## 3. Jira REST API v3 Integration Endpoints

All calls are routed through `@forge/api` using `api.asUser().requestJira(route`...`)`:

### 3.1 Project & Release Ingestion
- `GET /rest/api/3/project/{projectIdOrKey}`: Fetches project details, lead, and description.
- `GET /rest/api/3/project/{projectIdOrKey}/versions`: Fetches all FixVersions, release dates, and release status (`released`, `archived`, `overdue`).
- `GET /rest/api/3/project/{projectIdOrKey}/components`: Fetches software components and lead account IDs to verify ownership.

### 3.2 Issues & Dependency Ingestion
- `POST /rest/api/3/search/jql` or `GET /rest/api/3/search`:
  - Query: `project = :projectKey AND fixVersion = :versionName ORDER BY priority DESC`
  - Fields requested: `summary, status, priority, issuetype, assignee, reporter, components, fixVersions, issuelinks, created, updated, duedate`.
- `GET /rest/api/3/issue/{issueIdOrKey}`: Fetches complete relationship graph for a focal issue.
- `GET /rest/api/3/issueLinkType`: Ingests link type definitions (`Blocks`, `Is Blocked By`, `Relates To`, `Duplicates`).

### 3.3 Human-in-the-Loop Write Actions
- `POST /rest/api/3/issue`: Creates mitigation task or follow-up issue with user consent.
- `POST /rest/api/3/issueLink`: Links related or blocking issues.
- `POST /rest/api/3/issue/{issueIdOrKey}/comment`: Posts risk mitigation notices to release epics.

---

## 4. Confluence REST API v2 Integration Endpoints

All calls are routed through `api.asUser().requestConfluence(route`...`)`:

- `GET /wiki/api/v2/pages?body-format=storage`: Fetches Confluence documentation pages.
- `GET /wiki/api/v2/spaces`: Lists spaces to discover engineering architecture documentation.
- `GET /wiki/rest/api/content/search?cql=...`: Searches for pages labeled `adr`, `architecture`, `decision`, or `rfc`.

---

## 5. Teamwork Graph API (GraphQL) Integration

When authorized, queries are dispatched to Atlassian Gateway via `api.asUser().requestAtlassian(route`/graphql/twg`, ...)`:

```graphql
query SentinelTeamworkGraph($workspaceId: ID!) {
  graph(id: $workspaceId) {
    nodes {
      id
      type
      properties {
        key
        value
      }
    }
    edges {
      source
      target
      relationshipType
    }
  }
}
```

### Graceful Fallback Strategy
Because the Teamwork Graph API is currently in selective preview / EAP:
1. SENTINEL executes a capability check against `/graphql/twg`.
2. If access is granted, Teamwork Graph relationship topology is ingested and labeled `DATA_SOURCE: TEAMWORK_GRAPH_API`.
3. If access is denied (HTTP 401/403/404), SENTINEL automatically activates the **Synthesized Graph Engine**, constructing the exact relationship graph directly from Jira Issue Links (`issuelinks`), Component dependencies, and Confluence page references, labeling them `DATA_SOURCE: SYNTHESIZED_LOCAL_RELATIONSHIP`.
4. The user interface explicitly informs the user of the exact source of all graph data.

---

## 6. Bitbucket Integration (Optional / Preview)

Where authorized, Bitbucket repositories and open pull requests are queried via:
- `GET /2.0/repositories/{workspace}/{repo_slug}/pullrequests`: Ingests open PRs targeting release branches, unreviewed PR counts, and build statuses.
- Fallback: When Bitbucket is unconfigured, Jira Development Information (`/rest/api/3/issue/{key}?expand=names,renderedFields`) is inspected for associated commits and branches.

---

## 7. Model Context Protocol (MCP) Server Integration

SENTINEL provides a full-stretched Model Context Protocol (MCP) server in [`mcp-server/`](file:///Users/sabarish/Atlas/mcp-server/) conforming to the official `@modelcontextprotocol/sdk` standard.

### User Account Authentication
External AI clients connect using the user's Atlassian credentials via environment variables or CLI flags (`--url`, `--email`, `--token`, `--bearer`, `--transport`, `--port`):
- `ATLASSIAN_SITE_URL`: `https://your-domain.atlassian.net`
- `ATLASSIAN_EMAIL`: User account email (for Basic Auth)
- `ATLASSIAN_API_TOKEN`: Atlassian Cloud API token (created at `id.atlassian.com`)
- `ATLASSIAN_BEARER_TOKEN`: (Alternative) OAuth 3LO or Personal Access Token (PAT)
- `ATLASSIAN_PROJECT_KEY`: Default Jira project key (e.g. `ATLAS`)
- `ATLASSIAN_TARGET_RELEASE`: Default target release name (e.g. `2.8.0`)
- `MCP_TRANSPORT`: `stdio` (default) or `sse` (HTTP Server-Sent Events)

When credentials are provided, SENTINEL authenticates via HTTP Basic Auth or Bearer Token (`api.asUser` equivalent) and queries real live Jira Cloud issues, components, versions, and Confluence ADRs. If credentials are not supplied, the server falls back gracefully to simulated benchmark mode with explicit source provenance tagging.

### Exposed MCP Tools (16 Enterprise Tools)
1. `sentinel_test_connection`: Tests authentication against Atlassian Cloud and returns user profile, site URL, latency, and accessible projects.
2. `sentinel_get_release_readiness`: Evaluates 100-point release readiness score, verdict, and transparent deduction breakdown.
3. `sentinel_simulate_deployment_what_if`: Signature "What Happens If We Deploy Now?" feature. Simulates hypothetical mitigation of blockers and recalculates score and outage probability in real time.
4. `sentinel_get_risks`: Retrieves classified engineering risks across 7 deterministic categories with severity and blast radius scoring.
5. `sentinel_traverse_dependency_graph`: Traverses connected relationships across Jira issues, components, ADRs, and teams.
6. `sentinel_find_circular_dependencies`: Detects circular blocking dependency loops using topological cycle detection.
7. `sentinel_query_architecture_decisions`: Indexes and queries Confluence ADRs and RFCs for architectural policy violations.
8. `sentinel_investigate_issue`: Deep 360° investigation of a Jira issue with 4-tier structured reasoning (Facts, Conclusions, Assumptions, Recommendations).
9. `sentinel_stage_mitigation_action`: Stages a mitigation workflow for human approval (zero unconfirmed autonomous writes).
10. `sentinel_execute_approved_action`: Human-in-the-Loop execution on Jira Cloud with immutable local audit logging (`.sentinel_audit_log.json`). Requires `confirmed: true`.
11. `sentinel_get_audit_trail`: Retrieves the immutable audit log for enterprise SOC2 compliance.
12. `sentinel_jql_search_issues`: Arbitrary JQL query execution with automated SENTINEL risk scoring and blocker enrichment.
13. `sentinel_analyze_pr_impact`: Evaluates in-flight PRs or branch changes against Confluence ADR policies and component ownership before merging.
14. `sentinel_generate_release_notes`: Generates executive, changelog-grounded release notes combining completed features, in-flight blockers, governed ADRs, and risk disclosures.
15. `sentinel_reassess_after_mitigation`: Continuous reassessment delta producing before/after scoring and gate progress.
16. `sentinel_export_compliance_report`: Generates Change Advisory Board (CAB) & SOC2 compliance certification export in Markdown or JSON.

### Dynamic Resource Templates & Prompts
- **Resources**:
  - `sentinel://release/{name}/readiness` (dynamic release assessment JSON)
  - `sentinel://issue/{key}/investigation` (dynamic 360° structured investigation JSON)
  - `sentinel://risks/active` (active risk register JSON)
  - `sentinel://audit/trail` (immutable audit trail JSON)
- **Prompts**:
  - `audit_release_gate`: Orchestrates full release audit and executive deployment memo.
  - `resolve_blocker_cycle`: Diagnoses circular blockers and proposes topological resolution sequence.
  - `release_go_no_go_meeting`: Generates structured Change Advisory Board meeting agenda and briefing.

### Dual Transport Support
- **stdio**: Standard input/output for local desktop clients (Claude Desktop, Cursor, Antigravity).
- **sse**: HTTP Server-Sent Events on port 3001 (configurable via `--port` or `PORT`) with `/sse`, `/message`, `/health`, and embedded web status dashboard.



