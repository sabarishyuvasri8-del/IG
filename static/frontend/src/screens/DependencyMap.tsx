import React, { useState, useRef, useEffect, useMemo } from 'react';
import {
  ZoomIn,
  ZoomOut,
  Maximize2,
  Compass,
  X,
  ExternalLink,
  Network,
  Download,
  Search,
  ArrowRight,
  GitBranch,
  Flame,
  Repeat,
  Zap,
  ShieldCheck,
  AlertTriangle,
} from 'lucide-react';
import { DependencyGraphData, GraphNode, GraphEdge } from '../types';
import {
  cn,
  Card,
  PageHeader,
  Badge,
  Button,
  IconButton,
  SearchInput,
  Select,
  Chip,
  EnvKey,
  EmptyState,
  ProvenanceBadge,
  SeverityBadge,
} from '../components/ui';
import { sound } from '../utils/sound';

interface DependencyMapProps {
  graphData: DependencyGraphData | null;
  onSelectNodeAction?: (node: GraphNode) => void;
  onShowToast?: (title: string, message?: string, type?: 'success' | 'info' | 'warn' | 'error') => void;
}

type LayoutPreset = 'TIERED' | 'RADIAL' | 'FLOW';

type NodePos = Record<string, { x: number; y: number }>;

const defaultTieredPositions: NodePos = {
  'rel-280': { x: 420, y: 70 },
  'AUTH-104': { x: 250, y: 210 },
  'PAY-209': { x: 550, y: 210 },
  'CORE-312': { x: 700, y: 350 },
  'QA-88': { x: 130, y: 350 },
  'comp-auth': { x: 220, y: 460 },
  'comp-pay': { x: 480, y: 460 },
  'usr-dev-a': { x: 80, y: 150 },
  'usr-dev-c': { x: 730, y: 150 },
  'ADR-014': { x: 330, y: 550 },
  'PR-42': { x: 100, y: 250 },
};

const defaultRadialPositions: NodePos = {
  'rel-280': { x: 400, y: 300 },
  'AUTH-104': { x: 220, y: 190 },
  'PAY-209': { x: 580, y: 190 },
  'CORE-312': { x: 650, y: 380 },
  'QA-88': { x: 150, y: 380 },
  'comp-auth': { x: 280, y: 470 },
  'comp-pay': { x: 520, y: 470 },
  'usr-dev-a': { x: 150, y: 110 },
  'usr-dev-c': { x: 650, y: 110 },
  'ADR-014': { x: 400, y: 530 },
  'PR-42': { x: 100, y: 250 },
};

const defaultFlowPositions: NodePos = {
  'usr-dev-a': { x: 80, y: 130 },
  'usr-dev-c': { x: 80, y: 330 },
  'PR-42': { x: 230, y: 230 },
  'rel-280': { x: 400, y: 100 },
  'AUTH-104': { x: 400, y: 300 },
  'PAY-209': { x: 560, y: 300 },
  'CORE-312': { x: 700, y: 440 },
  'QA-88': { x: 560, y: 480 },
  'comp-auth': { x: 260, y: 440 },
  'comp-pay': { x: 420, y: 540 },
  'ADR-014': { x: 740, y: 160 },
};

const NODE_TYPE_LEGEND: { label: string; color: string }[] = [
  { label: 'Release', color: '#06B6D4' },
  { label: 'Critical issue', color: '#F43F5E' },
  { label: 'Standard issue', color: '#3B82F6' },
  { label: 'Unowned component', color: '#F59E0B' },
  { label: 'Decision (ADR)', color: '#A855F7' },
];

export const DependencyMap: React.FC<DependencyMapProps> = ({
  graphData,
  onSelectNodeAction,
  onShowToast,
}) => {
  const [selectedNode, setSelectedNode] = useState<GraphNode | null>(null);
  const [filterType, setFilterType] = useState<string>('ALL');
  const [searchNodeQuery, setSearchNodeQuery] = useState('');
  const [layoutMode, setLayoutMode] = useState<LayoutPreset>('TIERED');
  const [highlightBlockers, setHighlightBlockers] = useState(true);
  const [highlightCycles, setHighlightCycles] = useState(false);
  const [highlightCriticalPath, setHighlightCriticalPath] = useState(false);
  const [isBlastRadiusMode, setIsBlastRadiusMode] = useState(false);
  const [blastOriginId, setBlastOriginId] = useState<string | null>(null);
  const [isolateSubgraph, setIsolateSubgraph] = useState(false);

  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [isPanning, setIsPanning] = useState(false);
  const [panStart, setPanStart] = useState({ x: 0, y: 0 });

  // Node Dragging State
  const [draggingNodeId, setDraggingNodeId] = useState<string | null>(null);
  const [dragOffset, setDragOffset] = useState({ x: 0, y: 0 });

  // Canvas coordinates state for dynamic positions
  const [customPositions, setCustomPositions] = useState<NodePos>(defaultTieredPositions);

  useEffect(() => {
    if (layoutMode === 'RADIAL') {
      setCustomPositions(defaultRadialPositions);
    } else if (layoutMode === 'FLOW') {
      setCustomPositions(defaultFlowPositions);
    } else {
      setCustomPositions(defaultTieredPositions);
    }
  }, [layoutMode]);

  const svgRef = useRef<SVGSVGElement | null>(null);

  // Calculate Blast Radius reachable nodes
  const blastImpact = useMemo(() => {
    if (!graphData || !blastOriginId) return null;

    const visited = new Set<string>([blastOriginId]);
    const impactedEdges = new Set<string>();
    const queue = [blastOriginId];

    while (queue.length > 0) {
      const current = queue.shift()!;
      for (const edge of graphData.edges) {
        if (edge.source === current) {
          impactedEdges.add(edge.id);
          if (!visited.has(edge.target)) {
            visited.add(edge.target);
            queue.push(edge.target);
          }
        } else if (edge.target === current && edge.type === 'BLOCKS') {
          // If current is blocked by source, or vice versa
          impactedEdges.add(edge.id);
          if (!visited.has(edge.source)) {
            visited.add(edge.source);
            queue.push(edge.source);
          }
        }
      }
    }

    const percentage = Math.round((visited.size / Math.max(1, graphData.nodes.length)) * 100);
    return {
      originId: blastOriginId,
      impactedNodes: visited,
      impactedEdges,
      count: visited.size,
      percentage,
    };
  }, [graphData, blastOriginId]);

  if (!graphData) {
    return (
      <div className="w-full space-y-6">
        <PageHeader
          eyebrow="System Topology"
          title="Dependency Map"
          description="Cross-product dependency graph spanning Jira, Bitbucket, Confluence, and the Teamwork Graph."
        />
        <Card>
          <EmptyState
            icon={<Network className="h-6 w-6" strokeWidth={1.8} />}
            title="Graph data unavailable"
            hint="No dependency graph payload is currently loaded. Refresh the workspace or re-run the graph session to populate the map."
          />
        </Card>
      </div>
    );
  }

  // Get current node coordinates
  const getNodePos = (id: string) => {
    if (customPositions[id]) return customPositions[id];
    const idx = graphData.nodes.findIndex(n => n.id === id);
    const angle = (idx / Math.max(1, graphData.nodes.length)) * 2 * Math.PI;
    return {
      x: 400 + Math.cos(angle) * 220,
      y: 300 + Math.sin(angle) * 220,
    };
  };

  // Center node in viewport
  const centerNode = (id: string) => {
    const pos = getNodePos(id);
    const targetX = 425 - pos.x * zoom;
    const targetY = 320 - pos.y * zoom;
    setPan({ x: targetX, y: targetY });
  };

  // Canvas Panning Handlers
  const handleMouseDownCanvas = (e: React.MouseEvent) => {
    if (draggingNodeId) return;
    setIsPanning(true);
    setPanStart({ x: e.clientX - pan.x, y: e.clientY - pan.y });
  };

  const handleMouseMoveCanvas = (e: React.MouseEvent) => {
    if (draggingNodeId && svgRef.current) {
      const rect = svgRef.current.getBoundingClientRect();
      const rawX = (e.clientX - rect.left - pan.x) / zoom;
      const rawY = (e.clientY - rect.top - pan.y) / zoom;
      setCustomPositions(prev => ({
        ...prev,
        [draggingNodeId]: {
          x: Math.round(rawX - dragOffset.x),
          y: Math.round(rawY - dragOffset.y),
        },
      }));
    } else if (isPanning) {
      setPan({ x: e.clientX - panStart.x, y: e.clientY - panStart.y });
    }
  };

  const handleMouseUpCanvas = () => {
    setIsPanning(false);
    setDraggingNodeId(null);
  };

  const handleNodeMouseDown = (e: React.MouseEvent, nodeId: string) => {
    e.stopPropagation();
    sound.play('click');

    if (isBlastRadiusMode) {
      setBlastOriginId(nodeId);
      sound.play('alert');
      onShowToast?.(
        'Blast Radius Computed',
        `Simulating outage starting from node ${nodeId}`,
        'warn'
      );
      return;
    }

    const pos = getNodePos(nodeId);
    if (svgRef.current) {
      const rect = svgRef.current.getBoundingClientRect();
      const rawX = (e.clientX - rect.left - pan.x) / zoom;
      const rawY = (e.clientY - rect.top - pan.y) / zoom;
      setDragOffset({ x: rawX - pos.x, y: rawY - pos.y });
    }
    setDraggingNodeId(nodeId);
    const node = graphData.nodes.find(n => n.id === nodeId);
    if (node) {
      setSelectedNode(node);
      onSelectNodeAction?.(node);
    }
  };

  // Filtering
  const filteredNodes = graphData.nodes.filter(n => {
    const matchesType = filterType === 'ALL' || n.type === filterType;
    const matchesSearch =
      !searchNodeQuery ||
      n.id.toLowerCase().includes(searchNodeQuery.toLowerCase()) ||
      n.label.toLowerCase().includes(searchNodeQuery.toLowerCase());
    return matchesType && matchesSearch;
  });

  const filteredNodeIds = new Set(filteredNodes.map(n => n.id));

  const filteredEdges = graphData.edges.filter(
    e => filteredNodeIds.has(e.source) && filteredNodeIds.has(e.target)
  );

  const getNodeColor = (node: GraphNode) => {
    switch (node.type) {
      case 'RELEASE':
        return '#06B6D4';
      case 'ISSUE':
        return node.severity === 'CRITICAL' ? '#F43F5E' : '#3B82F6';
      case 'COMPONENT':
        return node.metadata?.unowned ? '#F59E0B' : '#10B981';
      case 'DECISION':
        return '#A855F7';
      case 'USER':
        return '#64748B';
      case 'PULL_REQUEST':
        return '#EC4899';
      default:
        return '#38BDF8';
    }
  };

  const isEdgeInBlockerChain = (edge: GraphEdge) => {
    return highlightBlockers && (edge.isCritical || edge.type === 'BLOCKS');
  };

  const isEdgeInCycle = (edge: GraphEdge) => {
    return (
      highlightCycles &&
      (graphData.detectedCycles || []).some((cycle: string[]) =>
        cycle.includes(edge.source) && cycle.includes(edge.target)
      )
    );
  };

  const isEdgeInCriticalPath = (edge: GraphEdge) => {
    if (!highlightCriticalPath || !graphData.criticalPath) return false;
    const cp = graphData.criticalPath;
    const srcIdx = cp.indexOf(edge.source);
    const tgtIdx = cp.indexOf(edge.target);
    return srcIdx !== -1 && tgtIdx !== -1 && Math.abs(srcIdx - tgtIdx) === 1;
  };

  const handleExportSvg = () => {
    if (!svgRef.current) return;
    const svgData = new XMLSerializer().serializeToString(svgRef.current);
    const blob = new Blob([svgData], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `sentinel-dependency-graph-${Date.now()}.svg`;
    link.click();
    URL.revokeObjectURL(url);
    sound.play('success');
    if (onShowToast) {
      onShowToast('Graph Exported', 'Dependency map exported as SVG vector file', 'success');
    }
  };

  const handleExportJson = () => {
    const jsonStr = JSON.stringify(graphData, null, 2);
    const blob = new Blob([jsonStr], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `sentinel-topology-${Date.now()}.json`;
    link.click();
    URL.revokeObjectURL(url);
    sound.play('success');
    onShowToast?.('Graph JSON Exported', 'Dependency map topology exported as JSON.', 'success');
  };

  const handleWheel = (e: React.WheelEvent) => {
    const factor = e.deltaY < 0 ? 1.08 : 0.92;
    setZoom(z => Math.max(0.35, Math.min(2.5, z * factor)));
  };

  const statusTone =
    graphData.status?.includes('SYNTH') || graphData.status?.includes('FALLBACK')
      ? ('amber' as const)
      : ('emerald' as const);

  const statusLabel =
    graphData.status?.includes('SYNTH') || graphData.status?.includes('FALLBACK')
      ? 'Synthesized fallback'
      : 'Operational';

  const connectedEdges = selectedNode
    ? graphData.edges.filter(e => e.source === selectedNode.id || e.target === selectedNode.id)
    : [];

  const directNeighbors = useMemo(() => {
    if (!isolateSubgraph || !selectedNode) return null;
    return new Set([
      selectedNode.id,
      ...connectedEdges.map(e => (e.source === selectedNode.id ? e.target : e.source)),
    ]);
  }, [isolateSubgraph, selectedNode, connectedEdges]);

  return (
    <div className="w-full space-y-5">
      {/* Header */}
      <PageHeader
        title="Dependency map"
        description="Cross-product dependency graph spanning Jira, Bitbucket, Confluence, and the Teamwork Graph. Drag nodes, simulate failure blast radii, and isolate critical paths."
        actions={
          <>
            <ProvenanceBadge source={graphData.provenance || 'SYNTHESIZED_LOCAL_RELATIONSHIP'} />
            {graphData.status && <Badge tone={statusTone}>{statusLabel}</Badge>}
            <Button variant="secondary" size="sm" onClick={handleExportJson}>
              <Download className="h-3.5 w-3.5 mr-1" strokeWidth={1.8} />
              Export JSON
            </Button>
            <Button variant="secondary" size="sm" onClick={handleExportSvg}>
              <Download className="h-3.5 w-3.5 mr-1" strokeWidth={1.8} />
              Export SVG
            </Button>
          </>
        }
      />

      {/* Blast Radius Assessment Banner */}
      {blastImpact && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-rose-500/40 bg-rose-950/40 px-4 py-3 text-rose-200 shadow-panel backdrop-blur animate-fade-in">
          <div className="flex items-center gap-3">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-rose-500/20 text-rose-400">
              <Zap className="h-4 w-4" strokeWidth={2} />
            </span>
            <div>
              <p className="text-[13px] font-semibold text-rose-100">
                Blast Radius Simulation: Node <span className="font-mono text-cyan-300">{blastImpact.originId}</span>
              </p>
              <p className="text-[12px] text-rose-300/80">
                Failure cascades to <span className="font-bold text-white">{blastImpact.count}</span> nodes ({blastImpact.percentage}% of overall topology).
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Button
              variant="secondary"
              size="sm"
              onClick={() => {
                sound.play('click');
                setBlastOriginId(null);
              }}
            >
              Clear simulation
            </Button>
          </div>
        </div>
      )}

      {/* Toolbar */}
      <Card bodyClassName="p-3 sm:p-4">
        <div className="flex flex-wrap items-center gap-2.5 sm:gap-3">
          <SearchInput
            value={searchNodeQuery}
            onChange={val => {
              setSearchNodeQuery(val);
              if (val.trim()) {
                const match = graphData.nodes.find(
                  n =>
                    n.id.toLowerCase().includes(val.toLowerCase()) ||
                    n.label.toLowerCase().includes(val.toLowerCase())
                );
                if (match) {
                  setSelectedNode(match);
                  centerNode(match.id);
                }
              }
            }}
            placeholder="Search & focus node…"
            className="w-48 sm:w-60"
            icon={<Search className="h-4 w-4" strokeWidth={1.8} />}
          />
          <Select
            value={layoutMode}
            onChange={v => {
              sound.play('click');
              setLayoutMode(v as LayoutPreset);
            }}
            options={[
              { value: 'TIERED', label: 'Tiered' },
              { value: 'RADIAL', label: 'Radial' },
              { value: 'FLOW', label: 'Flow' },
            ]}
          />
          <Select
            value={filterType}
            onChange={v => {
              sound.play('click');
              setFilterType(v);
            }}
            options={[
              { value: 'ALL', label: `All types (${graphData.nodes.length})` },
              { value: 'ISSUE', label: 'Issues' },
              { value: 'COMPONENT', label: 'Components' },
              { value: 'DECISION', label: 'Decisions (ADR)' },
              { value: 'RELEASE', label: 'Releases' },
            ]}
          />
          <Chip
            active={highlightBlockers}
            onClick={() => {
              sound.play('click');
              setHighlightBlockers(!highlightBlockers);
            }}
          >
            <Flame className="h-3 w-3" strokeWidth={1.8} />
            Blockers
          </Chip>
          <Chip
            active={highlightCycles}
            onClick={() => {
              sound.play('click');
              setHighlightCycles(!highlightCycles);
            }}
          >
            <Repeat className="h-3 w-3" strokeWidth={1.8} />
            Cycles
          </Chip>
          <Chip
            active={highlightCriticalPath}
            onClick={() => {
              sound.play('click');
              setHighlightCriticalPath(!highlightCriticalPath);
            }}
          >
            <GitBranch className="h-3 w-3" strokeWidth={1.8} />
            Critical path
          </Chip>
          {selectedNode && (
            <Chip
              active={isolateSubgraph}
              onClick={() => {
                sound.play('click');
                setIsolateSubgraph(!isolateSubgraph);
              }}
            >
              <Compass className="h-3 w-3" strokeWidth={1.8} />
              Isolate subgraph
            </Chip>
          )}
          <Chip
            active={isBlastRadiusMode}
            onClick={() => {
              sound.play('click');
              const next = !isBlastRadiusMode;
              setIsBlastRadiusMode(next);
              if (!next) setBlastOriginId(null);
              onShowToast?.(
                next ? 'Blast Radius Simulator Active' : 'Blast Radius Inactive',
                next ? 'Click any node to simulate cascading outage' : 'Restored normal selection mode',
                next ? 'warn' : 'info'
              );
            }}
            className={isBlastRadiusMode ? 'border-rose-500/50 bg-rose-500/20 text-rose-300' : ''}
          >
            <Zap className="h-3 w-3" strokeWidth={1.8} />
            Blast simulator
          </Chip>

          <div className="ml-auto flex items-center gap-1">
            <IconButton
              icon={<Download className="h-4 w-4" strokeWidth={1.8} />}
              label="Export Topology JSON"
              onClick={handleExportJson}
            />
            <IconButton
              icon={<ZoomIn className="h-4 w-4" strokeWidth={1.8} />}
              label="Zoom in"
              onClick={() => {
                sound.play('click');
                setZoom(z => Math.min(2.2, z + 0.15));
              }}
            />
            <IconButton
              icon={<ZoomOut className="h-4 w-4" strokeWidth={1.8} />}
              label="Zoom out"
              onClick={() => {
                sound.play('click');
                setZoom(z => Math.max(0.4, z - 0.15));
              }}
            />
            <IconButton
              icon={<Maximize2 className="h-4 w-4" strokeWidth={1.8} />}
              label="Fit view"
              onClick={() => {
                sound.play('click');
                setZoom(1);
                setPan({ x: 0, y: 0 });
              }}
            />
            <IconButton
              icon={<Compass className="h-4 w-4" strokeWidth={1.8} />}
              label="Reset layout"
              onClick={() => {
                sound.play('click');
                setLayoutMode('TIERED');
                setFilterType('ALL');
                setSearchNodeQuery('');
                setHighlightCriticalPath(false);
                setIsBlastRadiusMode(false);
                setBlastOriginId(null);
                setZoom(1);
                setPan({ x: 0, y: 0 });
              }}
            />
          </div>
        </div>
      </Card>

      {/* Canvas + node detail grid */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* Canvas */}
        <Card
          className="lg:col-span-8"
          bodyClassName="p-0"
          title="Interactive topology canvas"
          subtitle={
            isBlastRadiusMode
              ? 'Blast simulator enabled: click any node to simulate a cascading outage'
              : 'Drag nodes to reposition · drag canvas to pan · click a node for detail'
          }
        >
          <div
            className="relative h-[530px] select-none overflow-hidden rounded-b-xl bg-sentinel-950/70"
            onWheel={handleWheel}
            onMouseDown={handleMouseDownCanvas}
            onMouseMove={handleMouseMoveCanvas}
            onMouseUp={handleMouseUpCanvas}
            onMouseLeave={handleMouseUpCanvas}
          >
            <svg
              ref={svgRef}
              className="w-full h-full cursor-grab active:cursor-grabbing"
              viewBox="0 0 850 640"
            >
              <defs>
                <marker
                  id="arrow-default"
                  viewBox="0 0 10 10"
                  refX="22"
                  refY="5"
                  markerWidth="6"
                  markerHeight="6"
                  orient="auto-start-reverse"
                >
                  <path d="M 0 1 L 10 5 L 0 9 z" fill="#475569" />
                </marker>
                <marker
                  id="arrow-critical"
                  viewBox="0 0 10 10"
                  refX="22"
                  refY="5"
                  markerWidth="6"
                  markerHeight="6"
                  orient="auto-start-reverse"
                >
                  <path d="M 0 1 L 10 5 L 0 9 z" fill="#F43F5E" />
                </marker>
                <marker
                  id="arrow-cycle"
                  viewBox="0 0 10 10"
                  refX="22"
                  refY="5"
                  markerWidth="6"
                  markerHeight="6"
                  orient="auto-start-reverse"
                >
                  <path d="M 0 1 L 10 5 L 0 9 z" fill="#A855F7" />
                </marker>
                <marker
                  id="arrow-critical-path"
                  viewBox="0 0 10 10"
                  refX="22"
                  refY="5"
                  markerWidth="6"
                  markerHeight="6"
                  orient="auto-start-reverse"
                >
                  <path d="M 0 1 L 10 5 L 0 9 z" fill="#F59E0B" />
                </marker>

                <filter id="glow-red" x="-20%" y="-20%" width="140%" height="140%">
                  <feDropShadow dx="0" dy="0" stdDeviation="4" floodColor="#F43F5E" floodOpacity="0.8" />
                </filter>
                <filter id="glow-amber" x="-20%" y="-20%" width="140%" height="140%">
                  <feDropShadow dx="0" dy="0" stdDeviation="4" floodColor="#F59E0B" floodOpacity="0.8" />
                </filter>
              </defs>

              <rect width="850" height="640" fill="none" stroke="#171717" strokeWidth="1" opacity="0.6" />

              <g transform={`translate(${pan.x}, ${pan.y}) scale(${zoom})`}>
                {/* Edges */}
                {filteredEdges.map(edge => {
                  const srcPos = getNodePos(edge.source);
                  const tgtPos = getNodePos(edge.target);
                  const isCritical = isEdgeInBlockerChain(edge);
                  const isCycle = isEdgeInCycle(edge);
                  const isCritPath = isEdgeInCriticalPath(edge);
                  const isBlastEdge = blastImpact?.impactedEdges.has(edge.id);
                  const isEdgeIsolatedOut = directNeighbors && (!directNeighbors.has(edge.source) || !directNeighbors.has(edge.target));

                  let strokeColor = '#334155';
                  let markerEnd = 'url(#arrow-default)';
                  let strokeWidth = 1.5;

                  if (isBlastEdge) {
                    strokeColor = '#F43F5E';
                    markerEnd = 'url(#arrow-critical)';
                    strokeWidth = 2.5;
                  } else if (isCritPath) {
                    strokeColor = '#F59E0B';
                    markerEnd = 'url(#arrow-critical-path)';
                    strokeWidth = 2.5;
                  } else if (isCritical) {
                    strokeColor = '#F43F5E';
                    markerEnd = 'url(#arrow-critical)';
                    strokeWidth = 2.2;
                  } else if (isCycle) {
                    strokeColor = '#A855F7';
                    markerEnd = 'url(#arrow-cycle)';
                  }

                  const edgeOpacity = (blastImpact && !isBlastEdge) || isEdgeIsolatedOut ? 0.15 : 1;

                  return (
                    <g key={edge.id} opacity={edgeOpacity}>
                      <line
                        x1={srcPos.x}
                        y1={srcPos.y}
                        x2={tgtPos.x}
                        y2={tgtPos.y}
                        stroke={strokeColor}
                        strokeWidth={strokeWidth}
                        strokeDasharray={isCritical || isBlastEdge || isCritPath ? '5,5' : 'none'}
                        markerEnd={markerEnd}
                        className={isCritical || isBlastEdge ? 'animate-pulse' : ''}
                      />
                      <text
                        x={(srcPos.x + tgtPos.x) / 2}
                        y={(srcPos.y + tgtPos.y) / 2 - 6}
                        fill={isBlastEdge || isCritical ? '#F43F5E' : isCritPath ? '#F59E0B' : '#64748B'}
                        fontSize="9"
                        fontFamily="JetBrains Mono, monospace"
                        textAnchor="middle"
                      >
                        {edge.type}
                      </text>
                    </g>
                  );
                })}

                {/* Nodes */}
                {filteredNodes.map(node => {
                  const pos = getNodePos(node.id);
                  const isSelected = selectedNode?.id === node.id;
                  const isCriticalIssue = node.severity === 'CRITICAL';
                  const isBlastOrigin = blastImpact?.originId === node.id;
                  const isBlastImpacted = blastImpact?.impactedNodes.has(node.id);
                  const isCritPathNode =
                    highlightCriticalPath && (graphData.criticalPath || []).includes(node.id);

                  let nodeColor = getNodeColor(node);
                  if (isBlastImpacted) nodeColor = '#F43F5E';
                  else if (isCritPathNode) nodeColor = '#F59E0B';

                  const isNodeIsolatedOut = directNeighbors && !directNeighbors.has(node.id);
                  const nodeOpacity = (blastImpact && !isBlastImpacted) || isNodeIsolatedOut ? 0.2 : 1;

                  return (
                    <g
                      key={node.id}
                      transform={`translate(${pos.x}, ${pos.y})`}
                      className="cursor-pointer"
                      opacity={nodeOpacity}
                      onMouseDown={e => handleNodeMouseDown(e, node.id)}
                    >
                      {/* Blast origin halo */}
                      {isBlastOrigin && (
                        <circle
                          r={34}
                          fill="none"
                          stroke="#F43F5E"
                          strokeWidth="2.5"
                          filter="url(#glow-red)"
                          className="animate-ping"
                        />
                      )}

                      {/* Critical issue halo */}
                      {isCriticalIssue && !isBlastOrigin && (
                        <rect
                          x={-52}
                          y={-26}
                          width={104}
                          height={52}
                          rx={12}
                          fill="none"
                          stroke="#F43F5E"
                          strokeWidth="1.5"
                          opacity="0.35"
                        />
                      )}

                      {/* Node Body */}
                      <rect
                        x={-50}
                        y={-20}
                        width={100}
                        height={40}
                        rx={8}
                        fill="#0F1216"
                        fillOpacity={0.96}
                        stroke={isBlastOrigin ? '#F43F5E' : isSelected ? '#22D3EE' : nodeColor}
                        strokeWidth={isBlastOrigin || isSelected ? 2.2 : 1}
                      />
                      <rect
                        x={-50}
                        y={-20}
                        width={100}
                        height={40}
                        rx={8}
                        fill={nodeColor}
                        fillOpacity={isBlastImpacted ? 0.18 : 0.07}
                        pointerEvents="none"
                      />

                      <text
                        y={-2}
                        fill="#E6E9EE"
                        fontSize="10"
                        fontWeight="600"
                        fontFamily="JetBrains Mono, monospace"
                        textAnchor="middle"
                      >
                        {node.id.length > 12 ? node.id.slice(0, 11) + '…' : node.id}
                      </text>
                      <text
                        y={12}
                        fill="#7C8797"
                        fontSize="8.5"
                        fontFamily="Inter, sans-serif"
                        textAnchor="middle"
                      >
                        {node.label.length > 20 ? node.label.slice(0, 18) + '…' : node.label}
                      </text>
                    </g>
                  );
                })}
              </g>
            </svg>

            {/* Radar Mini-Map HUD (Top Right) */}
            <div className="absolute right-3 top-3 hidden sm:flex flex-col items-center rounded-lg border border-slate-700/50 bg-sentinel-900/85 p-2 backdrop-blur shadow-lift">
              <span className="mb-1 text-[9px] font-semibold uppercase tracking-wider text-slate-500">
                Topology Radar
              </span>
              <svg width="85" height="64" viewBox="0 0 850 640" className="rounded bg-sentinel-950/90 border border-white/[0.05]">
                {/* Miniature nodes */}
                {graphData.nodes.map(n => {
                  const p = getNodePos(n.id);
                  const isBlast = blastImpact?.impactedNodes.has(n.id);
                  return (
                    <circle
                      key={n.id}
                      cx={p.x}
                      cy={p.y}
                      r={n.type === 'RELEASE' ? 16 : 10}
                      fill={isBlast ? '#F43F5E' : getNodeColor(n)}
                    />
                  );
                })}
                {/* Viewport indicator box */}
                <rect
                  x={Math.max(0, -pan.x / zoom)}
                  y={Math.max(0, -pan.y / zoom)}
                  width={Math.min(850, 850 / zoom)}
                  height={Math.min(640, 640 / zoom)}
                  fill="none"
                  stroke="#22D3EE"
                  strokeWidth="8"
                  opacity="0.8"
                />
              </svg>
            </div>

            {/* Legend swatch row */}
            <div className="absolute inset-x-3 bottom-3 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-slate-700/40 bg-sentinel-850/90 px-3 py-2 text-[11px] text-slate-400 backdrop-blur-sm">
              <div className="flex flex-wrap items-center gap-3">
                {NODE_TYPE_LEGEND.map(item => (
                  <span key={item.label} className="flex items-center gap-1.5 font-medium">
                    <span className="h-2.5 w-2.5 rounded-sm" style={{ backgroundColor: item.color }} />
                    {item.label}
                  </span>
                ))}
              </div>
              <div className="flex items-center gap-3 text-[11px] tabular-nums">
                <span>
                  {filteredNodes.length} / {graphData.nodes.length} nodes
                </span>
                <span>{filteredEdges.length} edges</span>
                <span className="text-rose-400">{(graphData.detectedCycles || []).length} cycles</span>
              </div>
            </div>
          </div>
        </Card>

        {/* Node detail panel */}
        <Card
          className="lg:col-span-4"
          title="Node Detail"
          subtitle={selectedNode ? selectedNode.type : 'No node selected'}
          headerActions={
            selectedNode ? (
              <IconButton
                icon={<X className="h-4 w-4" strokeWidth={1.8} />}
                label="Close node detail"
                onClick={() => {
                  sound.play('click');
                  setSelectedNode(null);
                }}
              />
            ) : undefined
          }
        >
          {selectedNode ? (
            <div className="space-y-4">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <h3 className="truncate text-base font-bold text-slate-50">{selectedNode.label}</h3>
                  <div className="mt-1">
                    <EnvKey>{selectedNode.id}</EnvKey>
                  </div>
                </div>
                {selectedNode.severity && <SeverityBadge severity={selectedNode.severity} />}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <ProvenanceBadge source={selectedNode.source} />
                <Badge tone={selectedNode.status?.toLowerCase().includes('block') ? 'rose' : 'slate'}>
                  {selectedNode.status || selectedNode.type}
                </Badge>
              </div>

              {/* Simulation & Isolation Quick Triggers */}
              <div className="rounded-lg border border-slate-700/40 bg-sentinel-850/60 p-3 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-medium text-slate-300">Failure Simulation</span>
                  <Button
                    size="sm"
                    variant={blastImpact?.originId === selectedNode.id ? 'primary' : 'secondary'}
                    onClick={() => {
                      if (blastImpact?.originId === selectedNode.id) {
                        setBlastOriginId(null);
                      } else {
                        setBlastOriginId(selectedNode.id);
                        setIsBlastRadiusMode(true);
                        sound.play('alert');
                      }
                    }}
                  >
                    <Zap className="h-3 w-3 mr-1" />
                    {blastImpact?.originId === selectedNode.id ? 'Stop Simulation' : 'Simulate Outage'}
                  </Button>
                </div>
                <div className="flex items-center justify-between gap-2 pt-1.5 border-t border-slate-800/80">
                  <span className="text-[11px] font-medium text-slate-300">Neighborhood Focus</span>
                  <Button
                    size="sm"
                    variant={isolateSubgraph ? 'primary' : 'secondary'}
                    onClick={() => {
                      sound.play('click');
                      setIsolateSubgraph(!isolateSubgraph);
                    }}
                  >
                    <Compass className="h-3 w-3 mr-1" />
                    {isolateSubgraph ? 'Reset Focus' : 'Isolate Subgraph'}
                  </Button>
                </div>
              </div>

              <div>
                <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-[0.1em] text-slate-500">
                  Relationships ({connectedEdges.length})
                </p>
                <div className="max-h-44 space-y-1.5 overflow-y-auto pr-1">
                  {connectedEdges.length === 0 && (
                    <p className="text-xs text-slate-500">No edges reference this node.</p>
                  )}
                  {connectedEdges.map(e => (
                    <div
                      key={e.id}
                      className="flex items-center justify-between gap-2 rounded-lg border border-slate-700/40 bg-sentinel-850/50 px-2.5 py-1.5"
                    >
                      <span className="truncate font-mono text-[11px] text-slate-300">
                        {e.source === selectedNode.id
                          ? `${selectedNode.id} → ${e.target}`
                          : `${e.source} → ${selectedNode.id}`}
                      </span>
                      <span
                        className={cn(
                          'shrink-0 text-[10px] font-semibold uppercase tracking-wide',
                          e.isCritical ? 'text-rose-400' : 'text-slate-500'
                        )}
                      >
                        {e.type}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              {selectedNode.metadata && (
                <div className="rounded-xl border border-slate-700/40 bg-sentinel-950/60 p-3">
                  <p className="mb-1 text-[11px] font-semibold uppercase tracking-[0.1em] text-slate-500">
                    Metadata
                  </p>
                  <pre className="overflow-x-auto font-mono text-[11px] leading-relaxed text-slate-400">
                    {JSON.stringify(selectedNode.metadata, null, 2)}
                  </pre>
                </div>
              )}

              {selectedNode.url && (
                <a
                  href={selectedNode.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex w-full items-center justify-center gap-2 rounded-lg border border-cyan-500/30 bg-cyan-500/10 py-2 text-xs font-semibold text-cyan-300 transition-colors duration-150 hover:bg-cyan-500/20"
                >
                  Open in Atlassian
                  <ExternalLink className="h-3.5 w-3.5" strokeWidth={1.8} />
                </a>
              )}
            </div>
          ) : (
            <EmptyState
              icon={<Network className="h-6 w-6" strokeWidth={1.8} />}
              title="Select a node"
              hint="Click any node on the canvas to inspect its provenance, status, and connected dependency edges."
            />
          )}
        </Card>
      </div>

      {/* Critical Path Footer */}
      <Card
        title="Critical path"
        subtitle="Longest chain of confirmed blocking dependencies"
      >
        {(graphData.criticalPath || []).length > 0 ? (
          <div className="flex flex-wrap items-center gap-2">
            {graphData.criticalPath.map((id, i) => (
              <React.Fragment key={id}>
                {i > 0 && <ArrowRight className="h-3.5 w-3.5 text-slate-600" strokeWidth={1.8} />}
                <button
                  type="button"
                  onClick={() => {
                    const n = graphData.nodes.find(node => node.id === id);
                    if (n) {
                      setSelectedNode(n);
                      centerNode(id);
                      sound.play('click');
                    }
                  }}
                  className="text-left focus:outline-none"
                >
                  <EnvKey className={cn('hover:border-cyan-400 transition-colors cursor-pointer', isCriticalPathId(id, graphData) && 'bg-rose-500/10 text-rose-300')}>
                    {id}
                  </EnvKey>
                </button>
              </React.Fragment>
            ))}
          </div>
        ) : (
          <p className="text-[13px] text-slate-500">No critical blocking chain detected.</p>
        )}
      </Card>
    </div>
  );
};

/* Helper: emphasize EnvKeys that appear in detected cycles */
const isCriticalPathId = (id: string, data: DependencyGraphData) =>
  (data.detectedCycles || []).some(cycle => cycle.includes(id));
export default DependencyMap;
