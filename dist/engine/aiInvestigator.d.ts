import { AIInvestigationResponse } from '../types/index.js';
export declare class AIInvestigator {
    /**
     * Generates a context-grounded, structured response to engineering risk inquiries.
     * Defends against prompt injection by separating untrusted Jira context from system instructions.
     */
    investigate(query: string, releaseContext?: string): Promise<AIInvestigationResponse>;
}
export declare const aiInvestigator: AIInvestigator;
