import { GraphNode, GraphEdge, DataSource } from '../types/index.js';
export declare class TeamworkGraphService {
    private isLiveEnvironment;
    /**
     * Attempts to query the Atlassian Teamwork Graph GraphQL endpoint.
     * If available, returns the live graph data tagged with TEAMWORK_GRAPH_API.
     * If unauthorized or unavailable (preview/EAP restriction), falls back gracefully
     * to synthesized graph relationships and explicitly tags the data source.
     */
    fetchGraphData(): Promise<{
        nodes: GraphNode[];
        edges: GraphEdge[];
        source: DataSource;
        status: string;
    }>;
}
export declare const teamworkGraphService: TeamworkGraphService;
