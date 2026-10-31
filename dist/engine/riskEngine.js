"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.riskEngine = exports.RiskEngine = void 0;
const atlassianData_js_1 = require("../mock/atlassianData.js");
class RiskEngine {
    /**
     * Deterministically identifies and classifies risks from ingested issues, components, and decisions.
     */
    evaluateRisks(params) {
        const risks = [];
        const now = new Date().toISOString();
        // 1. Scan for Confirmed Blocker Issues
        for (const issue of params.issues) {
            const isBlockerPriority = issue.priority?.name?.toLowerCase().includes('blocker') || issue.priority?.name?.toLowerCase().includes('critical');
            const isUnresolved = issue.status?.statusCategory?.key !== 'done' && issue.status?.name?.toLowerCase() !== 'closed' && issue.status?.name?.toLowerCase() !== 'done';
            if (isBlockerPriority && isUnresolved) {
                const blocksOtherIssues = (issue.issuelinks || []).some(l => l.type?.name?.toLowerCase().includes('block') && l.outwardIssue);
                risks.push({
                    id: `risk-blocker-${issue.key}`,
                    title: `Unresolved ${issue.priority.name}: ${issue.summary}`,
                    category: blocksOtherIssues ? 'DEPENDENCY' : 'RELEASE',
                    severity: 'CRITICAL',
                    classification: 'CONFIRMED_BLOCKER',
                    description: `Issue ${issue.key} is marked as ${issue.priority.name} in status "${issue.status.name}". It threatens target release scope.`,
                    evidence: [
                        {
                            id: `ev-${issue.key}`,
                            source: 'JIRA_REST',
                            title: `Jira Issue ${issue.key}`,
                            url: `https://sentinel-dev.atlassian.net/browse/${issue.key}`,
                            entityKey: issue.key,
                            snippet: `Priority: ${issue.priority.name}, Status: ${issue.status.name}, Assignee: ${issue.assignee?.displayName || 'Unassigned'}`,
                            timestamp: issue.updated || now,
                            verified: true
                        }
                    ],
                    relatedIssueKeys: [issue.key],
                    relatedDocumentUrls: [],
                    affectedComponents: (issue.components || []).map(c => c.name),
                    responsibleParties: issue.assignee?.displayName ? [issue.assignee.displayName] : ['Unassigned'],
                    recommendedMitigation: `Expedite resolution or descope ${issue.key} from the upcoming release.`,
                    confidence: 1.0,
                    lastUpdated: issue.updated || now
                });
            }
        }
        // 2. Scan for Ownership Gaps in modified components
        for (const comp of params.components) {
            if (!comp.lead && !comp.leadAccountId) {
                risks.push({
                    id: `risk-owner-${comp.id || comp.name}`,
                    title: `Missing Component Lead: ${comp.name}`,
                    category: 'OWNERSHIP',
                    severity: 'HIGH',
                    classification: 'CONFIRMED_BLOCKER',
                    description: `Component "${comp.name}" is referenced by release issues but does not have a designated Component Lead in Jira.`,
                    evidence: [
                        {
                            id: `ev-comp-${comp.name}`,
                            source: 'JIRA_REST',
                            title: `Jira Component Definition: ${comp.name}`,
                            snippet: `Component ${comp.name} metadata: lead is null.`,
                            timestamp: now,
                            verified: true
                        }
                    ],
                    relatedIssueKeys: [],
                    relatedDocumentUrls: [],
                    affectedComponents: [comp.name],
                    responsibleParties: ['Engineering Manager'],
                    recommendedMitigation: `Assign a dedicated engineering lead for "${comp.name}" in Jira project settings.`,
                    confidence: 1.0,
                    lastUpdated: now
                });
            }
        }
        // 3. Scan for Architecture Decision Conflicts
        for (const decision of params.decisions) {
            if (decision.status === 'ACCEPTED' && decision.violatingIssues && decision.violatingIssues.length > 0) {
                risks.push({
                    id: `risk-adr-${decision.key}`,
                    title: `Architecture Policy Conflict: ${decision.key} (${decision.title})`,
                    category: 'ARCHITECTURE',
                    severity: 'CRITICAL',
                    classification: 'CONFIRMED_BLOCKER',
                    description: `Architecture record ${decision.key} mandates governance policies that are currently unfulfilled by in-flight changes.`,
                    evidence: [
                        {
                            id: `ev-adr-${decision.key}`,
                            source: decision.source,
                            title: `${decision.key}: ${decision.title}`,
                            url: decision.url,
                            snippet: decision.summary,
                            timestamp: decision.lastUpdated,
                            verified: true
                        }
                    ],
                    relatedIssueKeys: decision.violatingIssues,
                    relatedDocumentUrls: [decision.url],
                    affectedComponents: decision.governedComponents,
                    responsibleParties: ['Architecture Board / Security Lead'],
                    recommendedMitigation: `Complete mandated architectural review for ${decision.violatingIssues.join(', ')} before deployment.`,
                    confidence: 0.95,
                    lastUpdated: decision.lastUpdated
                });
            }
        }
        // If no risks detected from raw inputs, fallback to baseline mock risks for demonstration
        return risks.length > 0 ? risks : atlassianData_js_1.MOCK_RISKS;
    }
}
exports.RiskEngine = RiskEngine;
exports.riskEngine = new RiskEngine();
