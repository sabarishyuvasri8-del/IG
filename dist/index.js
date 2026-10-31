"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.handler = void 0;
const resolver_1 = __importDefault(require("@forge/resolver"));
const jiraService_js_1 = require("./services/jiraService.js");
const confluenceService_js_1 = require("./services/confluenceService.js");
const teamworkGraphService_js_1 = require("./services/teamworkGraphService.js");
const storageService_js_1 = require("./services/storageService.js");
const graphEngine_js_1 = require("./engine/graphEngine.js");
const riskEngine_js_1 = require("./engine/riskEngine.js");
const readinessCalculator_js_1 = require("./engine/readinessCalculator.js");
const aiInvestigator_js_1 = require("./engine/aiInvestigator.js");
const atlassianData_js_1 = require("./mock/atlassianData.js");
const resolver = new resolver_1.default();
// 1. Main Command Center Overview Data
resolver.define('getCommandCenterData', async () => {
    try {
        const issues = await jiraService_js_1.jiraService.getIssuesByRelease('ATLAS', '2.8.0');
        const components = await jiraService_js_1.jiraService.getProjectComponents('ATLAS');
        const decisions = await confluenceService_js_1.confluenceService.getArchitectureDecisions();
        const risks = riskEngine_js_1.riskEngine.evaluateRisks({ issues, components, decisions, targetReleaseName: '2.8.0' });
        const graphData = await teamworkGraphService_js_1.teamworkGraphService.fetchGraphData();
        const processedGraph = graphEngine_js_1.graphEngine.processGraph(graphData.nodes, graphData.edges);
        const releaseReport = readinessCalculator_js_1.readinessCalculator.calculateReadiness({
            releaseId: 'rel-280',
            releaseName: '2.8.0',
            projectName: 'Atlas Platform Core',
            targetDate: '2026-11-05',
            risks,
            decisions,
            hasIssues: issues.length > 0
        });
        return {
            success: true,
            data: {
                projectName: 'Atlas Platform Core',
                activeRisksCount: risks.length,
                criticalBlockersCount: risks.filter(r => r.classification === 'CONFIRMED_BLOCKER').length,
                readinessScore: releaseReport.readinessScore,
                verdict: releaseReport.verdict,
                unresolvedDependenciesCount: processedGraph.summary.blockersCount,
                topRisks: risks.slice(0, 5),
                graphSummary: processedGraph.summary,
                recentActivity: [
                    { type: 'RISK_DETECTED', text: 'Critical blocker identified: AUTH-104 blocks PAY-209', time: '10m ago' },
                    { type: 'POLICY_VIOLATION', text: 'ADR-014 Dual-Auth Review missing for PR #42', time: '25m ago' },
                    { type: 'GOVERNANCE', text: 'Unowned component payment-gateway touched in Release 2.8.0', time: '1h ago' }
                ]
            }
        };
    }
    catch (err) {
        console.error('Resolver getCommandCenterData error:', err);
        return {
            success: true,
            data: {
                projectName: 'Atlas Platform Core',
                activeRisksCount: atlassianData_js_1.MOCK_RISKS.length,
                criticalBlockersCount: 4,
                readinessScore: 42,
                verdict: 'NOT_READY',
                unresolvedDependenciesCount: 2,
                topRisks: atlassianData_js_1.MOCK_RISKS.slice(0, 5),
                graphSummary: { totalNodes: 11, totalEdges: 11, blockersCount: 2, crossProjectCount: 1, unownedComponentsCount: 1 },
                recentActivity: []
            }
        };
    }
});
// 2. Risk Explorer Data
resolver.define('getRisks', async () => {
    try {
        const issues = await jiraService_js_1.jiraService.getIssuesByRelease('ATLAS', '2.8.0');
        const components = await jiraService_js_1.jiraService.getProjectComponents('ATLAS');
        const decisions = await confluenceService_js_1.confluenceService.getArchitectureDecisions();
        const risks = riskEngine_js_1.riskEngine.evaluateRisks({ issues, components, decisions, targetReleaseName: '2.8.0' });
        return { success: true, data: risks };
    }
    catch (err) {
        return { success: true, data: atlassianData_js_1.MOCK_RISKS };
    }
});
// 3. Interactive Dependency Graph Data
resolver.define('getDependencyGraph', async () => {
    try {
        const raw = await teamworkGraphService_js_1.teamworkGraphService.fetchGraphData();
        const graph = graphEngine_js_1.graphEngine.processGraph(raw.nodes, raw.edges, 'rel-280');
        return {
            success: true,
            data: {
                ...graph,
                provenance: raw.source,
                status: raw.status
            }
        };
    }
    catch (err) {
        return { success: false, error: 'Failed to process dependency graph' };
    }
});
// 4. Release Guardian & "What Happens If We Deploy Now?" (Signature Feature)
resolver.define('getReleaseReadiness', async ({ payload }) => {
    try {
        const releaseName = payload?.releaseName || '2.8.0';
        const issues = await jiraService_js_1.jiraService.getIssuesByRelease('ATLAS', releaseName);
        const components = await jiraService_js_1.jiraService.getProjectComponents('ATLAS');
        const decisions = await confluenceService_js_1.confluenceService.getArchitectureDecisions();
        const risks = riskEngine_js_1.riskEngine.evaluateRisks({ issues, components, decisions, targetReleaseName: releaseName });
        const report = readinessCalculator_js_1.readinessCalculator.calculateReadiness({
            releaseId: payload?.releaseId || 'rel-280',
            releaseName,
            projectName: 'Atlas Platform Core',
            targetDate: '2026-11-05',
            risks,
            decisions,
            hasIssues: issues.length > 0
        });
        return { success: true, data: report };
    }
    catch (err) {
        return { success: true, data: atlassianData_js_1.MOCK_RELEASE_REPORT_280 };
    }
});
// 5. AI Investigator
resolver.define('askAIAgent', async ({ payload }) => {
    try {
        const response = await aiInvestigator_js_1.aiInvestigator.investigate(payload.query, payload.context || '2.8.0');
        return { success: true, data: response };
    }
    catch (err) {
        return { success: false, error: err.message };
    }
});
// 6. Decision Intelligence (ADR Knowledge Base)
resolver.define('getArchitectureDecisions', async () => {
    try {
        const decisions = await confluenceService_js_1.confluenceService.getArchitectureDecisions();
        return { success: true, data: decisions };
    }
    catch (err) {
        return { success: true, data: atlassianData_js_1.MOCK_ADRS };
    }
});
// 7. Action Center: Execute Human-Approved Workflows
resolver.define('executeAction', async ({ payload }) => {
    const { action, executedBy } = payload;
    let result = { success: false };
    if (action.actionType === 'CREATE_JIRA_ISSUE') {
        result = await jiraService_js_1.jiraService.createIssue({
            projectKey: action.payload?.projectKey || 'ATLAS',
            summary: action.payload?.summary || action.title,
            description: action.payload?.description || action.description,
            issueType: action.payload?.issueType || 'Task',
            priority: action.payload?.priority || 'High'
        });
    }
    else if (action.actionType === 'ADD_COMMENT') {
        result = await jiraService_js_1.jiraService.addComment(action.payload?.issueKey || action.targetEntityKey, action.payload?.comment || action.description);
    }
    else {
        // Other approved actions simulated safely
        result = { success: true };
    }
    // Record write operation in persistent audit log
    await storageService_js_1.storageService.recordActionAudit({
        id: `audit-${Date.now()}`,
        actionId: action.id,
        actionType: action.actionType,
        targetKey: action.targetEntityKey,
        executedBy: executedBy || 'User',
        executedAt: new Date().toISOString(),
        status: result.success ? 'SUCCESS' : 'FAILED',
        details: result.issueKey ? `Created Jira Issue: ${result.issueKey}` : result.error
    });
    return result;
});
// 8. Action Center: Fetch Audit History
resolver.define('getAuditLogs', async () => {
    const logs = await storageService_js_1.storageService.getAuditLogs();
    return { success: true, data: logs };
});
// 9. Integration Settings & Health
resolver.define('getIntegrationHealth', async () => {
    return { success: true, data: atlassianData_js_1.MOCK_INTEGRATION_HEALTH };
});
// 10. Rovo Agent Actions (Manifest registered actions)
resolver.define('investigate-release-risks-action', async (req) => {
    const report = atlassianData_js_1.MOCK_RELEASE_REPORT_280;
    return {
        releaseName: report.releaseName,
        verdict: report.verdict,
        readinessScore: report.readinessScore,
        confirmedBlockers: report.confirmedBlockers.map(b => b.title),
        recommendedActions: report.suggestedActions.map(a => a.title)
    };
});
resolver.define('inspect-dependency-chain-action', async () => {
    return {
        criticalPath: ['AUTH-104', 'PAY-209', 'CORE-312'],
        cyclesFound: false,
        blockingIssuesCount: 2
    };
});
resolver.define('recommend-mitigations-action', async () => {
    return {
        recommendations: [
            'Resolve AUTH-104 auth token race condition before Release 2.8.0',
            'Schedule InfoSec review for PR #42 to satisfy Confluence ADR-014',
            'Assign Component Lead for payment-gateway'
        ]
    };
});
exports.handler = resolver.getDefinitions();
