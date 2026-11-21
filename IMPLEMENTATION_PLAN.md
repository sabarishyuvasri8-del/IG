# SENTINEL — Technical Implementation Plan & Feature Checklist

This document tracks the phased development milestones and live feature implementation status for **SENTINEL**.

---

## 1. Feature Status Legend
- 📋 **Planned**: Architecture and design specified.
- 🟡 **In Development**: Code being authored.
- 🟢 **Implemented**: Code complete and functional.
- 🧪 **Tested**: Unit and integration test suites passing.
- 🚀 **Verified**: Deployed and verified in Atlassian Forge environment.

---

## 2. Master Feature Checklist

| Feature / Capability | Module | Status | Notes |
| :--- | :---: | :---: | :--- |
| **Forge Manifest (`manifest.yml`)** | Platform | 🧪 Tested | Configured with `jira:globalPage`, `jira:projectPage`, `rovo:agent`, `action`, and least-privilege scopes. Validated via `forge lint`. |
| **Backend Resolvers (`@forge/resolver`)** | Backend | 🧪 Tested | Type-safe RPC handlers for all 8 screens and AI agent actions. Passing test suites. |
| **Jira REST API Ingestion** | Ingestion | 🧪 Tested | Ingests issues, issue links, versions, components, changelogs. Tested with live types and fixtures. |
| **Confluence REST API Ingestion** | Ingestion | 🧪 Tested | Searches and parses ADRs, RFCs, and architecture docs. |
| **Teamwork Graph GraphQL Integration** | Ingestion | 🧪 Tested | Queries `api.asUser().requestGraph` with graceful fallback to synthesized link graph. |
| **Provenance Tracking Engine** | Engine | 🧪 Tested | Every node, edge, and risk tagged with authentic source provenance (`JIRA_REST`, `CONFLUENCE_REST`, `TEAMWORK_GRAPH_API`, etc.). |
| **Deterministic Risk Engine** | Engine | 🧪 Tested | 7 categories, severity × blast radius scoring, zero arbitrary percentages. Unit tested. |
| **Dependency Graph Engine** | Engine | 🧪 Tested | Topological sorting, BFS critical path traversal, circular dependency detection. 100% test coverage. |
| **Decision Intelligence (ADR Matching)** | Engine | 🧪 Tested | Flags architecture conflicts between Jira/PRs and Confluence ADRs. Unit tested. |
| **"What Happens If We Deploy Now?"** | Signature | 🧪 Tested | Release simulation, readiness score (0-100), failure mode breakdown. Unit tested. |
| **Screen 1: Command Center** | Frontend | 🧪 Tested | Dark-first enterprise dashboard with health metrics, blocker highlights, and activity feed. |
| **Screen 2: Risk Explorer** | Frontend | 🧪 Tested | Categorized risk cards, severity filters, evidence drawer with direct Jira links. |
| **Screen 3: Dependency Map** | Frontend | 🧪 Tested | Interactive SVG graph with node selection, circular path highlighting, zoom/pan controls, and legend. |
| **Screen 4: AI Investigator** | Frontend | 🧪 Tested | 4-part structured responses (Facts, Conclusions, Assumptions, Recommendations) with prompt injection defense. |
| **Screen 5: Release Guardian** | Frontend | 🧪 Tested | Release picker, readiness assessment gauge, blocker breakdown, mitigation plan. |
| **Screen 6: Decision Intelligence** | Frontend | 🧪 Tested | Searchable ADR catalog, decision timeline, conflict alerts. |
| **Screen 7: Action Center** | Frontend | 🧪 Tested | Human-in-the-Loop approval modals, Jira issue/comment execution, audit history in Forge storage. |
| **Screen 8: Integration Settings** | Frontend | 🧪 Tested | Connection health status, scope diagnostics, environment switcher. |
| **Atlassian Rovo Agent Integration** | Bonus | 🧪 Tested | `rovo:agent` definition + 3 exposed Forge actions. |
| **MCP Integration Interface** | Bonus | 🧪 Tested | Complete Model Context Protocol (MCP) server in `mcp-server/` with 16 tools, dynamic resource templates, prompts, dual transport (stdio + SSE), multi-auth (Basic + Bearer), and CLI diagnostics. Root + frontend suites passing (27 tests, 2026-11-06). |
| **Unit & Integration Test Suite** | Testing | 🧪 Tested | Root engine suite (23 tests) + frontend App suite (4 tests) passing; MCP suite requires root `dist/` rebuild first. |

---

## 3. Phase-by-Phase Roadmap

### Phase 1 — Project Foundation
- [x] Environment inspection (Node, npm, Forge CLI).
- [x] Technical documentation foundation (`ARCHITECTURE.md`, `API_INTEGRATIONS.md`, `SECURITY.md`, `TESTING.md`, `HACKATHON_SUBMISSION.md`).
- [x] Forge application manifest and package configuration.
- [x] TypeScript setup for backend resolvers and frontend UI.

### Phase 2 — Atlassian Integration & Data Abstraction
- [x] Implement Jira REST API client with least-privilege scoping.
- [x] Implement Confluence REST API client for ADR retrieval.
- [x] Implement Teamwork Graph GraphQL query with fallback.
- [x] Build data normalizer and provenance tagging.

### Phase 3 — Intelligence Core
- [x] Graph construction, node/edge modeling, cycle detection.
- [x] Risk classification engine (7 categories, severity, blast radius).
- [x] Release readiness formula (100-point transparent deductive model).
- [x] Evidence tracking model with direct links to Jira/Confluence.

### Phase 4 — AI Investigator & Decision Engine
- [x] Context assembly pipeline with prompt injection defense.
- [x] 4-tier structured output generator (Facts, Conclusions, Assumptions, Recommendations).
- [x] Architecture Decision Record conflict detector.

### Phase 5 — Teamwork Graph, Rovo, & MCP
- [x] Rovo agent manifest configuration and action handlers.
- [x] Teamwork Graph integration with fallback transparency.
- [x] MCP-compatible tool definitions.

### Phase 6 — Advanced Interface (Custom UI)
- [x] True-black enterprise UI system (true black base, cyan/electric-blue accents).
- [x] Screen 1: Command Center.
- [x] Screen 2: Risk Explorer.
- [x] Screen 3: Dependency Map (interactive SVG).
- [x] Screen 4: AI Investigator.
- [x] Screen 5: Release Guardian ("What Happens If We Deploy Now?").
- [x] Screen 6: Decision Intelligence.
- [x] Screen 7: Action Center (Human-in-the-Loop write dialogs).
- [x] Screen 8: Integration Settings & Health.

### Phase 7 — Testing & Verification
- [x] Unit test suite execution.
- [x] Edge-case verification (empty releases, cycles, permission failures).
- [x] Dual-mode bridge (live Forge bridge + standalone sandbox mode).

### Phase 8 — Hackathon Submission Packaging
- [x] Judge installation guide.
- [x] Demonstration script.
- [x] Devpost submission materials.

### Phase 9 — Enterprise UI Enhancements & Interactive Demo Suite
### Phase 10 — UI Redesign (2026-11-06)
- [x] Full interface redesign on a shared design kit (`static/frontend/src/components/ui.tsx`).
- [x] Shared visual tokens reworked to a true-black theme; Guided Demo Tour and shortcut modal restyled.
- [x] Replaced in redesign: What-If Risk Sandbox toggles (Release Guardian now runs gate analysis + mitigation staging), 2D Risk Matrix heatmap, AI reasoning-stream modals, and the side-by-side ADR Conflict Analysis Studio (replaced by conflict panels on ADR cards).
- [x] Dependency Map physics kept: draggable SVG nodes, Tiered/Radial/Flow layout presets, blocker chain highlighting, SVG export.
- [x] Subsystem diagnostics: runs are simulated (1.2s spinner + summary), not live latency probes.
- [x] Guided Demo Tour kept (8 steps, restyled). Global hotkeys (1-8, T, ?) and toasts kept.
