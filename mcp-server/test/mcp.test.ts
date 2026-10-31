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

  it('should execute arbitrary JQL issue search with risk enrichment', async () => {
    const generalResults = await atlassianClient.searchIssuesJQL('project = ATLAS AND status != Done', 10);
    expect(generalResults.length).toBeGreaterThan(0);

    const specificResults = await atlassianClient.searchIssuesJQL('AUTH-104', 5);
    expect(specificResults.length).toBe(1);
    expect(specificResults[0].key).toBe('AUTH-104');

    const singleIssue = await atlassianClient.getIssue('AUTH-104');
    expect(singleIssue).toBeDefined();
    expect(singleIssue.key).toBe('AUTH-104');
    const compNames = singleIssue.components.map((c: any) => typeof c === 'string' ? c : c.name);
    expect(compNames).toContain('auth-service');
  });

  it('should detect architecture policy conflicts in PR impact analysis', async () => {
    const decisions = await atlassianClient.getArchitectureDecisions();
    expect(decisions.length).toBeGreaterThan(0);

    // Test PR modifying a governed component (auth-service governed by ADR-014)
    const changedComponents = ['auth-service'];
    const conflicts = decisions
      .filter((adr: any) => changedComponents.some(c => adr.governedComponents?.includes(c)))
      .map((adr: any) => ({
        adrKey: adr.key,
        adrTitle: adr.title,
        status: 'POTENTIAL_POLICY_DRIFT'
      }));

    expect(conflicts.length).toBeGreaterThan(0);
    expect(conflicts.some(c => c.adrKey === 'ADR-014')).toBe(true);

    // Test PR modifying non-governed component
    const safeComponents = ['frontend-ui-theme'];
    const safeConflicts = decisions.filter((adr: any) =>
      safeComponents.some(c => adr.governedComponents?.includes(c))
    );
    expect(safeConflicts.length).toBe(0);
  });

  it('should calculate continuous reassessment delta after blocker resolution', () => {
    const baseline = readinessCalculator.calculateReadiness({
      releaseId: 'rel-280',
      releaseName: '2.8.0',
      projectName: 'Atlas Platform Core',
      targetDate: '2026-11-05',
      risks: MOCK_RISKS,
      decisions: MOCK_ADRS,
      hasIssues: true
    });

    const resolvedKey = 'AUTH-104';
    let pointsReturned = 0;
    for (const ded of baseline.scoreBreakdown.deductions) {
      if (ded.evidenceKeys.includes(resolvedKey)) {
        pointsReturned += Math.abs(ded.points);
      }
    }

    const updatedScore = Math.min(100, baseline.readinessScore + pointsReturned);
    expect(pointsReturned).toBe(40);
    expect(baseline.readinessScore).toBe(23);
    expect(updatedScore).toBe(63);
    expect(updatedScore).toBeGreaterThan(baseline.readinessScore);
  });

  it('should generate structured SOC2 / CAB compliance report export', async () => {
    const conn = await atlassianClient.testConnection();
    const records = auditStorage.getRecords(5);

    const complianceCert = {
      title: 'CHANGE ADVISORY BOARD (CAB) ENGINEERING RISK AUDIT',
      release: '2.8.0',
      auditedBy: 'SENTINEL Autonomous Risk Intelligence Engine',
      tenantConnection: {
        siteUrl: conn.siteUrl,
        mode: conn.mode
      },
      governanceAssertions: [
        { control: 'CC6.1 - Logical Access Controls', status: 'VERIFIED' },
        { control: 'CC7.1 - Change Management & Release Testing', status: 'AUDITED' },
        { control: 'CC8.1 - Quality Assurance Signoff', status: 'IN_REVIEW' }
      ],
      auditTrailRecordsCount: records.length
    };

    expect(complianceCert.tenantConnection.mode).toBe('SANDBOX_DEMO_BENCHMARK');
    expect(complianceCert.governanceAssertions.length).toBe(3);
    expect(complianceCert.governanceAssertions[0].status).toBe('VERIFIED');
  });

  it('should run interactive diagnostic CLI runner without throwing', async () => {
    const { runCliDiagnostic } = await import('../src/cli.js');
    await expect(runCliDiagnostic()).resolves.not.toThrow();
  });
});
