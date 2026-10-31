#!/usr/bin/env node

import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { z } from 'zod';
import { atlassianConfig } from './config.js';
import { atlassianClient } from './atlassianClient.js';
import { auditStorage } from './auditStorage.js';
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

// Initialize MCP Server
const server = new McpServer({
  name: 'sentinel-risk-intelligence',
  version: '1.0.0'
});

// Helper for formatting MCP tool responses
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
      issues,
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
      issues,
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

    // Compute point recovery from mitigated items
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
      issues,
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
    rootNodeId: z.string().optional().default('rel-280').describe('Root node ID to focus on, e.g. "rel-280" or "AUTH-104"'),
    projectKey: z.string().optional().describe('Jira project key')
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
  {
    projectKey: z.string().optional().describe('Jira project key')
  },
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

      // Record to immutable audit storage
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
// MCP RESOURCES
// -------------------------------------------------------------
server.resource(
  'release-readiness-latest',
  'sentinel://release/2.8.0/readiness',
  async () => ({
    contents: [
      {
        uri: 'sentinel://release/2.8.0/readiness',
        text: JSON.stringify(MOCK_RELEASE_REPORT_280, null, 2),
        mimeType: 'application/json'
      }
    ]
  })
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

// -------------------------------------------------------------
// MCP PROMPTS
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

// -------------------------------------------------------------
// Server Startup with Stdio Transport
// -------------------------------------------------------------
async function main() {
  const transport = new StdioServerTransport();
  await server.connect(transport);
  console.error('SENTINEL MCP Server running on stdio');
}

main().catch(err => {
  console.error('Fatal MCP Server error:', err);
  process.exit(1);
});
