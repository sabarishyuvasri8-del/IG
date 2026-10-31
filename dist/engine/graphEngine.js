"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.graphEngine = exports.GraphEngine = void 0;
class GraphEngine {
    /**
     * Detects cycles in the directed graph using Depth-First Search (DFS)
     */
    findCycles(nodes, edges) {
        const adjList = new Map();
        nodes.forEach(n => adjList.set(n.id, []));
        edges.forEach(e => {
            if (adjList.has(e.source)) {
                adjList.get(e.source).push(e.target);
            }
        });
        const visited = new Set();
        const recStack = new Set();
        const cycles = [];
        const path = [];
        const dfs = (nodeId) => {
            visited.add(nodeId);
            recStack.add(nodeId);
            path.push(nodeId);
            const neighbors = adjList.get(nodeId) || [];
            for (const neighbor of neighbors) {
                if (!visited.has(neighbor)) {
                    dfs(neighbor);
                }
                else if (recStack.has(neighbor)) {
                    // Cycle found!
                    const cycleStartIndex = path.indexOf(neighbor);
                    if (cycleStartIndex !== -1) {
                        cycles.push([...path.slice(cycleStartIndex), neighbor]);
                    }
                }
            }
            recStack.delete(nodeId);
            path.pop();
        };
        nodes.forEach(n => {
            if (!visited.has(n.id)) {
                dfs(n.id);
            }
        });
        return cycles;
    }
    /**
     * Identifies the critical path (longest chain of blocking dependencies)
     */
    findCriticalPath(nodes, edges, targetReleaseId) {
        const blockingEdges = edges.filter(e => e.type === 'BLOCKS' || e.isCritical);
        if (blockingEdges.length === 0)
            return [];
        // Build incoming degree map to find source nodes
        const inDegree = new Map();
        const adj = new Map();
        nodes.forEach(n => {
            inDegree.set(n.id, 0);
            adj.set(n.id, []);
        });
        blockingEdges.forEach(e => {
            if (adj.has(e.source) && inDegree.has(e.target)) {
                adj.get(e.source).push(e.target);
                inDegree.set(e.target, (inDegree.get(e.target) || 0) + 1);
            }
        });
        let longestPath = [];
        const traverse = (current, currentPath) => {
            const nextNodes = adj.get(current) || [];
            if (nextNodes.length === 0) {
                if (currentPath.length > longestPath.length) {
                    longestPath = [...currentPath];
                }
                return;
            }
            for (const next of nextNodes) {
                if (!currentPath.includes(next)) {
                    traverse(next, [...currentPath, next]);
                }
            }
        };
        // Start traversal from roots (nodes with 0 incoming degree)
        nodes.forEach(n => {
            if (inDegree.get(n.id) === 0 && (adj.get(n.id) || []).length > 0) {
                traverse(n.id, [n.id]);
            }
        });
        return longestPath;
    }
    /**
     * Enriches graph data with cycle indicators and critical edge flags
     */
    processGraph(nodes, edges, targetReleaseId) {
        const cycles = this.findCycles(nodes, edges);
        const criticalPath = this.findCriticalPath(nodes, edges, targetReleaseId);
        const cycleNodesSet = new Set(cycles.flat());
        const criticalPathNodesSet = new Set(criticalPath);
        // Annotate edges
        const enrichedEdges = edges.map(edge => {
            const isCritical = criticalPathNodesSet.has(edge.source) &&
                criticalPathNodesSet.has(edge.target) &&
                (edge.type === 'BLOCKS' || edge.type === 'TARGETS_RELEASE');
            const isCycle = cycleNodesSet.has(edge.source) &&
                cycleNodesSet.has(edge.target);
            return {
                ...edge,
                isCritical: isCritical || edge.isCritical,
                isCycle
            };
        });
        const blockersCount = enrichedEdges.filter(e => e.type === 'BLOCKS').length;
        const unownedComponentsCount = nodes.filter(n => n.type === 'COMPONENT' && n.metadata?.unowned).length;
        return {
            nodes,
            edges: enrichedEdges,
            detectedCycles: cycles,
            criticalPath,
            summary: {
                totalNodes: nodes.length,
                totalEdges: enrichedEdges.length,
                blockersCount,
                crossProjectCount: 1,
                unownedComponentsCount
            }
        };
    }
}
exports.GraphEngine = GraphEngine;
exports.graphEngine = new GraphEngine();
