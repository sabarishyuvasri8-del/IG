# SENTINEL
### Autonomous Engineering Risk Intelligence System
> *"See the risks before they become incidents."*

---

## What is SENTINEL?

**SENTINEL** is an autonomous engineering risk intelligence platform built for Atlassian Forge. It analyzes the connected context between Jira issues, Confluence architectural decisions, Bitbucket pull requests, and the Atlassian Teamwork Graph to identify potential engineering risks before software is deployed to production.

Traditional project management tools tell you *what* is happening. **SENTINEL** explains:
- **What could go wrong?**
- **Why could it happen?**
- **Which components and developers are involved?**
- **What previous decisions or policies are violated?**
- **What evidence supports the risk?**
- **What should happen next?**

---

## Key Features

1. **"What Happens If We Deploy Now?" (Signature Feature)**:
   - Select any release or sprint to simulate deployment risk.
   - Computes an explainable release readiness score (0-100) based on real blockers, unreviewed architectural changes, missing owners, and unreviewed pull requests.
   - Outlines predicted failure modes and critical path dependencies before any code reaches staging or production.

2. **Interactive Dependency Map**:
   - Directed relationship graph visualizing issues, developers, components, ADRs, and releases.
   - Automatically detects circular dependency deadlocks and critical blocking chains.
   - Visualizes exact data provenance (`JIRA_REST`, `CONFLUENCE_REST`, `TEAMWORK_GRAPH_API`, `SYNTHESIZED_LOCAL_RELATIONSHIP`).

3. **Risk Intelligence Engine**:
   - Classifies risks across 7 standardized engineering dimensions: *Release, Dependency, Architecture, Ownership, Testing, Security, and Operational*.
   - Strictly distinguishes confirmed blockers from potential risks and AI hypotheses.
   - Every risk is grounded in concrete evidentiary facts with clickable links to Atlassian objects.

4. **SENTINEL AI Investigator**:
   - Structured engineering Q&A (deterministic rule-based implementation).
   - Strict 4-part response architecture: *Retrieved Facts, Reasoned Conclusions, Unverified Assumptions, Recommended Actions*.
   - Query sanitization against prompt injection patterns and hallucinated issue keys.

5. **Decision Intelligence**:
   - Ingests Confluence Architecture Decision Records (ADRs) and RFCs.
   - Flags policy violations (e.g. security reviews bypassed on authentication components).

6. **Action Center (Human-in-the-Loop)**:
   - Translates risk intelligence into executable engineering workflows (create follow-ups, link blockers, request architecture reviews, post risk notices).
   - Requires explicit human preview and approval before any write action is dispatched to Jira.

7. **Native Atlassian Rovo Agent & MCP**:
   - Registered `rovo:agent` (`@Sentinel`) ready to assist users directly inside Jira and Confluence chat.
   - Exposes Forge actions for release risk analysis and dependency traversal.

---

## Technical Architecture

```
SENTINEL Platform
├── manifest.yml                     # Forge application manifest (Global page, Project page, Rovo agent, actions)
├── src/                             # Forge FaaS backend functions & resolvers
│   ├── index.ts                     # Main resolver router (@forge/resolver)
│   ├── services/
│   │   ├── jiraService.ts           # Jira REST API v3 client
│   │   ├── confluenceService.ts     # Confluence REST API v2 client
│   │   ├── teamworkGraphService.ts  # Teamwork Graph GraphQL client + Fallback
│   │   ├── bitbucketService.ts      # Bitbucket pull request client
│   │   └── storageService.ts        # Forge Key-Value audit log & settings storage
│   ├── engine/
│   │   ├── graphEngine.ts           # Directed graph construction, cycle detection, critical paths
│   │   ├── riskEngine.ts            # Deterministic risk classifier (7 categories, severity, blast radius)
│   │   ├── readinessCalculator.ts   # 100-point explainable release readiness formula
│   │   ├── decisionEngine.ts        # ADR ingestion and conflict detection
│   │   └── aiInvestigator.ts        # Context retrieval, prompt injection defense, structured responses
│   └── types/                       # Shared TypeScript interfaces
└── static/frontend/                 # Forge Custom UI (React 18 + TypeScript + Vite + TailwindCSS)
    ├── src/
    │   ├── App.tsx                  # Master application shell & navigation router
    │   ├── screens/                 # 8 Dedicated Enterprise Screens
    │   │   ├── CommandCenter.tsx    # Screen 1: Main executive dashboard
    │   │   ├── RiskExplorer.tsx     # Screen 2: Risk investigation & severity filters
    │   │   ├── DependencyMap.tsx    # Screen 3: Interactive dependency graph
    │   │   ├── AIInvestigator.tsx   # Screen 4: Conversational intelligence interface
    │   │   ├── ReleaseGuardian.tsx  # Screen 5: "What Happens If We Deploy Now?"
    │   │   ├── DecisionIntel.tsx    # Screen 6: ADR knowledge base & conflict alerts
    │   │   ├── ActionCenter.tsx     # Screen 7: Human-in-the-Loop write workflows
    │   │   └── SettingsScreen.tsx   # Screen 8: Integration status & diagnostics
    │   ├── components/              # Reusable UI component library (Cards, Badges, Modals)
    │   ├── bridge/                  # Dual-mode bridge (Live Forge bridge + Dev sandbox simulator)
    │   └── mock/                    # Authenticated sample dataset for local preview & offline demo
```

---

## Documentation Index
- [ARCHITECTURE.md](file:///Users/sabarish/Atlas/ARCHITECTURE.md) — System architecture and data flows.
- [IMPLEMENTATION_PLAN.md](file:///Users/sabarish/Atlas/IMPLEMENTATION_PLAN.md) — Phased milestones and feature status checklist.
- [API_INTEGRATIONS.md](file:///Users/sabarish/Atlas/API_INTEGRATIONS.md) — Jira, Confluence, Teamwork Graph, Rovo, and MCP specifications.
- [SECURITY.md](file:///Users/sabarish/Atlas/SECURITY.md) — Zero-trust design, prompt injection defenses, least privilege, audit trails.
- [TESTING.md](file:///Users/sabarish/Atlas/TESTING.md) — Unit, integration, and UI test specifications.
- [HACKATHON_SUBMISSION.md](file:///Users/sabarish/Atlas/HACKATHON_SUBMISSION.md) — Devpost materials, judge guide, and demo walkthrough.

---

## Quickstart Guide

### Standalone Local Preview (Fastest Evaluation)
To run and inspect the complete enterprise UI, interactive dependency graph, and risk engines locally:
```bash
cd static/frontend
npm install
npm run dev
```
Open `http://localhost:5173`.

### Deploy to Atlassian Forge Cloud Site
```bash
# In the root repository directory:
npm install
cd static/frontend && npm install && npm run build && cd ../..

# Authenticate with Forge
forge login

# Register and deploy
forge register
forge deploy

# Install on your Jira Cloud development site
forge install
```

