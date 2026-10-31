# SENTINEL — Architecture Specification
## Autonomous Engineering Risk Intelligence System

---

## 1. Executive Architecture Summary

**SENTINEL** is an enterprise-grade engineering risk intelligence platform built for Atlassian Forge. It ingests, normalizes, and correlates engineering metadata across Jira, Confluence, Bitbucket, and the Atlassian Teamwork Graph to answer the critical questions:
- *What could go wrong?*
- *Why could it happen?*
- *Which components and teams are affected?*
- *What previous decisions or policies are violated?*
- *What evidence supports each risk?*
- *What concrete actions should be taken before shipping?*

The system follows the core architectural paradigm:
$$\text{Context} \longrightarrow \text{Intelligence} \longrightarrow \text{Evidence} \longrightarrow \text{Decision} \longrightarrow \text{Action}$$

```mermaid
flowchart TD
    subgraph AtlassianEcosystem["Atlassian Ecosystem & Data Sources"]
        JIRA["Jira Software API v3<br/>(Issues, Sprints, Releases, Components, Links)"]
        CONF["Confluence API v2<br/>(ADRs, Architecture Docs, Runbooks)"]
        BB["Bitbucket API v2<br/>(PRs, Branches, Diffs, Reviewers)"]
        TWG["Teamwork Graph API<br/>(GraphQL / Cypher Traversal)"]
    end

    subgraph ForgeBackend["Forge FaaS Runtime & Resolvers"]
        ROVO["Rovo Agent Engine<br/>(rovo:agent & rovo:action)"]
        AUTH["Auth & Permission Gate<br/>(asUser() / asApp() Least Privilege)"]
        INGEST["Multi-Source Data Ingestion & Normalizer"]
        
        subgraph IntelligenceCore["SENTINEL Intelligence Core"]
            GRAPH["Engineering Knowledge Graph<br/>(Directed Acyclic Graph & Cycle Detector)"]
            RISK_ENG["Deterministic Risk Classifier<br/>(7 Risk Categories & Confidence Scoring)"]
            READINESS["Release Readiness Calculator<br/>(Transparent Weightings 0-100)"]
            DECISION_ENG["Decision Intelligence & ADR Matcher"]
            AI_GATEWAY["Pluggable AI Investigation Gateway<br/>(Prompt Injection Sanitizer & Schema Validator)"]
        end
        
        STORAGE["Forge Key-Value Storage<br/>(Audit Logs, Cached Snapshots, Custom Policies)"]
    end

    subgraph CustomUI["Custom UI Frontend (React + TypeScript)"]
        ROUTER["Modular Navigation Controller"]
        S1["1. Command Center"]
        S2["2. Risk Explorer"]
        S3["3. Dependency Map (Interactive SVG/Canvas)"]
        S4["4. AI Investigator (Chat + Citations)"]
        S5["5. Release Guardian ('Deploy Now?' Simulator)"]
        S6["6. Decision Intelligence (ADR Knowledge Base)"]
        S7["7. Action Center (Approval & Write Execution)"]
        S8["8. Integration Settings & System Health"]
    end

    JIRA --> AUTH
    CONF --> AUTH
    BB --> AUTH
    TWG --> AUTH
    AUTH --> INGEST
    INGEST --> GRAPH
    GRAPH --> RISK_ENG
    GRAPH --> READINESS
    GRAPH --> DECISION_ENG
    RISK_ENG --> AI_GATEWAY
    ROVO <--> AI_GATEWAY
    
    ForgeBackend <== "Forge Bridge (@forge/bridge)" ==> CustomUI
```

---

## 2. Core Modules Architecture

### Module A: Risk Intelligence Engine
- **Purpose**: Evaluates connected entity states to identify risks across 7 standardized categories:
  1. `Release Risk`: Unresolved critical bugs, overdue versions, unfinished release scope.
  2. `Dependency Risk`: Blocking issues unresolved, upstream team delays, circular dependencies.
  3. `Architecture Risk`: Unreviewed architectural changes, deprecated API usage, unvalidated ADRs.
  4. `Ownership Risk`: Components or repositories modified without confirmed engineering owner.
  5. `Testing Risk`: Insufficient QA coverage, failing tests, pull requests missing testing notes.
  6. `Security Workflow Risk`: High-severity security issues open, unreviewed auth/crypto changes.
  7. `Operational Risk`: Runbooks missing, rollback steps undefined, database migrations without rollback.
- **Explainability**: Every risk calculates:
  - `Risk Score = Severity × Probability × Blast Radius`
  - Explicit evidentiary facts (e.g. `Jira: AUTH-104 is in In Progress, marked as Blocker for Release 2.8.0`).
  - Distinguishes `CONFIRMED_BLOCKER`, `POTENTIAL_RISK`, and `AI_HYPOTHESIS`.

### Module B: Dependency Intelligence & Graph Engine
- **Nodes**:
  - `Project`, `Issue`, `User`, `Team`, `Component`, `Repository`, `PullRequest`, `Document` (ADR), `Release` (FixVersion).
- **Edges**:
  - `WORKS_ON` (User $\to$ Issue)
  - `BLOCKS` / `IS_BLOCKED_BY` (Issue $\to$ Issue)
  - `IMPLEMENTS` (PullRequest $\to$ Issue)
  - `DESCRIBES` (Document $\to$ Component)
  - `GOVERNS` (Decision/ADR $\to$ Component/Issue)
  - `DEPENDS_ON` (Component $\to$ Component)
  - `BELONGS_TO` (Issue $\to$ Project)
  - `TARGETS_RELEASE` (Issue/PR $\to$ Release)
- **Algorithms**:
  - Topological cycle detection (detecting circular dependency deadlocks).
  - Critical path traversal (calculating minimum blocking chains before release).
  - Orphan node identification (identifying issues with no parent epic or components with no owner).
  - Provenance tagging: Every node/edge tags whether it was ingested via `JIRA_REST`, `CONFLUENCE_REST`, `BITBUCKET_REST`, `TEAMWORK_GRAPH_API`, or `INFERRED_SYNTHESIZED`.

### Module C: SENTINEL AI Investigator
- **Context Construction Pipeline**:
  - Sanitizes user query to prevent prompt injection.
  - Retrieves relevant subgraph from the Knowledge Graph.
  - Gathers related ADR excerpts, Jira summaries, and PR statuses.
  - Assembles a rigid system prompt with explicit constraints against hallucination.
- **Response Format**: Strictly structured into 4 sections:
  1. **Retrieved Facts** (verifiable data points with direct Atlassian links).
  2. **Reasoned Conclusions** (logical deduplication and risk synthesis).
  3. **Unverified Assumptions / Unknowns** (missing information highlighted).
  4. **Recommended Next Steps** (actionable workflows).

### Module D: Decision Intelligence
- **Architecture Decision Record (ADR) Indexing**:
  - Ingests Confluence pages tagged with labels like `adr`, `architecture-decision`, `rfc`, or title prefixes `[ADR]`.
  - Parses status (`Accepted`, `Proposed`, `Deprecated`, `Superseded`).
  - Matches ADR scope to Jira issue components and labels.
  - Detects violations (e.g., ADR-014 states *"All authentication modifications require dual security approval"*, while PR-42 alters `auth-service` without security reviewers).

### Module E: Release Guardian & "What Happens If We Deploy Now?"
- **Readiness Scoring Model**:
  - Scale: 0 to 100.
  - Base Score: 100.
  - Deductions:
    - Confirmed Critical/Blocker Issue Open: -25 per issue
    - Unresolved Blocker in Dependency Chain: -15 per blocker
    - Architecture Review Pending / Violated: -15 per violation
    - Unreviewed / Stale PR in Scope: -10 per PR
    - Unowned Component Modified: -10 per component
    - Missing QA Signoff: -15
  - Verdict Classification:
    - 85–100: **READY_FOR_REVIEW**
    - 65–84: **READY_WITH_IDENTIFIED_RISKS**
    - 0–64: **NOT_READY**
    - Missing Core Telemetry: **INSUFFICIENT_INFORMATION**
- **Simulation Timeline**: Step-by-step audit showing the blast radius, predicted incident types, and required pre-flight checklist.

### Module F: Action Center & Human-in-the-Loop Governance
- Supported Actions:
  - `CREATE_JIRA_ISSUE` (e.g., mitigation task, security review blocker)
  - `ASSIGN_ISSUE` (assign unowned critical task to component lead)
  - `ADD_COMMENT` (add automated risk warning to release epic)
  - `LINK_ISSUES` (create `blocks` / `depends on` relationship in Jira)
- Safety Model:
  - All write actions require explicit human confirmation with preview diff.
  - Comprehensive action audit history recorded in Forge Key-Value storage.

---

## 3. Technology Stack & Integration Boundaries

| Layer | Technology | Rationale |
| :--- | :--- | :--- |
| **Platform** | Atlassian Forge (Node.js runtime) | Serverless, enterprise-secure hosting inside Atlassian cloud boundary. |
| **Frontend** | React 18, TypeScript, TailwindCSS / Atlassian Design Tokens | Rich, responsive Custom UI with dark-first enterprise design. |
| **Backend** | Forge Functions & `@forge/resolver` | Type-safe RPC between Custom UI and Jira/Confluence. |
| **Graphing** | Interactive SVG / HTML5 Canvas Graph Renderer | High performance, zero external telemetry leaks, zoom/pan/filter. |
| **AI Layer** | Forge Rovo Agent + Pluggable LLM Gateway | Native Rovo conversational experience + deterministic fallback. |
| **Storage** | Forge Storage API (`@forge/api` storage) | Persistent settings, action audits, and snapshot caching. |

---

## 4. Entity Relationship Model

```mermaid
erDiagram
    PROJECT ||--o{ ISSUE : contains
    PROJECT ||--o{ COMPONENT : defines
    PROJECT ||--o{ RELEASE : schedules
    USER ||--o{ ISSUE : assigned_to
    USER ||--o{ COMPONENT : leads
    ISSUE ||--o{ ISSUE : blocks
    ISSUE }o--|| COMPONENT : touches
    ISSUE }o--|| RELEASE : fix_version
    PULL_REQUEST ||--|| ISSUE : implements
    DOCUMENT ||--o{ COMPONENT : describes
    DECISION ||--o{ COMPONENT : governs
    DECISION ||--o{ ISSUE : constrains
    RISK }o--|| RELEASE : threatens
    RISK }o--o{ ISSUE : triggered_by
    RISK }o--o{ DECISION : violates
    ACTION }o--|| RISK : mitigates
```

