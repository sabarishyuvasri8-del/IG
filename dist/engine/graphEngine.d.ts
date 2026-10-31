import { GraphNode, GraphEdge, DependencyGraphData } from '../types/index.js';
export declare class GraphEngine {
    /**
     * Detects cycles in the directed graph using Depth-First Search (DFS)
     */
    findCycles(nodes: GraphNode[], edges: GraphEdge[]): string[][];
    /**
     * Identifies the critical path (longest chain of blocking dependencies)
     */
    findCriticalPath(nodes: GraphNode[], edges: GraphEdge[], targetReleaseId?: string): string[];
    /**
     * Enriches graph data with cycle indicators and critical edge flags
     */
    processGraph(nodes: GraphNode[], edges: GraphEdge[], targetReleaseId?: string): DependencyGraphData;
}
export declare const graphEngine: GraphEngine;
