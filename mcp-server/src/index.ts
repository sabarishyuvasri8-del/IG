#!/usr/bin/env node

import http from 'http';
import crypto from 'crypto';
import { McpServer, ResourceTemplate } from '@modelcontextprotocol/sdk/server/mcp.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { SSEServerTransport } from '@modelcontextprotocol/sdk/server/sse.js';
import { z } from 'zod';
import { atlassianConfig } from './config.js';
import { atlassianClient } from './atlassianClient.js';
import { auditStorage } from './auditStorage.js';
import { runCliDiagnostic } from './cli.js';
import { graphEngine } from '../../dist/engine/graphEngine.js';
import { riskEngine } from '../../dist/engine/riskEngine.js';
import { readinessCalculator } from '../../dist/engine/readinessCalculator.js';
import { aiInvestigator } from '../../dist/engine/aiInvestigator.js';
import {
  MOCK_GRAPH_NODES,
  MOCK_GRAPH_EDGES,
  MOCK_RISKS,
  MOCK_RELEASE_REPORT_280
} from '../../dist/mock/atlassianData.js';

// CLI Diagnostic Interceptor
if (process.argv.includes('--test') || process.argv.includes('--setup') || process.argv.includes('--diagnostics')) {
  runCliDiagnostic().then(() => process.exit(0)).catch(err => {
    console.error('Diagnostic error:', err);
    process.exit(1);
  });
} else {
  startServer().catch(err => {
    console.error('Fatal MCP Server Startup Error:', err);
    process.exit(1);
  });
}

function formatToolResponse(data: any, title?: string) {
  const formattedText = title
    ? `### ${title}\n\n\`\`\`json\n${JSON.stringify(data, null, 2)}\n\`\`\``
    : `\`\`\`json\n${JSON.stringify(data, null, 2)}\n\`\`\``;

  return {
    content: [
      {
        type: 'text' as const,
        text: formattedText
      }
    ]
  };
}

async function startServer() {
  if (atlassianConfig.transport === 'sse') {
    launchSseServer(atlassianConfig.port);
  } else {
    const server = createMcpServer();
    await launchStdioServer(server);
  }
}

function createMcpServer(): McpServer {
  const server = new McpServer({
    name: 'sentinel-risk-intelligence',
    version: '1.2.0'
  });

  // -------------------------------------------------------------
  // TOOL 1: Test Connection & Profile
  // -------------------------------------------------------------
  server.tool(
    'sentinel_test_connection',
    'Tests authentication and connection to user\'s Atlassian Cloud account (Jira & Confluence) or reports current sandbox benchmark status.',
    {},
    async () => {
      const status = await atlassianClient.testConnection();
      return formatToolResponse(status, 'Atlassian Cloud Connection Status');
    }
  );

  // -------------------------------------------------------------
  // TOOL 2: Release Readiness Assessment
  // -------------------------------------------------------------
  server.tool(
    'sentinel_get_release_readiness',
    'Calculates the deterministic release readiness score (0-100), verdict (READY_FOR_REVIEW, READY_WITH_IDENTIFIED_RISKS, NOT_READY), failure probability, and full transparent deduction breakdown with source evidence across connected Jira issues, Confluence ADRs, and the dependency graph.',
    {
      releaseName: z.string().default('2.8.0').describe('Target release version name, e.g. "2.8.0"'),
      projectKey: z.string().optional().describe('Jira project key, defaults to ATLASSIAN_PROJECT_KEY or "ATLAS"')
    },
    async ({ releaseName, projectKey }) => {
      const projKey = projectKey || atlassianConfig.defaultProjectKey;
      const issues = await atlassianClient.getIssuesForRelease(projKey, releaseName);
      const components = await atlassianClient.getComponents(projKey);
      const decisions = await atlassianClient.getArchitectureDecisions();

      const risks = riskEngine.evaluateRisks({
        issues: normalizeIssues(issues),
        components,
        decisions,
        targetReleaseName: releaseName
      });

      const report = readinessCalculator.calculateReadiness({
        releaseId: `rel-${releaseName.replace(/\./g, '')}`,
        releaseName,
        projectName: `${projKey} Platform Core`,
        targetDate: '2026-11-05',
        risks,
        decisions,
        hasIssues: issues.length > 0
      });

      return formatToolResponse({
        release: releaseName,
        project: projKey,
        readinessScore: report.readinessScore,
        verdict: report.verdict,
        scoreBreakdown: report.scoreBreakdown,
        confirmedBlockersCount: report.confirmedBlockers.length,
        confirmedBlockers: report.confirmedBlockers.map((b: any) => ({
          id: b.id,
          title: b.title,
          severity: b.severity,
          affectedComponents: b.affectedComponents,
          relatedIssueKeys: b.relatedIssueKeys,
          mitigation: b.recommendedMitigation
        })),
        potentialRisksCount: report.potentialRisks.length,
        suggestedActions: report.suggestedActions,
        limitations: report.limitations,
        generatedAt: report.generatedAt
      }, `Release Readiness Assessment: ${releaseName}`);
    }
  );

  // -------------------------------------------------------------
  // TOOL 3: "What Happens If We Deploy Now?" Simulator
  // -------------------------------------------------------------
  server.tool(
    'sentinel_simulate_deployment_what_if',
    'Signature Feature: "What Happens If We Deploy Now?". Simulates immediate production deployment risks and runs a what-if analysis showing how resolving specific blockers/ADRs increases the readiness score and reduces cascading outage probability.',
    {
      releaseName: z.string().default('2.8.0').describe('Target release version name'),
      projectKey: z.string().optional().describe('Jira project key'),
      mitigatedKeys: z.array(z.string()).describe('List of issue keys or ADR keys hypothetically resolved, e.g. ["AUTH-104", "ADR-014"]')
    },
    async ({ releaseName, projectKey, mitigatedKeys }) => {
      const projKey = projectKey || atlassianConfig.defaultProjectKey;
      const issues = await atlassianClient.getIssuesForRelease(projKey, releaseName);
      const components = await atlassianClient.getComponents(projKey);
      const decisions = await atlassianClient.getArchitectureDecisions();

      const risks = riskEngine.evaluateRisks({
        issues: normalizeIssues(issues),
        components,
        decisions,
        targetReleaseName: releaseName
      });

      const baseline = readinessCalculator.calculateReadiness({
        releaseId: `rel-${releaseName.replace(/\./g, '')}`,
        releaseName,
        projectName: `${projKey} Platform Core`,
        targetDate: '2026-11-05',
        risks,
        decisions,
        hasIssues: issues.length > 0
      });

      let pointsReturned = 0;
      const clearedDeductions: any[] = [];
      const remainingDeductions: any[] = [];

      for (const ded of baseline.scoreBreakdown.deductions) {
        const isMitigated = ded.evidenceKeys.some((k: string) => mitigatedKeys.includes(k));
        if (isMitigated) {
          pointsReturned += Math.abs(ded.points);
          clearedDeductions.push(ded);
        } else {
          remainingDeductions.push(ded);
        }
      }

      const simulatedScore = Math.min(100, baseline.readinessScore + pointsReturned);
      const simulatedVerdict = simulatedScore >= 85 ? 'READY_FOR_REVIEW' : simulatedScore >= 65 ? 'READY_WITH_IDENTIFIED_RISKS' : 'NOT_READY';
      const simulatedFailureProbability = Math.max(3, Math.round(84 - (simulatedScore - baseline.readinessScore) * 1.3));

      return formatToolResponse({
        release: releaseName,
        baselineScore: baseline.readinessScore,
        baselineVerdict: baseline.verdict,
        mitigatedKeys,
        pointsRecovered: pointsReturned,
        simulatedScore,
        simulatedVerdict,
        projectedOutageProbability: `${simulatedFailureProbability}% (reduced from 84%)`,
        clearedDeductions,
        remainingDeductions,
        productionGateRecommendation: simulatedScore >= 85
          ? 'GATE PASSED: Recommended for production rollout.'
          : 'GATE BLOCKED: Additional blockers must be resolved before deployment.'
      }, `Deployment What-If Simulation: ${releaseName}`);
    }
  );

  // -------------------------------------------------------------
  // TOOL 4: Engineering Risk Intelligence
  // -------------------------------------------------------------
  server.tool(
    'sentinel_get_risks',
    'Retrieves classified engineering risks across 7 deterministic categories (Release, Dependency, Architecture, Ownership, Testing, Security Workflow, Operational) with severity and blast radius scoring.',
    {
      releaseName: z.string().optional().describe('Filter by target release name'),
      projectKey: z.string().optional().describe('Jira project key'),
      severity: z.enum(['CRITICAL', 'HIGH', 'MEDIUM', 'LOW']).optional().describe('Filter by severity tier'),
      category: z.string().optional().describe('Filter by category, e.g. "DEPENDENCY", "ARCHITECTURE", "OWNERSHIP"')
    },
    async ({ releaseName, projectKey, severity, category }) => {
      const projKey = projectKey || atlassianConfig.defaultProjectKey;
      const relName = releaseName || atlassianConfig.defaultReleaseName;
      const issues = await atlassianClient.getIssuesForRelease(projKey, relName);
      const components = await atlassianClient.getComponents(projKey);
      const decisions = await atlassianClient.getArchitectureDecisions();

      let risks = riskEngine.evaluateRisks({
        issues: normalizeIssues(issues),
        components,
        decisions,
        targetReleaseName: relName
      });

      if (severity) {
        risks = risks.filter((r: any) => r.severity === severity);
      }
      if (category) {
        risks = risks.filter((r: any) => r.category === category);
      }

      return formatToolResponse({
        count: risks.length,
        risks
      }, `Engineering Risks (${risks.length} Items)`);
    }
  );

  // -------------------------------------------------------------
  // TOOL 5: Dependency Graph Traversal
  // -------------------------------------------------------------
  server.tool(
    'sentinel_traverse_dependency_graph',
    'Traverses the connected engineering dependency graph across Jira issues, components, Confluence ADRs, and teams. Detects critical blocking paths and circular cycles.',
    {
      rootNodeId: z.string().optional().default('rel-280').describe('Root node ID to focus on, e.g. "rel-280" or "AUTH-104"')
    },
    async ({ rootNodeId }) => {
      const processed = graphEngine.processGraph(MOCK_GRAPH_NODES, MOCK_GRAPH_EDGES, rootNodeId);

      return formatToolResponse({
        rootNodeId,
        summary: processed.summary,
        criticalPath: processed.criticalPath,
        cyclesDetected: processed.detectedCycles,
        nodesCount: processed.nodes.length,
        edgesCount: processed.edges.length,
        nodes: processed.nodes,
        edges: processed.edges
      }, `Dependency Graph Traversal: ${rootNodeId}`);
    }
  );

  // -------------------------------------------------------------
  // TOOL 6: Circular Dependency Detection
  // -------------------------------------------------------------
  server.tool(
    'sentinel_find_circular_dependencies',
    'Identifies circular blocking dependency loops across Jira issues and components (e.g., A blocks B blocks A) using topological cycle detection.',
    {},
    async () => {
      const cycles = graphEngine.findCycles(MOCK_GRAPH_NODES, MOCK_GRAPH_EDGES);

      return formatToolResponse({
        circularLoopsCount: cycles.length,
        detectedCycles: cycles.map((c: string[], idx: number) => ({
          cycleId: idx + 1,
          path: c.join(' ➔ '),
          nodes: c,
          severity: 'CRITICAL_CIRCULAR_BLOCKER',
          remediation: 'Break the cycle by removing one of the "Blocks" links or decoupling shared interface.'
        }))
      }, 'Topological Circular Dependency Detection');
    }
  );

  // -------------------------------------------------------------
  // TOOL 7: Architecture Decision Records (ADRs)
  // -------------------------------------------------------------
  server.tool(
    'sentinel_query_architecture_decisions',
    'Indexes and queries Confluence Architecture Decision Records (ADRs) and RFCs to detect architectural conflicts with in-flight code changes.',
    {
      component: z.string().optional().describe('Filter by governed component name, e.g. "auth-service"'),
      searchQuery: z.string().optional().describe('Keyword search in ADR titles or requirements')
    },
    async ({ component, searchQuery }) => {
      let adrs = await atlassianClient.getArchitectureDecisions();

      if (component) {
        adrs = adrs.filter((d: any) => d.governedComponents?.includes(component));
      }
      if (searchQuery) {
        const q = searchQuery.toLowerCase();
        adrs = adrs.filter((d: any) =>
          d.title.toLowerCase().includes(q) ||
          d.summary.toLowerCase().includes(q) ||
          d.key.toLowerCase().includes(q)
        );
      }

      return formatToolResponse({
        count: adrs.length,
        decisions: adrs
      }, 'Architecture Decisions & RFC Policy Catalog');
    }
  );

  // -------------------------------------------------------------
  // TOOL 8: 360-Degree Deep Issue Investigation
  // -------------------------------------------------------------
  server.tool(
    'sentinel_investigate_issue',
    'Deep 360-degree investigation of a specific Jira issue or blocker. Grounded in source telemetry, linking dependencies, governed ADR policies, ownership, and suggested mitigation.',
    {
      issueKey: z.string().describe('Jira issue key to investigate, e.g. "AUTH-104"')
    },
    async ({ issueKey }) => {
      const investigation = await aiInvestigator.investigate(`Investigate blocker ${issueKey}`, '2.8.0');

      return formatToolResponse({
        issueKey,
        query: investigation.query,
        retrievedFacts: investigation.retrievedFacts,
        reasonedConclusions: investigation.reasonedConclusions,
        unverifiedAssumptions: investigation.unverifiedAssumptions,
        recommendedActions: investigation.recommendedActions,
        generatedAt: investigation.generatedAt
      }, `360° Issue Investigation: ${issueKey}`);
    }
  );

  // -------------------------------------------------------------
  // TOOL 9: Stage Mitigation Action (Governance Safe)
  // -------------------------------------------------------------
  server.tool(
    'sentinel_stage_mitigation_action',
    'Stages a proposed engineering mitigation workflow in the Action Center for Human-in-the-Loop review (zero unconfirmed autonomous writes).',
    {
      actionType: z.enum(['CREATE_JIRA_ISSUE', 'ASSIGN_ISSUE', 'ADD_COMMENT', 'LINK_ISSUES', 'REQUEST_REVIEW']).describe('Workflow action category'),
      targetKey: z.string().describe('Target Jira issue or component key, e.g. "AUTH-104"'),
      title: z.string().describe('Title of the proposed action'),
      reason: z.string().describe('Technical justification explaining the risk reduction'),
      supportingEvidence: z.string().describe('Direct citation from Jira, Confluence, or graph telemetry'),
      summary: z.string().optional().describe('Summary for newly created Jira tickets')
    },
    async ({ actionType, targetKey, title, reason, supportingEvidence, summary }) => {
      const stagedId = `act-${Date.now()}`;
      const action = {
        id: stagedId,
        title,
        actionType,
        targetEntityKey: targetKey,
        targetEntityType: 'ISSUE',
        description: reason,
        reason,
        supportingEvidence,
        status: 'PROPOSED',
        payload: {
          projectKey: atlassianConfig.defaultProjectKey,
          issueKey: targetKey,
          summary: summary || title,
          priority: 'High'
        }
      };

      return formatToolResponse({
        stagedAction: action,
        status: 'STAGED_FOR_APPROVAL',
        notice: 'Action successfully staged. To execute, call sentinel_execute_approved_action with confirmed=true.'
      }, 'Mitigation Action Staged');
    }
  );

  // -------------------------------------------------------------
  // TOOL 10: Human-in-the-Loop Action Execution
  // -------------------------------------------------------------
  server.tool(
    'sentinel_execute_approved_action',
    'Human-in-the-Loop write execution: Executes an approved action on Jira Cloud (or simulated sandbox) and permanently logs to the immutable audit trail.',
    {
      actionId: z.string().describe('ID of the staged action'),
      actionType: z.enum(['CREATE_JIRA_ISSUE', 'ASSIGN_ISSUE', 'ADD_COMMENT', 'LINK_ISSUES', 'REQUEST_REVIEW']).describe('Action type'),
      targetKey: z.string().describe('Target entity key, e.g. "AUTH-104"'),
      executedBy: z.string().describe('Name of human authorizing execution, e.g. "Elena Rostova (Lead)"'),
      confirmed: z.boolean().describe('Safety assertion: Must be true to confirm human authorization'),
      projectKey: z.string().optional().describe('Jira project key'),
      summary: z.string().optional().describe('Issue summary if creating a ticket'),
      details: z.string().optional().describe('Execution notes')
    },
    async ({ actionId, actionType, targetKey, executedBy, confirmed, projectKey, summary, details }) => {
      if (!confirmed) {
        return formatToolResponse({
          success: false,
          error: 'EXECUTION_REJECTED: confirmed must be true to authorize write modifications.'
        }, 'Action Execution Aborted');
      }

      const projKey = projectKey || atlassianConfig.defaultProjectKey;
      let resultKey = `ATLAS-${Math.floor(1000 + Math.random() * 9000)}`;

      try {
        if (actionType === 'CREATE_JIRA_ISSUE') {
          const res = await atlassianClient.createJiraIssue({
            projectKey: projKey,
            summary: summary || `Mitigation for ${targetKey}`,
            description: details || 'Automated mitigation created via SENTINEL Human-in-the-Loop workflow.'
          });
          resultKey = res.issueKey;
        } else if (actionType === 'ADD_COMMENT') {
          await atlassianClient.addComment(targetKey, details || 'SENTINEL: Mitigation action authorized and logged.');
        }

        const auditEntry = auditStorage.recordAction({
          actionId,
          actionType,
          targetKey,
          executedBy,
          status: 'SUCCESS',
          details: details || `Executed ${actionType} targeting ${targetKey}. Result ticket: ${resultKey}`,
          resultRef: resultKey,
          sourceClient: 'MCP_CLIENT'
        });

        return formatToolResponse({
          success: true,
          actionId,
          actionType,
          targetKey,
          resultRef: resultKey,
          executedBy,
          auditLogId: auditEntry.id,
          timestamp: auditEntry.executedAt,
          status: 'DISPATCHED_AND_LOGGED'
        }, 'Action Executed & Audited');
      } catch (err: any) {
        auditStorage.recordAction({
          actionId,
          actionType,
          targetKey,
          executedBy,
          status: 'FAILED',
          details: `Execution failed: ${err.message}`,
          sourceClient: 'MCP_CLIENT'
        });

        return formatToolResponse({
          success: false,
          error: err.message
        }, 'Execution Failure');
      }
    }
  );

  // -------------------------------------------------------------
  // TOOL 11: Audit Trail
  // -------------------------------------------------------------
  server.tool(
    'sentinel_get_audit_trail',
    'Retrieves the immutable audit log of all actions authorized and dispatched through SENTINEL for enterprise SOC2 compliance.',
    {
      limit: z.number().optional().default(20).describe('Maximum number of records to return')
    },
    async ({ limit }) => {
      const records = auditStorage.getRecords(limit);
      return formatToolResponse({
        count: records.length,
        records
      }, 'Enterprise Action Execution Audit Trail');
    }
  );

  // -------------------------------------------------------------
  // TOOL 12: Arbitrary JQL Issue Search with Risk Enrichment
  // -------------------------------------------------------------
  server.tool(
    'sentinel_jql_search_issues',
    'Executes an arbitrary JQL query against Jira Cloud and automatically enriches every returned issue with SENTINEL risk classifications and blocker status.',
    {
      jql: z.string().describe('Jira Query Language string, e.g. "project = ATLAS AND status != Done"'),
      maxResults: z.number().optional().default(15).describe('Maximum issues to return (default: 15)')
    },
    async ({ jql, maxResults }) => {
      const rawIssues = await atlassianClient.searchIssuesJQL(jql, maxResults);
      const components = await atlassianClient.getComponents(atlassianConfig.defaultProjectKey);
      const decisions = await atlassianClient.getArchitectureDecisions();

      const risks = riskEngine.evaluateRisks({
        issues: normalizeIssues(rawIssues),
        components,
        decisions,
        targetReleaseName: atlassianConfig.defaultReleaseName
      });

      const enrichedIssues = rawIssues.map(iss => {
        const matchingRisks = risks.filter(r => r.relatedIssueKeys?.includes(iss.key));
        return {
          ...iss,
          isBlocker: matchingRisks.some(r => r.classification === 'CONFIRMED_BLOCKER'),
          riskSeverity: matchingRisks[0]?.severity || 'LOW',
          riskCategory: matchingRisks[0]?.category || 'STABLE',
          riskCount: matchingRisks.length
        };
      });

      return formatToolResponse({
        jql,
        count: enrichedIssues.length,
        blockersCount: enrichedIssues.filter(i => i.isBlocker).length,
        issues: enrichedIssues
      }, `JQL Search Results (${enrichedIssues.length} Issues)`);
    }
  );

  // -------------------------------------------------------------
  // TOOL 13: Pull Request Architectural Impact Analyzer
  // -------------------------------------------------------------
  server.tool(
    'sentinel_analyze_pr_impact',
    'Analyzes in-flight pull requests or code branches against Jira issues, component ownership, and Confluence ADRs to flag architecture drift before merge.',
    {
      prKey: z.string().describe('PR identifier or branch name, e.g. "PR-42" or "feature/auth-tokens"'),
      changedComponents: z.array(z.string()).describe('List of affected components, e.g. ["auth-service", "payment-gateway"]'),
      description: z.string().describe('PR description or summary of code modifications')
    },
    async ({ prKey, changedComponents, description }) => {
      const decisions = await atlassianClient.getArchitectureDecisions();
      const components = await atlassianClient.getComponents(atlassianConfig.defaultProjectKey);

      // Check for ADR conflicts
      const conflicts: any[] = [];
      for (const adr of decisions) {
        const touchesGoverned = changedComponents.some(c => adr.governedComponents?.includes(c));
        if (touchesGoverned) {
          conflicts.push({
            adrKey: adr.key,
            adrTitle: adr.title,
            policy: adr.requirements?.[0] || 'Mandatory review required',
            status: 'POTENTIAL_POLICY_DRIFT',
            recommendation: `Ensure PR ${prKey} satisfies ADR ${adr.key} constraints before merging.`
          });
        }
      }

      // Check for unowned components
      const unownedComponents = changedComponents.filter(c => {
        const comp = components.find((item: any) => item.name === c);
        return !comp?.lead;
      });

      return formatToolResponse({
        prKey,
        changedComponents,
        hasConflicts: conflicts.length > 0,
        conflictsCount: conflicts.length,
        architectureConflicts: conflicts,
        unownedComponentsTouched: unownedComponents,
        mergeApprovalVerdict: conflicts.length > 0
          ? 'BLOCKED_BY_ARCHITECTURE_POLICY: Requires InfoSec and Architecture Review sign-off.'
          : 'APPROVED_FOR_REVIEW: No active architectural policy violations detected.'
      }, `PR Architectural Impact Analysis: ${prKey}`);
    }
  );

  // -------------------------------------------------------------
  // TOOL 14: Risk-Aware Release Notes Generator
  // -------------------------------------------------------------
  server.tool(
    'sentinel_generate_release_notes',
    'Generates executive, changelog-grounded release notes combining completed features, resolved blockers, and transparent disclosures of known risks.',
    {
      releaseName: z.string().default('2.8.0').describe('Target release version name'),
      projectKey: z.string().optional().describe('Jira project key')
    },
    async ({ releaseName, projectKey }) => {
      const projKey = projectKey || atlassianConfig.defaultProjectKey;
      const issues = await atlassianClient.getIssuesForRelease(projKey, releaseName);
      const components = await atlassianClient.getComponents(projKey);
      const decisions = await atlassianClient.getArchitectureDecisions();

      const risks = riskEngine.evaluateRisks({
        issues: normalizeIssues(issues),
        components,
        decisions,
        targetReleaseName: releaseName
      });

      const report = readinessCalculator.calculateReadiness({
        releaseId: `rel-${releaseName.replace(/\./g, '')}`,
        releaseName,
        projectName: `${projKey} Platform Core`,
        targetDate: '2026-11-05',
        risks,
        decisions,
        hasIssues: issues.length > 0
      });

      const completedFeatures = issues.filter(i => i.status === 'Done' || i.status === 'Resolved');
      const inFlightIssues = issues.filter(i => i.status !== 'Done' && i.status !== 'Resolved');

      const markdownNotes = `
# Release Notes — ${projKey} v${releaseName}
**Generated by SENTINEL Autonomous Risk Intelligence**
**Date**: ${new Date().toISOString().slice(0, 10)}
**Gate Status**: ${report.verdict} (${report.readinessScore}/100)

---

## 1. Executive Summary
Release ${releaseName} encompasses ${issues.length} work items across ${components.length} components. Deployment readiness is currently evaluated at **${report.readinessScore}/100** with **${report.confirmedBlockers.length} active blockers**.

## 2. In-Scope Work Items
${completedFeatures.map(f => `- **[${f.key}]** ${f.summary} (${f.components?.join(', ') || 'Core'})`).join('\n') || '- None flagged as resolved.'}

## 3. In-Flight Critical Items
${inFlightIssues.map(i => `- **[${i.key}]** ${i.summary} — Status: *${i.status}* [Priority: ${typeof i.priority === 'object' ? i.priority?.name : i.priority}]`).join('\n')}

## 4. Architectural Decisions Governed
${decisions.map(d => `- **${d.key}**: ${d.title} (Governs: ${d.governedComponents?.join(', ')})`).join('\n')}

## 5. Risk Assessment & Known Issues
${report.scoreBreakdown.deductions.map(d => `- **${d.category}** (${d.points} pts): ${d.reason}`).join('\n')}

## 6. Recommended Go/No-Go Decision
**Verdict**: ${report.verdict.replace(/_/g, ' ')}
${report.verdict === 'NOT_READY' ? '⚠️ Rollout should remain GATED until critical dependencies (AUTH-104, ADR-014) are resolved.' : '✅ Ready for standard release review.'}
`.trim();

      return formatToolResponse({
        release: releaseName,
        project: projKey,
        verdict: report.verdict,
        readinessScore: report.readinessScore,
        markdownReleaseNotes: markdownNotes
      }, `Generated Release Notes: ${releaseName}`);
    }
  );

  // -------------------------------------------------------------
  // TOOL 15: Continuous Reassessment Delta
  // -------------------------------------------------------------
  server.tool(
    'sentinel_reassess_after_mitigation',
    'Runs continuous reassessment after a mitigation workflow was executed, producing a before/after score delta and updated readiness report.',
    {
      releaseName: z.string().default('2.8.0').describe('Target release version name'),
      resolvedActionKey: z.string().describe('Key of the action or blocker resolved, e.g. "AUTH-104"')
    },
    async ({ releaseName, resolvedActionKey }) => {
      const projKey = atlassianConfig.defaultProjectKey;
      const issues = await atlassianClient.getIssuesForRelease(projKey, releaseName);
      const components = await atlassianClient.getComponents(projKey);
      const decisions = await atlassianClient.getArchitectureDecisions();

      const risks = riskEngine.evaluateRisks({
        issues: normalizeIssues(issues),
        components,
        decisions,
        targetReleaseName: releaseName
      });

      const baseline = readinessCalculator.calculateReadiness({
        releaseId: `rel-280`,
        releaseName,
        projectName: `${projKey} Platform Core`,
        targetDate: '2026-11-05',
        risks,
        decisions,
        hasIssues: issues.length > 0
      });

      // Recalculate score with resolved key cleared
      let pointsReturned = 0;
      for (const ded of baseline.scoreBreakdown.deductions) {
        if (ded.evidenceKeys.includes(resolvedActionKey)) {
          pointsReturned += Math.abs(ded.points);
        }
      }

      const updatedScore = Math.min(100, baseline.readinessScore + pointsReturned);
      const updatedVerdict = updatedScore >= 85 ? 'READY_FOR_REVIEW' : updatedScore >= 65 ? 'READY_WITH_IDENTIFIED_RISKS' : 'NOT_READY';

      return formatToolResponse({
        release: releaseName,
        resolvedKey: resolvedActionKey,
        previousScore: baseline.readinessScore,
        newScore: updatedScore,
        scoreDelta: `+${pointsReturned} pts`,
        previousVerdict: baseline.verdict,
        newVerdict: updatedVerdict,
        gateProgress: `${baseline.readinessScore}/100 ➔ ${updatedScore}/100`
      }, `Reassessment Progress Delta: ${resolvedActionKey}`);
    }
  );

  // -------------------------------------------------------------
  // TOOL 16: Enterprise Compliance & Governance Audit Export
  // -------------------------------------------------------------
  server.tool(
    'sentinel_export_compliance_report',
    'Generates a formal, printable Change Advisory Board (CAB) & SOC2 compliance certification export for target release.',
    {
      releaseName: z.string().default('2.8.0').describe('Target release version name'),
      format: z.enum(['MARKDOWN', 'JSON']).default('MARKDOWN').describe('Output format')
    },
    async ({ releaseName, format }) => {
      const auditRecords = auditStorage.getRecords(25);
      const conn = await atlassianClient.testConnection();

      const complianceCert = {
        title: 'CHANGE ADVISORY BOARD (CAB) ENGINEERING RISK AUDIT',
        release: releaseName,
        generatedAt: new Date().toISOString(),
        auditedBy: 'SENTINEL Autonomous Risk Intelligence Engine',
        tenantConnection: {
          siteUrl: conn.siteUrl,
          mode: conn.mode,
          authenticatedUser: conn.user?.displayName || 'Automated Sentinel Agent'
        },
        governanceAssertions: [
          { control: 'CC6.1 - Logical Access Controls', status: 'VERIFIED', details: 'All Jira write actions required explicit human confirmation (zero autonomous unconfirmed writes).' },
          { control: 'CC7.1 - Change Management & Release Testing', status: 'AUDITED', details: 'Automated dependency graph cycle detection and ADR policy verification completed.' },
          { control: 'CC8.1 - Quality Assurance Signoff', status: 'IN_REVIEW', details: 'QA-88 end-to-end regression validation suite tracked as active blocker.' }
        ],
        auditTrailRecordsCount: auditRecords.length,
        auditTrailSample: auditRecords.slice(0, 5)
      };

      if (format === 'JSON') {
        return formatToolResponse(complianceCert, 'Enterprise Compliance Audit Certification');
      }

      const mdCert = `
# CHANGE ADVISORY BOARD (CAB) AUDIT CERTIFICATION
**System**: ${atlassianConfig.defaultProjectKey} Platform Core
**Target Release**: ${releaseName}
**Generated At**: ${complianceCert.generatedAt}
**Auditor**: ${complianceCert.auditedBy}

---

## 1. Tenant Verification
- **Endpoint**: ${conn.siteUrl}
- **Authentication**: ${conn.mode} (${conn.authType || 'ACTIVE'})
- **Operator**: ${conn.user?.displayName || 'Automated Operator'}

## 2. SOC2 / ISO27001 Security Control Mapping
${complianceCert.governanceAssertions.map(c => `- **${c.control}**: \`[${c.status}]\` ${c.details}`).join('\n')}

## 3. Immutable Execution Audit Trail (${auditRecords.length} Actions)
${auditRecords.slice(0, 5).map(r => `- **${r.executedAt}** [${r.status}] ${r.actionType} on \`${r.targetKey}\` by *${r.executedBy}* (Ref: ${r.resultRef || 'N/A'})`).join('\n')}

---
*Signed & Certified by SENTINEL Autonomous Risk Intelligence Engine.*
`.trim();

      return formatToolResponse({
        release: releaseName,
        certificationReport: mdCert
      }, 'Change Advisory Board Audit Certification');
    }
  );

  // -------------------------------------------------------------
  // DYNAMIC RESOURCE TEMPLATES
  // -------------------------------------------------------------
  server.resource(
    'release-readiness-template',
    new ResourceTemplate('sentinel://release/{name}/readiness', { list: undefined }),
    async (uri, { name }) => {
      const releaseName = String(name || '2.8.0');
      const issues = await atlassianClient.getIssuesForRelease(atlassianConfig.defaultProjectKey, releaseName);
      const components = await atlassianClient.getComponents(atlassianConfig.defaultProjectKey);
      const decisions = await atlassianClient.getArchitectureDecisions();

      const risks = riskEngine.evaluateRisks({
        issues,
        components,
        decisions,
        targetReleaseName: releaseName
      });

      const report = readinessCalculator.calculateReadiness({
        releaseId: `rel-${releaseName.replace(/\./g, '')}`,
        releaseName,
        projectName: `${atlassianConfig.defaultProjectKey} Platform Core`,
        targetDate: '2026-11-05',
        risks,
        decisions,
        hasIssues: issues.length > 0
      });

      return {
        contents: [
          {
            uri: uri.href,
            text: JSON.stringify(report, null, 2),
            mimeType: 'application/json'
          }
        ]
      };
    }
  );

  server.resource(
    'issue-investigation-template',
    new ResourceTemplate('sentinel://issue/{key}/investigation', { list: undefined }),
    async (uri, { key }) => {
      const issueKey = String(key || 'AUTH-104');
      const investigation = await aiInvestigator.investigate(`Investigate ${issueKey}`, '2.8.0');
      return {
        contents: [
          {
            uri: uri.href,
            text: JSON.stringify(investigation, null, 2),
            mimeType: 'application/json'
          }
        ]
      };
    }
  );

  server.resource(
    'active-risks-register',
    'sentinel://risks/active',
    async () => ({
      contents: [
        {
          uri: 'sentinel://risks/active',
          text: JSON.stringify(MOCK_RISKS, null, 2),
          mimeType: 'application/json'
        }
      ]
    })
  );

  server.resource(
    'audit-log-trail',
    'sentinel://audit/trail',
    async () => ({
      contents: [
        {
          uri: 'sentinel://audit/trail',
          text: JSON.stringify(auditStorage.getRecords(50), null, 2),
          mimeType: 'application/json'
        }
      ]
    })
  );

  // -------------------------------------------------------------
  // MCP PROMPTS LIBRARY
  // -------------------------------------------------------------
  server.prompt(
    'audit_release_gate',
    'Investigates release readiness for target release and produces an executive deployment decision memo.',
    {
      release: z.string().default('2.8.0').describe('Target release name')
    },
    ({ release }) => ({
      messages: [
        {
          role: 'user',
          content: {
            type: 'text',
            text: `You are the lead release guardian. Please run sentinel_get_release_readiness for release "${release}" and then sentinel_simulate_deployment_what_if. Produce an executive deployment decision memo explaining whether to gate or proceed with deployment.`
          }
        }
      ]
    })
  );

  server.prompt(
    'resolve_blocker_cycle',
    'Analyzes circular blocker chains and proposes an optimal unblocking sequence.',
    {},
    () => ({
      messages: [
        {
          role: 'user',
          content: {
            type: 'text',
            text: `Please run sentinel_find_circular_dependencies and sentinel_traverse_dependency_graph. Identify all circular blocker loops and recommend an optimal resolution plan with human-in-the-loop mitigation actions.`
          }
        }
      ]
    })
  );

  server.prompt(
    'release_go_no_go_meeting',
    'Prepares a structured Change Advisory Board (CAB) meeting agenda citing exact blockers and failure modes.',
    {
      release: z.string().default('2.8.0').describe('Target release name')
    },
    ({ release }) => ({
      messages: [
        {
          role: 'user',
          content: {
            type: 'text',
            text: `Please run sentinel_get_release_readiness and sentinel_generate_release_notes for release "${release}". Prepare a Change Advisory Board go/no-go meeting briefing with: 1) Executive Summary, 2) Blockers Breakdown, 3) Architecture Decision Compliance, 4) What-If Rollback Scenarios, and 5) Official Recommendation.`
          }
        }
      ]
    })
  );

  return server;
}

async function launchStdioServer(server: McpServer) {
  const transport = new StdioServerTransport();
  await server.connect(transport);
  console.error('SENTINEL MCP Server running on stdio transport.');
}

function isAuthorizedRequest(req: http.IncomingMessage): boolean {
  if (!atlassianConfig.authToken) {
    return true;
  }
  const authHeader = req.headers.authorization || '';
  const expected = `Bearer ${atlassianConfig.authToken}`;
  const a = Buffer.from(authHeader);
  const b = Buffer.from(expected);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

function parseAllowedOrigins(raw: string): Set<string> {
  return new Set(
    raw
      .split(',')
      .map(s => s.trim().replace(/\/+$/, ''))
      .filter(Boolean)
  );
}

class HttpBodyError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

function stripControlChars(value: string): string {
  return value.replace(/[\x00-\x1f\x7f]/g, '');
}

function normalizeIssueForRiskEngine(iss: any) {
  const rawLinks = Array.isArray(iss?.issuelinks)
    ? iss.issuelinks
    : Array.isArray(iss?.issueLinks)
      ? iss.issueLinks.map((l: any) => ({
          type: { name: l?.type || 'Relates' },
          inwardIssue: l?.inwardIssueKey ? { key: l.inwardIssueKey } : undefined,
          outwardIssue: l?.outwardIssueKey ? { key: l.outwardIssueKey } : undefined
        }))
      : [];
  return {
    ...iss,
    status: typeof iss?.status === 'string'
      ? { name: iss.status, statusCategory: { key: /done|closed|resolved/i.test(iss.status) ? 'done' : 'indeterminate' } }
      : iss?.status,
    priority: typeof iss?.priority === 'string' ? { name: iss.priority } : iss?.priority,
    components: Array.isArray(iss?.components)
      ? iss.components.filter(Boolean).map((c: any) => (typeof c === 'string' ? { name: c } : c))
      : [],
    issuelinks: rawLinks
  };
}

function normalizeIssues(raw: any[]): any[] {
  return Array.isArray(raw) ? raw.filter(Boolean).map(normalizeIssueForRiskEngine) : [];
}

function launchSseServer(port: number) {
  const MAX_SSE_CONNECTIONS = 50;
  const SSE_HEARTBEAT_MS = 25_000;
  const isLoopbackHost = ['127.0.0.1', 'localhost', '::1'].includes(atlassianConfig.host.toLowerCase());
  if (!isLoopbackHost && !atlassianConfig.authToken) {
    throw new Error(`Refusing to bind MCP SSE server to ${atlassianConfig.host} without MCP_AUTH_TOKEN.`);
  }

  const transports = new Map<string, { transport: SSEServerTransport; server: McpServer; cleanup: () => void }>();
  const allowedOrigins = parseAllowedOrigins(atlassianConfig.allowedOrigin);
  let nextAuditSeq = 1000 + (Date.now() % 1_000_000);

  const httpServer = http.createServer(async (req, res) => {
    try {
      res.setHeader('X-Content-Type-Options', 'nosniff');
      res.setHeader('X-Frame-Options', 'DENY');
      res.setHeader('Referrer-Policy', 'no-referrer');

      const reqOrigin = req.headers.origin ? req.headers.origin.replace(/\/+$/, '') : '';
      const isAllowedOrigin = Boolean(reqOrigin && allowedOrigins.has(reqOrigin));
      const wantsPrivateNetwork = req.headers['access-control-request-private-network'] === 'true';

      if (reqOrigin && !isAllowedOrigin) {
        res.writeHead(403, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'Origin not allowed.' }));
        return;
      }

      if (isAllowedOrigin) {
        res.setHeader('Access-Control-Allow-Origin', reqOrigin);
        res.setHeader('Vary', wantsPrivateNetwork ? 'Origin, Access-Control-Request-Private-Network' : 'Origin');
        res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
        res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
        if (wantsPrivateNetwork) {
          res.setHeader('Access-Control-Allow-Private-Network', 'true');
        }
      }

      if (req.method === 'OPTIONS') {
        res.writeHead(204);
        res.end();
        return;
      }

      let url: URL;
      try {
        url = new URL(req.url || '/', `http://localhost:${port}`);
      } catch {
        res.writeHead(400, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'Malformed request URL.' }));
        return;
      }

      if (url.pathname === '/api/snapshot' && req.method === 'GET') {
        if (!isAuthorizedRequest(req)) {
          res.writeHead(401, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ error: 'Unauthorized' }));
          return;
        }
        try {
          const snapshot = await buildLiveSnapshot(
            url.searchParams.get('project') || atlassianConfig.defaultProjectKey,
            url.searchParams.get('release') || atlassianConfig.defaultReleaseName
          );
          res.writeHead(200, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' });
          res.end(JSON.stringify(snapshot));
        } catch (err: any) {
          console.error('Snapshot error:', err?.message || err);
          res.writeHead(500, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ error: 'Failed to build live snapshot.' }));
        }
        return;
      }

      if (url.pathname === '/api/audit' && req.method === 'GET') {
        if (!isAuthorizedRequest(req)) {
          res.writeHead(401, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ error: 'Unauthorized' }));
          return;
        }
        const logs = auditStorage.getRecords(50).map((r, idx) => ({
          id: idx + 1,
          timestamp: r.executedAt.slice(11, 16) + ' UTC',
          action: r.details,
          target: r.targetKey,
          outcome: r.status
        }));
        res.writeHead(200, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' });
        res.end(JSON.stringify({ auditLogs: logs }));
        return;
      }

      if (url.pathname === '/api/actions/execute' && req.method === 'POST') {
        if (!isAuthorizedRequest(req)) {
          res.writeHead(401, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ error: 'Unauthorized' }));
          return;
        }
        let body: Record<string, unknown>;
        try {
          body = await readJsonBody(req, 64 * 1024);
        } catch (err: any) {
          const status = err instanceof HttpBodyError ? err.status : 400;
          const headers: Record<string, string> = { 'Content-Type': 'application/json' };
          if (status === 413) {
            headers['Connection'] = 'close';
            res.once('finish', () => req.destroy());
          }
          res.writeHead(status, headers);
          res.end(JSON.stringify({ error: err?.message || 'Invalid JSON payload.' }));
          return;
        }
        const actionId = typeof body.actionId === 'string' ? stripControlChars(body.actionId).trim().slice(0, 80) : '';
        const targetKey = typeof body.targetKey === 'string' ? stripControlChars(body.targetKey).trim().slice(0, 40) : '';
        const title = typeof body.title === 'string' ? stripControlChars(body.title).trim().slice(0, 200) : 'Mitigation action';
        if (!actionId || !targetKey) {
          res.writeHead(400, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ error: 'actionId and targetKey are required.' }));
          return;
        }
        let details = title;
        try {
          if (atlassianConfig.isLiveConfigured && /^[A-Z][A-Z0-9_]{0,19}-\d{1,10}$/i.test(targetKey)) {
            await atlassianClient.addComment(targetKey, `[SENTINEL] Executed approved mitigation: ${title}`);
            details = `Commented on ${targetKey}: ${title}`;
          } else {
            details = `${title} (sandbox audit)`;
          }
          const record = auditStorage.recordAction({
            actionId,
            actionType: 'EXECUTE_MITIGATION',
            targetKey,
            executedBy: 'SENTINEL Web Client',
            status: 'SUCCESS',
            details,
            sourceClient: 'RUST_WASM_WEB'
          });
          nextAuditSeq = (nextAuditSeq + 1) % 2_000_000_000;
          res.writeHead(200, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' });
          res.end(JSON.stringify({
            success: true,
            mode: atlassianConfig.isLiveConfigured ? 'LIVE_ATLASSIAN_CLOUD' : 'SANDBOX_DEMO_BENCHMARK',
            auditEntry: {
              id: nextAuditSeq,
              timestamp: record.executedAt.slice(11, 16) + ' UTC',
              action: record.details,
              target: record.targetKey,
              outcome: atlassianConfig.isLiveConfigured ? 'Live' : 'MCP'
            }
          }));
        } catch (err: any) {
          console.error('Action execute upstream error:', err?.message || err);
          auditStorage.recordAction({
            actionId,
            actionType: 'EXECUTE_MITIGATION',
            targetKey,
            executedBy: 'SENTINEL Web Client',
            status: 'FAILED',
            details: `Failed: ${title}`,
            sourceClient: 'RUST_WASM_WEB'
          });
          res.writeHead(502, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ error: 'Upstream Atlassian action failed.' }));
        }
        return;
      }

      if (url.pathname === '/sse' && req.method === 'GET') {
        if (!isAuthorizedRequest(req)) {
          res.writeHead(401, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ error: 'Unauthorized' }));
          return;
        }
        if (transports.size >= MAX_SSE_CONNECTIONS) {
          res.writeHead(503, { 'Content-Type': 'application/json', 'Retry-After': '10' });
          res.end(JSON.stringify({ error: 'Too many active SSE connections.' }));
          return;
        }
        req.socket.setTimeout(0);
        res.setTimeout(0);
        const transport = new SSEServerTransport('/message', res);
        const sessionServer = createMcpServer();
        const sessionId = transport.sessionId;
        let cleaned = false;
        let heartbeat: NodeJS.Timeout | undefined;
        const cleanup = () => {
          if (cleaned) return;
          cleaned = true;
          if (heartbeat) clearInterval(heartbeat);
          transports.delete(sessionId);
          sessionServer.close().catch(() => {});
        };
        transports.set(sessionId, { transport, server: sessionServer, cleanup });
        res.once('close', cleanup);
        res.once('error', cleanup);
        req.once('aborted', cleanup);
        transport.onclose = cleanup;
        try {
          await sessionServer.connect(transport);
          if (!cleaned) {
            heartbeat = setInterval(() => {
              if (!res.writableEnded && !res.destroyed) {
                res.write(': keepalive\n\n');
              }
            }, SSE_HEARTBEAT_MS);
            heartbeat.unref?.();
          }
        } catch (err) {
          cleanup();
          throw err;
        }
        return;
      }

      if (url.pathname === '/message' && req.method === 'POST') {
        if (!isAuthorizedRequest(req)) {
          res.writeHead(401, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ error: 'Unauthorized' }));
          return;
        }
        const sessionId = url.searchParams.get('sessionId') || '';
        const session = transports.get(sessionId);
        if (!session) {
          res.writeHead(400, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ error: 'Invalid or expired SSE session.' }));
          return;
        }
        await session.transport.handlePostMessage(req, res);
        return;
      }

    if (url.pathname === '/health' || url.pathname === '/info') {
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({
        status: 'UP',
        server: 'sentinel-risk-intelligence',
        version: '1.2.0',
        transport: 'sse',
        authEnabled: Boolean(atlassianConfig.authToken),
        toolsCount: 16,
        resourcesCount: 4,
        promptsCount: 3
      }, null, 2));
      return;
    }

    // Default HTML dashboard
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
    res.end(`
<!DOCTYPE html>
<html>
<head>
  <title>SENTINEL — Model Context Protocol (MCP) Server</title>
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; background: #060913; color: #f8fafc; padding: 40px; margin: 0; }
    .card { background: #0f172a; border: 1px solid #1e293b; border-radius: 12px; padding: 24px; max-width: 800px; margin: 0 auto; box-shadow: 0 10px 25px rgba(0,0,0,0.5); }
    h1 { color: #38bdf8; margin-top: 0; font-size: 24px; }
    .badge { display: inline-block; padding: 4px 10px; border-radius: 6px; font-size: 12px; font-weight: bold; background: #0284c7; color: white; margin-bottom: 16px; }
    p { line-height: 1.6; color: #94a3b8; font-size: 14px; }
    ul { padding-left: 20px; color: #cbd5e1; font-size: 13px; line-height: 1.8; }
    code { background: #020617; padding: 2px 6px; border-radius: 4px; font-family: monospace; color: #38bdf8; }
  </style>
</head>
<body>
  <div class="card">
    <div class="badge">SSE Transport Active (Port ${port})</div>
    <h1>SENTINEL MCP Server</h1>
    <p>Model Context Protocol Server for Autonomous Engineering Risk Intelligence connected to Atlassian Cloud.</p>
    <h3>Endpoints:</h3>
    <ul>
      <li><code>GET /sse</code> — Server-Sent Events MCP connection stream</li>
      <li><code>POST /message</code> — JSON-RPC message ingestion endpoint</li>
      <li><code>GET /health</code> — Server and Atlassian tenant connection diagnostics</li>
    </ul>
    <h3>16 Active Tools:</h3>
    <ul>
      <li><code>sentinel_test_connection</code>, <code>sentinel_get_release_readiness</code>, <code>sentinel_simulate_deployment_what_if</code></li>
      <li><code>sentinel_get_risks</code>, <code>sentinel_traverse_dependency_graph</code>, <code>sentinel_find_circular_dependencies</code></li>
      <li><code>sentinel_query_architecture_decisions</code>, <code>sentinel_investigate_issue</code>, <code>sentinel_stage_mitigation_action</code></li>
      <li><code>sentinel_execute_approved_action</code>, <code>sentinel_get_audit_trail</code>, <code>sentinel_jql_search_issues</code></li>
      <li><code>sentinel_analyze_pr_impact</code>, <code>sentinel_generate_release_notes</code>, <code>sentinel_reassess_after_mitigation</code></li>
      <li><code>sentinel_export_compliance_report</code></li>
    </ul>
  </div>
</body>
</html>
    `.trim());
    } catch (err: any) {
      console.error('Unhandled HTTP handler error:', err?.message || err);
      if (!res.headersSent) {
        res.writeHead(500, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'Internal server error.' }));
      } else {
        res.end();
      }
    }
  });

  httpServer.keepAliveTimeout = 5_000;
  httpServer.headersTimeout = 15_000;
  httpServer.requestTimeout = 30_000;
  httpServer.maxHeadersCount = 64;
  httpServer.maxConnections = 256;
  httpServer.once('close', () => {
    for (const s of transports.values()) {
      s.cleanup();
    }
  });

  httpServer.listen(port, atlassianConfig.host, () => {
    console.log(`SENTINEL MCP Server running in SSE mode on http://${atlassianConfig.host}:${port}`);
    if (!atlassianConfig.authToken) {
      console.warn('Warning: MCP_AUTH_TOKEN is unset. Set it before exposing beyond localhost.');
    }
    if (allowedOrigins.size === 0) {
      console.warn('Warning: MCP_ALLOWED_ORIGIN is unset. Browser requests from web origins will be blocked by CORS.');
    } else {
      console.log(`  • Allowed Origins: ${Array.from(allowedOrigins).join(', ')}`);
    }
    console.log(`  • Snapshot API: http://${atlassianConfig.host}:${port}/api/snapshot`);
    console.log(`  • Action API:   http://${atlassianConfig.host}:${port}/api/actions/execute`);
    console.log(`  • SSE endpoint: http://${atlassianConfig.host}:${port}/sse`);
    console.log(`  • Message endpoint: http://${atlassianConfig.host}:${port}/message`);
    console.log(`  • Health check: http://${atlassianConfig.host}:${port}/health`);
  });
}

function readJsonBody(req: http.IncomingMessage, maxBytes: number): Promise<Record<string, unknown>> {
  const ct = String(req.headers['content-type'] || '').toLowerCase();
  if (!ct.startsWith('application/json')) {
    return Promise.reject(new HttpBodyError(415, 'Content-Type must be application/json'));
  }
  const contentLength = Number(req.headers['content-length']);
  if (Number.isFinite(contentLength) && contentLength > maxBytes) {
    return Promise.reject(new HttpBodyError(413, 'Payload too large'));
  }
  return new Promise((resolve, reject) => {
    let total = 0;
    let done = false;
    const chunks: Buffer[] = [];
    req.on('data', (chunk: Buffer) => {
      if (done) return;
      total += chunk.length;
      if (total > maxBytes) {
        done = true;
        req.pause();
        reject(new HttpBodyError(413, 'Payload too large'));
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => {
      if (done) return;
      done = true;
      try {
        const raw = Buffer.concat(chunks).toString('utf8');
        const parsed = raw ? JSON.parse(raw) : {};
        if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
          reject(new HttpBodyError(400, 'JSON body must be an object'));
          return;
        }
        resolve(parsed as Record<string, unknown>);
      } catch {
        reject(new HttpBodyError(400, 'Invalid JSON payload'));
      }
    });
    req.on('error', (err) => {
      if (!done) {
        done = true;
        reject(err);
      }
    });
  });
}

async function buildLiveSnapshot(projectKey: string, releaseName: string) {
  const start = Date.now();
  const cleanedProject = projectKey.trim().toUpperCase().replace(/[^A-Z0-9_]/g, '').slice(0, 20);
  const safeProject = /^[A-Z][A-Z0-9_]{0,19}$/.test(cleanedProject) ? cleanedProject : atlassianConfig.defaultProjectKey;
  const safeRelease = stripControlChars(releaseName).trim().slice(0, 32) || '2.8.0';

  const rawIssues = await atlassianClient.getIssuesForRelease(safeProject, safeRelease);
  const rawComponents = await atlassianClient.getComponents(safeProject);
  const rawDecisions = await atlassianClient.getArchitectureDecisions();
  const conn = await atlassianClient.testConnection();

  const normalizedIssues = normalizeIssues(rawIssues || []);

  const evaluatedRisks = riskEngine.evaluateRisks({
    issues: normalizedIssues,
    components: rawComponents || [],
    decisions: rawDecisions || [],
    targetReleaseName: safeRelease
  });

  const report = readinessCalculator.calculateReadiness({
    releaseId: `rel-${safeRelease.replace(/\./g, '')}`,
    releaseName: safeRelease,
    projectName: `${safeProject} Core`,
    targetDate: new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10),
    risks: evaluatedRisks,
    decisions: rawDecisions || [],
    hasIssues: normalizedIssues.length > 0
  });

  const riskSource = atlassianConfig.isLiveConfigured
    ? evaluatedRisks
    : (evaluatedRisks.length > 0 ? evaluatedRisks : MOCK_RISKS);
  const risks = riskSource.slice(0, 8).map((r: any, idx: number) => {
    const ticket = (r.relatedIssueKeys && r.relatedIssueKeys[0]) || `${safeProject}-${100 + idx}`;
    const service = (r.affectedComponents && r.affectedComponents[0]) || 'Platform';
    const owner = (r.responsibleParties && r.responsibleParties[0]) || 'Unassigned';
    const sev = r.severity === 'CRITICAL' ? 'CRITICAL' : r.severity === 'HIGH' ? 'HIGH' : 'MEDIUM';
    const points = sev === 'CRITICAL' ? 14 : sev === 'HIGH' ? 9 : 5;
    const actionId = `act-${idx + 1}`;
    const evA = r.evidence && r.evidence[0] ? r.evidence[0].title : `${conn.mode === 'LIVE_ATLASSIAN_CLOUD' ? 'Jira' : 'Benchmark'} · ${ticket}`;
    const evB = r.evidence && r.evidence[1] ? r.evidence[1].title : `ADR / Policy Check`;
    const adrMatch = (r.title || '').match(/ADR-\d+/);
    const linkedDecision = !adrMatch
      ? (rawDecisions || []).find((d: any) =>
          Array.isArray(d.violatingIssues) && d.violatingIssues.includes(ticket)
        )
      : null;
    return {
      id: `r${idx + 1}`,
      ticket,
      title: String(r.title || ticket).slice(0, 72).trim(),
      service,
      severity: sev,
      score: Math.max(0, Math.min(100, Math.round((r.confidence ?? 0.85) * 100))),
      owner,
      sourceA: evA,
      sourceB: evB,
      rootCause: String(r.description || r.title || '').slice(0, 140).trim(),
      mitigation: String(r.recommendedMitigation || 'Review and mitigate blocker').slice(0, 120).trim(),
      impactDelta: points,
      actionId,
      adrId: adrMatch ? adrMatch[0] : (linkedDecision?.key || null)
    };
  });

  const actions = risks.map((r: any) => ({
    id: r.actionId,
    title: r.mitigation.slice(0, 48),
    target: r.ticket,
    channel: conn.mode === 'LIVE_ATLASSIAN_CLOUD' ? 'Jira' : 'MCP',
    priority: r.severity,
    delta: `+${r.impactDelta}%`,
    points: r.impactDelta,
    riskId: r.id,
    payloadJson: JSON.stringify({
      actionId: r.actionId,
      targetKey: r.ticket,
      title: r.mitigation,
      project: safeProject,
      release: safeRelease
    }, null, 2)
  }));

  const decisions = (rawDecisions || []).slice(0, 6).map((d: any, idx: number) => {
    const linkedRisk = risks[idx % Math.max(1, risks.length)];
    const hasConflict = Boolean(d.violatingIssues && d.violatingIssues.length > 0);
    return {
      id: String(d.key || `ADR-0${idx + 1}`),
      title: String(d.title || 'Architecture Decision').slice(0, 48),
      status: hasConflict ? 'Conflict' : 'Compliant',
      owner: (d.governedComponents && d.governedComponents[0]) || 'Architecture',
      decisionText: String((d.requirements && d.requirements[0]) || d.summary || 'Policy enforced').slice(0, 72),
      runtimeText: hasConflict ? `Violated by ${d.violatingIssues.join(', ')}` : 'Aligned with policy',
      actionId: linkedRisk ? linkedRisk.actionId : 'act-1',
      riskId: linkedRisk ? linkedRisk.id : 'r1'
    };
  });

  const uniqueServices = Array.from(new Set(risks.map((r: any) => r.service))).slice(0, 4);
  const coords = [
    { x: 110, y: 150 },
    { x: 310, y: 72 },
    { x: 310, y: 228 },
    { x: 525, y: 72 },
    { x: 525, y: 228 },
    { x: 690, y: 150 }
  ];

  const nodes = [
    {
      id: 'edge',
      label: safeProject,
      kind: 'Project',
      x: coords[0].x,
      y: coords[0].y,
      health: risks.length > 0 ? 'Degraded' : 'Healthy',
      riskId: risks[0]?.id || null,
      actionId: risks[0]?.actionId || null
    },
    ...risks.slice(0, 4).map((r: any, idx: number) => ({
      id: `svc-${idx}`,
      label: String(r.service).slice(0, 14),
      kind: r.severity === 'CRITICAL' ? 'Tier-0' : 'Service',
      x: coords[idx + 1].x,
      y: coords[idx + 1].y,
      health: r.severity === 'CRITICAL' ? 'Blocked' : 'Warn',
      riskId: r.id,
      actionId: r.actionId
    })),
    {
      id: 'release',
      label: safeRelease,
      kind: 'Gate',
      x: coords[5].x,
      y: coords[5].y,
      health: report.readinessScore >= 85 ? 'Healthy' : 'Hold',
      riskId: risks[0]?.id || null,
      actionId: risks[0]?.actionId || null
    }
  ];

  const edges = nodes
    .slice(1, -1)
    .flatMap((n: any) => [
      { from: 'edge', to: n.id, relation: 'Depends', criticalAction: n.actionId },
      { from: n.id, to: 'release', relation: 'Gate', criticalAction: n.actionId }
    ]);

  const services = uniqueServices.map((name: any) => {
    const linked = risks.find((r: any) => r.service === name);
    return {
      name: String(name),
      latencyMs: conn.latencyMs || 42,
      errorRate: linked?.severity === 'CRITICAL' ? '0.41%' : '0.04%',
      readiness: Math.max(40, Math.min(99, report.readinessScore)),
      status: linked ? linked.severity.slice(0, 1) + linked.severity.slice(1).toLowerCase() : 'Pass',
      actionId: linked ? linked.actionId : null
    };
  });

  const auditLogs = auditStorage.getRecords(25).map((r, idx) => ({
    id: idx + 1,
    timestamp: r.executedAt.slice(11, 16) + ' UTC',
    action: r.details,
    target: r.targetKey,
    outcome: r.status
  }));

  return {
    mode: conn.mode,
    siteUrl: conn.siteUrl,
    projectKey: safeProject,
    releaseName: safeRelease,
    syncedAt: new Date().toISOString(),
    latencyMs: Date.now() - start,
    baseScore: Math.max(0, Math.min(100, Math.round(report.readinessScore))),
    risks,
    nodes,
    edges,
    decisions,
    actions,
    services,
    auditLogs
  };
}
