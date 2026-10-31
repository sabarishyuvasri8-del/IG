import {
  ReleaseReport,
  ReleaseVerdict,
  RiskItem,
  ReadinessScoreBreakdown,
  ArchitectureDecision,
  RecommendedAction
} from '../types/index.js';
import { MOCK_RELEASE_REPORT_280 } from '../mock/atlassianData.js';

export class ReadinessCalculator {
  /**
   * Transparent 100-point deductive readiness scoring algorithm.
   */
  calculateReadiness(params: {
    releaseId: string;
    releaseName: string;
    projectName: string;
    targetDate?: string;
    risks: RiskItem[];
    decisions: ArchitectureDecision[];
    hasIssues: boolean;
  }): ReleaseReport {
    if (!params.hasIssues) {
      return {
        ...MOCK_RELEASE_REPORT_280,
        releaseId: params.releaseId,
        releaseName: params.releaseName,
        verdict: 'INSUFFICIENT_INFORMATION',
        readinessScore: 0,
        summary: 'No linked Jira issues or version scope found for this release context.'
      };
    }

    const baseScore = 100;
    const deductions: ReadinessScoreBreakdown['deductions'] = [];

    // 1. Evaluate Confirmed Blockers
    const blockers = params.risks.filter(r => r.classification === 'CONFIRMED_BLOCKER');
    for (const blocker of blockers) {
      if (blocker.category === 'RELEASE' || blocker.category === 'DEPENDENCY') {
        deductions.push({
          category: 'Confirmed Blockers',
          reason: blocker.title,
          points: blocker.severity === 'CRITICAL' ? -25 : -15,
          evidenceKeys: blocker.relatedIssueKeys
        });
      } else if (blocker.category === 'ARCHITECTURE') {
        deductions.push({
          category: 'Architecture Violation',
          reason: blocker.title,
          points: -15,
          evidenceKeys: blocker.relatedIssueKeys
        });
      } else if (blocker.category === 'OWNERSHIP') {
        deductions.push({
          category: 'Unowned Component',
          reason: blocker.title,
          points: -10,
          evidenceKeys: blocker.affectedComponents
        });
      }
    }

    // 2. Evaluate Testing Risks
    const testingRisks = params.risks.filter(r => r.category === 'TESTING');
    for (const testRisk of testingRisks) {
      deductions.push({
        category: 'Incomplete Testing',
        reason: testRisk.title,
        points: -12,
        evidenceKeys: testRisk.relatedIssueKeys
      });
    }

    const totalDeductions = deductions.reduce((acc, d) => acc + d.points, 0);
    const finalScore = Math.max(0, Math.min(100, baseScore + totalDeductions));

    let verdict: ReleaseVerdict = 'NOT_READY';
    if (finalScore >= 85) {
      verdict = 'READY_FOR_REVIEW';
    } else if (finalScore >= 65) {
      verdict = 'READY_WITH_IDENTIFIED_RISKS';
    } else {
      verdict = 'NOT_READY';
    }

    const scoreBreakdown: ReadinessScoreBreakdown = {
      baseScore,
      deductions,
      finalScore
    };

    const suggestedActions: RecommendedAction[] = blockers.map((b, idx) => ({
      id: `act-auto-${idx}`,
      title: `Mitigate: ${b.title}`,
      actionType: b.category === 'OWNERSHIP' ? 'ASSIGN_ISSUE' : 'CREATE_JIRA_ISSUE',
      targetEntityKey: b.relatedIssueKeys[0] || b.affectedComponents[0] || 'RELEASE',
      targetEntityType: b.category === 'OWNERSHIP' ? 'COMPONENT' : 'ISSUE',
      description: b.recommendedMitigation,
      reason: b.description,
      supportingEvidence: b.evidence[0]?.snippet || 'Flagged during automated risk assessment.',
      payload: {
        issueKey: b.relatedIssueKeys[0],
        summary: `Mitigation: ${b.title}`,
        priority: 'High'
      },
      status: 'PROPOSED'
    }));

    return {
      releaseId: params.releaseId,
      releaseName: params.releaseName,
      projectName: params.projectName,
      targetDate: params.targetDate,
      verdict,
      readinessScore: finalScore,
      scoreBreakdown,
      summary: `Release ${params.releaseName} readiness is evaluated at ${finalScore}/100 (${verdict.replace(/_/g, ' ')}). ${blockers.length} confirmed blocker(s) and ${deductions.length} risk factor(s) identified.`,
      confirmedBlockers: blockers,
      potentialRisks: params.risks.filter(r => r.classification !== 'CONFIRMED_BLOCKER'),
      criticalDependencies: [],
      relevantDecisions: params.decisions,
      suggestedActions,
      limitations: [
        'Scores reflect current states of linked Jira issues, Confluence ADRs, and active dependencies.',
        'Assessment provides decision intelligence and does not guarantee runtime stability.'
      ],
      generatedAt: new Date().toISOString(),
      timeline: [
        {
          timestamp: new Date().toISOString(),
          stage: 'Jira Ingestion',
          finding: `Scanned ${params.risks.length} associated risk vectors.`,
          status: 'PASS'
        },
        {
          timestamp: new Date().toISOString(),
          stage: 'Blocker Scan',
          finding: `${blockers.length} unresolved blockers identified.`,
          status: blockers.length > 0 ? 'FAIL' : 'PASS'
        },
        {
          timestamp: new Date().toISOString(),
          stage: 'Readiness Synthesis',
          finding: `Final readiness index: ${finalScore}/100.`,
          status: finalScore >= 65 ? 'PASS' : 'FAIL'
        }
      ]
    };
  }
}

export const readinessCalculator = new ReadinessCalculator();

