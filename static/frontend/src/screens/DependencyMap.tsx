import React, { useState, useRef, useEffect } from 'react';
import {
  ZoomIn,
  ZoomOut,
  Maximize2,
  Filter,
  AlertTriangle,
  Info,
  ExternalLink,
  Layers,
  Network,
  Compass,
  Download,
  Search,
  Eye,
  Activity,
  Flame,
  CheckCircle2,
  RotateCcw
} from 'lucide-react';
import { DependencyGraphData, GraphNode, GraphEdge } from '../types';
import { ProvenanceBadge } from '../components/ProvenanceBadge';
import { SeverityBadge } from '../components/SeverityBadge';

interface DependencyMapProps {
  graphData: DependencyGraphData | null;
  onSelectNodeAction?: (node: GraphNode) => void;
  onShowToast?: (title: string, message?: string, type?: 'success' | 'info' | 'warn' | 'error') => void;
}

type LayoutPreset = 'TIERED' | 'RADIAL' | 'FLOW';

export const DependencyMap: React.FC<DependencyMapProps> = ({
  graphData,
  onSelectNodeAction,
  onShowToast
}) => {
  const [selectedNode, setSelectedNode] = useState<GraphNode | null>(null);
  const [filterType, setFilterType] = useState<string>('ALL');
  const [searchNodeQuery, setSearchNodeQuery] = useState('');
  const [layoutMode, setLayoutMode] = useState<LayoutPreset>('TIERED');
  const [highlightBlockers, setHighlightBlockers] = useState(true);
  const [highlightCycles, setHighlightCycles] = useState(false);
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [isPanning, setIsPanning] = useState(false);
  const [panStart, setPanStart] = useState({ x: 0, y: 0 });

  // Node Dragging State
  const [draggingNodeId, setDraggingNodeId] = useState<string | null>(null);
  const [dragOffset, setDragOffset] = useState({ x: 0, y: 0 });

  // Canvas coordinates state for dynamic positions
  const defaultTieredPositions: Record<string, { x: number; y: number }> = {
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
    'PR-42': { x: 100, y: 250 }
  };

  const defaultRadialPositions: Record<string, { x: number; y: number }> = {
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
    'PR-42': { x: 100, y: 250 }
  };

  const [customPositions, setCustomPositions] = useState<Record<string, { x: number; y: number }>>(defaultTieredPositions);

  useEffect(() => {
    if (layoutMode === 'RADIAL') {
      setCustomPositions(defaultRadialPositions);
    } else {
      setCustomPositions(defaultTieredPositions);
    }
  }, [layoutMode]);

  const svgRef = useRef<SVGSVGElement | null>(null);

  if (!graphData) {
    return <div className="p-8 text-center text-slate-400">Loading Dependency Graph...</div>;
  }

  // Get current node coordinates
  const getNodePos = (id: string) => {
    if (customPositions[id]) return customPositions[id];
    // Fallback pseudo-hash layout for dynamic nodes
    const idx = graphData.nodes.findIndex(n => n.id === id);
    const angle = (idx / Math.max(1, graphData.nodes.length)) * 2 * Math.PI;
    return {
      x: 400 + Math.cos(angle) * 220,
      y: 300 + Math.sin(angle) * 220
    };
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
          y: Math.round(rawY - dragOffset.y)
        }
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
    const pos = getNodePos(nodeId);
    if (svgRef.current) {
      const rect = svgRef.current.getBoundingClientRect();
      const rawX = (e.clientX - rect.left - pan.x) / zoom;
      const rawY = (e.clientY - rect.top - pan.y) / zoom;
      setDragOffset({ x: rawX - pos.x, y: rawY - pos.y });
    }
    setDraggingNodeId(nodeId);
    const node = graphData.nodes.find(n => n.id === nodeId);
    if (node) setSelectedNode(node);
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
        return '#06B6D4'; // Cyan
      case 'ISSUE':
        return node.severity === 'CRITICAL' ? '#F43F5E' : '#3B82F6';
      case 'COMPONENT':
        return node.metadata?.unowned ? '#F59E0B' : '#10B981';
      case 'DECISION':
        return '#A855F7'; // Purple
      case 'USER':
        return '#64748B'; // Slate
      case 'PULL_REQUEST':
        return '#EC4899'; // Pink
      default:
        return '#38BDF8';
    }
  };

  const isEdgeInBlockerChain = (edge: GraphEdge) => {
    return highlightBlockers && (edge.isCritical || edge.type === 'BLOCKS');
  };

  const isEdgeInCycle = (edge: GraphEdge) => {
    return highlightCycles && (graphData.detectedCycles || []).some((cycle: string[]) =>
      cycle.includes(edge.source) && cycle.includes(edge.target)
    );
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
    if (onShowToast) {
      onShowToast('Graph Exported', 'Dependency map exported as SVG vector file', 'success');
    }
  };

  return (
    <div className="w-full space-y-4">
      {/* Top Controller Bar */}
      <div className="p-4 bg-sentinel-900 border border-slate-800 rounded-xl flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2">
            <Network className="w-5 h-5 text-cyan-400" />
            <h2 className="text-sm font-semibold text-slate-100">Engineering Dependency Graph</h2>
          </div>
          <div className="h-4 w-px bg-slate-800" />
          <ProvenanceBadge source={graphData.provenance || 'SYNTHESIZED_LOCAL_RELATIONSHIP'} />
          {graphData.status && (
            <span className="text-[10px] font-mono text-slate-400 bg-slate-950 px-2 py-0.5 rounded border border-slate-800">
              {graphData.status}
            </span>
          )}
        </div>

        {/* Action Controls & Filters */}
        <div className="flex flex-wrap items-center gap-2.5">
          {/* Node Search */}
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchNodeQuery}
              onChange={e => setSearchNodeQuery(e.target.value)}
              placeholder="Quick find node..."
              className="h-9 pl-8 pr-3 bg-slate-950 border border-slate-800 rounded-lg text-xs text-slate-200 placeholder:text-slate-500 focus:outline-none focus:border-cyan-500 w-36 focus:w-48 transition-all"
            />
          </div>

          {/* Type Filter */}
          <div className="h-9 flex items-center bg-slate-950 border border-slate-800 rounded-lg px-2">
            <select
              value={filterType}
              onChange={e => setFilterType(e.target.value)}
              className="bg-transparent text-slate-200 text-xs focus:outline-none cursor-pointer"
            >
              <option value="ALL">All Nodes ({graphData.nodes.length})</option>
              <option value="ISSUE">Jira Issues Only</option>
              <option value="COMPONENT">Components</option>
              <option value="DECISION">Decisions (ADR)</option>
              <option value="RELEASE">Releases</option>
            </select>
          </div>

          {/* Layout Mode Switcher */}
          <div className="h-9 flex items-center gap-1 bg-slate-950 border border-slate-800 rounded-lg p-1 text-xs font-mono">
            <button
              onClick={() => setLayoutMode('TIERED')}
              className={`h-7 px-2.5 rounded transition-colors ${layoutMode === 'TIERED' ? 'bg-cyan-500/20 text-cyan-300 font-bold' : 'text-slate-400 hover:text-slate-200'}`}
              title="Architectural Tier Layout"
            >
              Tiered
            </button>
            <button
              onClick={() => setLayoutMode('RADIAL')}
              className={`h-7 px-2.5 rounded transition-colors ${layoutMode === 'RADIAL' ? 'bg-cyan-500/20 text-cyan-300 font-bold' : 'text-slate-400 hover:text-slate-200'}`}
              title="Concentric Radial Layout"
            >
              Radial
            </button>
          </div>

          {/* Feature Highlights */}
          <button
            onClick={() => setHighlightBlockers(!highlightBlockers)}
            className={`h-9 flex items-center gap-1.5 px-3 rounded-lg text-xs font-semibold border transition-colors ${
              highlightBlockers
                ? 'bg-rose-500/20 border-rose-500/40 text-rose-300'
                : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-slate-200'
            }`}
            title="Highlight Blocker Chain"
          >
            <Flame className="w-3.5 h-3.5 text-rose-400" />
            Blocker Chain
          </button>

          {/* Zoom Controls */}
          <div className="h-9 flex items-center gap-1 bg-slate-950 border border-slate-800 rounded-lg p-1">
            <button
              onClick={() => setZoom(z => Math.min(2.2, z + 0.15))}
              className="w-7 h-7 flex items-center justify-center text-slate-400 hover:text-cyan-400 rounded transition-colors"
              title="Zoom In"
            >
              <ZoomIn className="w-4 h-4" />
            </button>
            <button
              onClick={() => setZoom(z => Math.max(0.4, z - 0.15))}
              className="w-7 h-7 flex items-center justify-center text-slate-400 hover:text-cyan-400 rounded transition-colors"
              title="Zoom Out"
            >
              <ZoomOut className="w-4 h-4" />
            </button>
            <button
              onClick={() => { setZoom(1); setPan({ x: 0, y: 0 }); }}
              className="w-7 h-7 flex items-center justify-center text-slate-400 hover:text-cyan-400 rounded transition-colors"
              title="Reset View"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={handleExportSvg}
              className="w-7 h-7 flex items-center justify-center text-slate-400 hover:text-cyan-400 rounded transition-colors"
              title="Export SVG"
            >
              <Download className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* Main Canvas & Detail Drawer Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Interactive SVG Canvas (8 Cols) */}
        <div
          className="lg:col-span-8 bg-sentinel-950 border border-slate-800 rounded-xl relative overflow-hidden h-[640px] select-none cursor-grab active:cursor-grabbing shadow-inner"
          onMouseDown={handleMouseDownCanvas}
          onMouseMove={handleMouseMoveCanvas}
          onMouseUp={handleMouseUpCanvas}
          onMouseLeave={handleMouseUpCanvas}
        >
          {/* Watermark instruction */}
          <div className="absolute top-3 left-3 z-10 flex items-center gap-2 pointer-events-none">
            <span className="text-[10px] font-mono text-slate-500 bg-slate-900/80 px-2 py-1 rounded border border-slate-800/80">
              Drag nodes to customize layout • Pan canvas • Click node for incoming/outgoing links
            </span>
          </div>

          <svg
            ref={svgRef}
            className="w-full h-full"
            viewBox="0 0 850 640"
          >
            <defs>
              {/* Arrow Markers */}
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
                <path d="M 0 1 L 10 5 L 0 9 z" fill="#F59E0B" />
              </marker>

              {/* Glowing Filters */}
              <filter id="glow-red" x="-20%" y="-20%" width="140%" height="140%">
                <feDropShadow dx="0" dy="0" stdDeviation="4" floodColor="#F43F5E" floodOpacity="0.8" />
              </filter>
              <filter id="glow-cyan" x="-20%" y="-20%" width="140%" height="140%">
                <feDropShadow dx="0" dy="0" stdDeviation="4" floodColor="#06B6D4" floodOpacity="0.8" />
              </filter>
            </defs>

            {/* Transform Group for Pan & Zoom */}
            <g transform={`translate(${pan.x}, ${pan.y}) scale(${zoom})`}>
              {/* Edges */}
              {filteredEdges.map(edge => {
                const srcPos = getNodePos(edge.source);
                const tgtPos = getNodePos(edge.target);
                const isCritical = isEdgeInBlockerChain(edge);
                const isCycle = isEdgeInCycle(edge);

                return (
                  <g key={edge.id}>
                    <line
                      x1={srcPos.x}
                      y1={srcPos.y}
                      x2={tgtPos.x}
                      y2={tgtPos.y}
                      stroke={isCritical ? '#F43F5E' : isCycle ? '#F59E0B' : '#334155'}
                      strokeWidth={isCritical ? 2.5 : 1.5}
                      strokeDasharray={isCritical ? '5,5' : 'none'}
                      markerEnd={isCritical ? 'url(#arrow-critical)' : isCycle ? 'url(#arrow-cycle)' : 'url(#arrow-default)'}
                      className={isCritical ? 'animate-pulse' : ''}
                    />
                    {/* Edge Label on midpoint */}
                    <text
                      x={(srcPos.x + tgtPos.x) / 2}
                      y={(srcPos.y + tgtPos.y) / 2 - 6}
                      fill={isCritical ? '#F43F5E' : '#64748B'}
                      fontSize="9"
                      fontFamily="JetBrains Mono"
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
                const nodeColor = getNodeColor(node);

                return (
                  <g
                    key={node.id}
                    transform={`translate(${pos.x}, ${pos.y})`}
                    className="cursor-pointer"
                    onMouseDown={e => handleNodeMouseDown(e, node.id)}
                  >
                    {/* Pulsing ring for critical blockers */}
                    {isCriticalIssue && (
                      <circle
                        r="24"
                        fill="none"
                        stroke="#F43F5E"
                        strokeWidth="1.5"
                        opacity="0.4"
                        className="animate-ping"
                      />
                    )}

                    {/* Node background circle */}
                    <circle
                      r={node.type === 'RELEASE' ? 24 : 18}
                      fill="#090D1A"
                      stroke={isSelected ? '#38BDF8' : nodeColor}
                      strokeWidth={isSelected ? 3 : 2}
                      filter={isSelected ? 'url(#glow-cyan)' : isCriticalIssue ? 'url(#glow-red)' : undefined}
                    />

                    {/* Node Label inside/beside */}
                    <text
                      y={4}
                      fill="#F8FAFC"
                      fontSize={node.type === 'RELEASE' ? '10' : '9'}
                      fontWeight="700"
                      fontFamily="JetBrains Mono"
                      textAnchor="middle"
                    >
                      {node.id.length > 9 ? node.id.slice(0, 8) + '…' : node.id}
                    </text>

                    {/* Subtitle label underneath */}
                    <text
                      y={node.type === 'RELEASE' ? 38 : 30}
                      fill="#94A3B8"
                      fontSize="9"
                      fontFamily="Plus Jakarta Sans"
                      textAnchor="middle"
                      className="font-medium"
                    >
                      {node.label.length > 20 ? node.label.slice(0, 18) + '…' : node.label}
                    </text>
                  </g>
                );
              })}
            </g>
          </svg>

          {/* Canvas Bottom Legend */}
          <div className="absolute bottom-3 left-3 right-3 bg-slate-900/90 border border-slate-800 rounded-lg p-2.5 flex flex-wrap items-center justify-between text-[11px] font-mono text-slate-300 backdrop-blur-sm">
            <div className="flex items-center gap-4">
              <span className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-cyan-400" /> Release
              </span>
              <span className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-rose-500" /> Critical Issue
              </span>
              <span className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-blue-500" /> Standard Issue
              </span>
              <span className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-amber-500" /> Unowned Component
              </span>
              <span className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-purple-500" /> Decision (ADR)
              </span>
            </div>

            <div className="flex items-center gap-3 text-slate-400">
              <span>{graphData.nodes.length} Nodes</span>
              <span>{graphData.edges.length} Edges</span>
              <span className="text-rose-400 font-bold">{(graphData.detectedCycles || []).length} Cycles</span>
            </div>
          </div>
        </div>

        {/* Selected Node Details Drawer (4 Cols) */}
        <div className="lg:col-span-4 bg-sentinel-900 border border-slate-800 rounded-xl p-5 space-y-5">
          {selectedNode ? (
            <div className="space-y-4">
              <div className="flex items-start justify-between">
                <div>
                  <span className="text-[10px] font-mono text-cyan-400 uppercase tracking-wider">
                    {selectedNode.type}
                  </span>
                  <h3 className="text-base font-bold text-slate-100 mt-0.5">{selectedNode.label}</h3>
                  <div className="text-xs font-mono text-slate-400 mt-0.5">{selectedNode.id}</div>
                </div>
                {selectedNode.severity && (
                  <SeverityBadge severity={selectedNode.severity} />
                )}
              </div>

              <div className="pt-2 border-t border-slate-800 space-y-2">
                <div className="text-[11px] font-mono uppercase text-slate-400">Provenance & Origin:</div>
                <ProvenanceBadge source={selectedNode.source} />
              </div>

              {/* Connected Edges */}
              <div className="space-y-2 pt-2 border-t border-slate-800">
                <div className="text-[11px] font-mono uppercase text-slate-400">
                  Connected Graph Relationships:
                </div>
                <div className="space-y-1.5 max-h-48 overflow-y-auto pr-1">
                  {graphData.edges
                    .filter(e => e.source === selectedNode.id || e.target === selectedNode.id)
                    .map(e => (
                      <div
                        key={e.id}
                        className="p-2 bg-slate-950 border border-slate-800 rounded-lg text-xs flex items-center justify-between"
                      >
                        <span className="font-mono text-[11px] text-slate-300">
                          {e.source === selectedNode.id ? `→ ${e.type} → ${e.target}` : `← ${e.type} ← ${e.source}`}
                        </span>
                        {e.isCritical && (
                          <span className="text-[10px] font-mono text-rose-400 font-bold uppercase">
                            Critical
                          </span>
                        )}
                      </div>
                    ))}
                </div>
              </div>

              {selectedNode.metadata && (
                <div className="p-3 bg-slate-950 border border-slate-800 rounded-lg text-xs space-y-1">
                  <span className="text-slate-400 font-mono text-[11px]">Metadata:</span>
                  <pre className="text-[11px] font-mono text-slate-300 overflow-x-auto">
                    {JSON.stringify(selectedNode.metadata, null, 2)}
                  </pre>
                </div>
              )}

              {selectedNode.url && (
                <a
                  href={selectedNode.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center justify-center gap-2 w-full py-2 bg-slate-800 hover:bg-slate-700 text-cyan-300 rounded-lg text-xs font-semibold transition-colors"
                >
                  Inspect in Jira / Confluence <ExternalLink className="w-3.5 h-3.5" />
                </a>
              )}
            </div>
          ) : (
            <div className="h-full flex flex-col items-center justify-center text-center text-slate-500 p-6 space-y-2">
              <Network className="w-8 h-8 text-slate-600" />
              <div className="text-xs">Click any graph node to inspect its incoming and outgoing dependency connections.</div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
