import { ArchitectureDecision } from '../types/index.js';
export declare class ConfluenceService {
    private isLiveEnvironment;
    /**
     * Discovers and parses Confluence pages representing Architecture Decision Records (ADRs)
     */
    getArchitectureDecisions(spaceKey?: string): Promise<ArchitectureDecision[]>;
    private extractGovernedComponents;
    private extractRequirements;
}
export declare const confluenceService: ConfluenceService;
