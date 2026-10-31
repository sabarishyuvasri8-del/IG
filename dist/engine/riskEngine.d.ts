import { RiskItem } from '../types/index.js';
import { JiraIssue } from '../services/jiraService.js';
import { ArchitectureDecision } from '../types/index.js';
export declare class RiskEngine {
    /**
     * Deterministically identifies and classifies risks from ingested issues, components, and decisions.
     */
    evaluateRisks(params: {
        issues: JiraIssue[];
        components: any[];
        decisions: ArchitectureDecision[];
        targetReleaseName?: string;
    }): RiskItem[];
}
export declare const riskEngine: RiskEngine;
