import { ReleaseReport, RiskItem, ArchitectureDecision } from '../types/index.js';
export declare class ReadinessCalculator {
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
    }): ReleaseReport;
}
export declare const readinessCalculator: ReadinessCalculator;
