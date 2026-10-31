import { describe, it, expect } from 'vitest';
import { atlassianClient } from '../src/atlassianClient.js';
import { auditStorage } from '../src/auditStorage.js';
import { graphEngine } from '../../dist/engine/graphEngine.js';
import { riskEngine } from '../../dist/engine/riskEngine.js';
import { readinessCalculator } from '../../dist/engine/readinessCalculator.js';
import { MOCK_GRAPH_NODES, MOCK_GRAPH_EDGES, MOCK_RISKS, MOCK_ADRS } from '../../dist/mock/atlassianData.js';

describe('SENTINEL MCP Server Integration Suite', () => {
  it('should verify Atlassian Cloud connection in sandbox benchmark mode', async () => {
    const status = await atlassianClient.testConnection();
    expect(status).toBeDefined();
    expect(status.connected).toBe(true);
    expect(status.user).toBeDefined();
    expect(status.accessibleProjects?.length).toBeGreaterThan(0);
  });

  it('should retrieve issues for release and identify active blockers', async () => {
    const issues = await atlassianClient.getIssuesForRelease('ATLAS', '2.8.0');
    expect(issues.length).toBeGreaterThan(0);
    const authIssue = issues.find(i => i.key === 'AUTH-104');
    expect(authIssue).toBeDefined();
    const priorityName = typeof authIssue?.priority === 'object' ? authIssue?.priority?.name : authIssue?.priority;
    expect(priorityName).toBe('Blocker');
  });

  it('should evaluate deterministic risks across issues and components', async () => {
    const issues = await atlassianClient.getIssuesForRelease('ATLAS', '2.8.0');
    const components = await atlassianClient.getComponents('ATLAS');
    const decisions = await atlassianClient.getArchitectureDecisions();

    const risks = riskEngine.evaluateRisks({
      issues,
      components,
      decisions,
      targetReleaseName: '2.8.0'
    });

    expect(risks.length).toBeGreaterThan(0);
    const blockerRisk = risks.find(r => r.classification === 'CONFIRMED_BLOCKER');
    expect(blockerRisk).toBeDefined();
  });

  it('should compute explainable readiness score and allow what-if point recovery', async () => {
    const baseline = readinessCalculator.calculateReadiness({
      releaseId: 'rel-280',
      releaseName: '2.8.0',
      projectName: 'Atlas Platform Core',
      targetDate: '2026-11-05',
      risks: MOCK_RISKS,
      decisions: MOCK_ADRS,
      hasIssues: true
    });

    expect(baseline.readinessScore).toBe(23);
    expect(baseline.verdict).toBe('NOT_READY');

    // Test What-If recovery of AUTH-104 (+40 pts) and QA-88 (+12 pts)
    const mitigatedKeys = ['AUTH-104', 'QA-88'];
    let pointsReturned = 0;
    for (const ded of baseline.scoreBreakdown.deductions) {
      if (ded.evidenceKeys.some(k => mitigatedKeys.includes(k))) {
        pointsReturned += Math.abs(ded.points);
      }
    }
    const simulatedScore = baseline.readinessScore + pointsReturned;
    expect(simulatedScore).toBe(75); // 23 + 40 + 12 = 75
    expect(simulatedScore).toBeGreaterThan(65);
  });

  it('should traverse dependency graph and calculate critical blocking path', () => {
    const processed = graphEngine.processGraph(MOCK_GRAPH_NODES, MOCK_GRAPH_EDGES, 'rel-280');
    expect(processed.nodes.length).toBe(11);
    expect(processed.criticalPath).toEqual(['AUTH-104', 'PAY-209', 'CORE-312']);

    // Verify circular dependency detection on cyclic edge
    const cyclicEdges = [
      ...MOCK_GRAPH_EDGES,
      { id: 'edge-cycle', source: 'PAY-209', target: 'AUTH-104', type: 'BLOCKS', sourceType: 'JIRA_REST' as const }
    ];
    const cycles = graphEngine.findCycles(MOCK_GRAPH_NODES, cyclicEdges);
    expect(cycles.length).toBeGreaterThan(0);
    expect(cycles[0]).toContain('AUTH-104');
    expect(cycles[0]).toContain('PAY-209');
  });

  it('should record and persist action execution in audit storage', () => {
    const entry = auditStorage.recordAction({
      actionId: 'test-act-001',
      actionType: 'CREATE_JIRA_ISSUE',
      targetKey: 'AUTH-104',
      executedBy: 'Test Runner',
      status: 'SUCCESS',
      details: 'Automated test mitigation execution',
      resultRef: 'ATLAS-9999',
      sourceClient: 'VITEST_MCP'
    });

    expect(entry.id).toBeDefined();
    expect(entry.executedAt).toBeDefined();

    const records = auditStorage.getRecords(10);
    const found = records.find(r => r.id === entry.id);
    expect(found).toBeDefined();
    expect(found?.resultRef).toBe('ATLAS-9999');
  });
});
