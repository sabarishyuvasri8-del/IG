import React, { useState, useRef } from 'react';
import {
  ZoomIn,
  ZoomOut,
  Maximize2,
  Filter,
  AlertTriangle,
  Info,
  ExternalLink,
  Layers,
  Network
} from 'lucide-react';
import { DependencyGraphData, GraphNode, GraphEdge } from '../types';
import { ProvenanceBadge } from '../components/ProvenanceBadge';
import { SeverityBadge } from '../components/SeverityBadge';

interface DependencyMapProps {
  graphData: DependencyGraphData | null;
}

export const DependencyMap: React.FC<DependencyMapProps> = ({ graphData }) => {
  const [selectedNode, setSelectedNode] = useState<GraphNode | null>(null);
  const [filterType, setFilterType] = useState<string>('ALL');
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 });

  if (!graphData) {
    return <div className="p-8 text-center text-slate-400">Loading Dependency Graph...</div>;
  }

  // Pre-calculate node coordinates on a 800x600 canvas
  const nodePositions: Record<string, { x: number; y: number }> = {
    'rel-280': { x: 420, y: 80 },
    'AUTH-104': { x: 260, y: 220 },
    'PAY-209': { x: 540, y: 220 },
    'CORE-312': { x: 680, y: 360 },
    'QA-88': { x: 140, y: 340 },
    'comp-auth': { x: 220, y: 440 },
    'comp-pay': { x: 480, y: 440 },
    'usr-dev-a': { x: 80, y: 160 },
    'usr-dev-c': { x: 700, y: 160 },
    'ADR-014': { x: 300, y: 540 },
    'PR-42': { x: 100, y: 260 }
  };

  const handleMouseDown = (e: React.MouseEvent) => {
    setIsDragging(true);
    setDragStart({ x: e.clientX - pan.x, y: e.clientY - pan.y });
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!isDragging) return;
    setPan({ x: e.clientX - dragStart.x, y: e.clientY - dragStart.y });
  };

  const handleMouseUp = () => setIsDragging(false);

  const filteredNodes = graphData.nodes.filter(
    n => filterType === 'ALL' || n.type === filterType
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

  return (
    <div className="space-y-4">
      {/* Top Controller Bar */}
      <div className="p-4 bg-sentinel-900 border border-slate-800 rounded-xl flex flex-wrap items-center justify-between gap-4">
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

        <div className="flex items-center gap-3">
          {/* Filter */}
          <div className="flex items-center gap-1.5 text-xs">
            <span className="text-slate-400 font-mono text-[11px]">Filter:</span>
            <select
              value={filterType}
              onChange={e => setFilterType(e.target.value)}
              className="bg-slate-950 border border-slate-800 text-slate-200 text-xs rounded-lg px-2.5 py-1.5 focus:outline-none focus:border-cyan-500"
            >
              <option value="ALL">All Nodes</option>
              <option value="ISSUE">Jira Issues Only</option>
              <option value="COMPONENT">Components</option>
              <option value="DECISION">Decisions (ADR)</option>
              <option value="RELEASE">Releases</option>
            </select>
          </div>

          {/* Zoom Controls */}
          <div className="flex items-center gap-1 bg-slate-950 border border-slate-800 rounded-lg p-1">
            <button
              onClick={() => setZoom(z => Math.min(2, z + 0.15))}
              className="p-1 text-slate-400 hover:text-cyan-400 rounded transition-colors"
              title="Zoom In"
            >
              <ZoomIn className="w-4 h-4" />
            </button>
            <button
              onClick={() => setZoom(z => Math.max(0.5, z - 0.15))}
              className="p-1 text-slate-400 hover:text-cyan-400 rounded transition-colors"
              title="Zoom Out"
            >
              <ZoomOut className="w-4 h-4" />
            </button>
            <button
              onClick={() => { setZoom(1); setPan({ x: 0, y: 0 }); }}
              className="p-1 text-slate-400 hover:text-cyan-400 rounded transition-colors"
              title="Reset View"
            >
              <Maximize2 className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Main Canvas & Detail Drawer Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Interactive SVG Canvas (8 Cols) */}
        <div
          className="lg:col-span-8 bg-sentinel-950 border border-slate-800 rounded-xl relative overflow-hidden h-[620px] select-none cursor-grab active:cursor-grabbing"
          onMouseDown={handleMouseDown}
          onMouseMove={handleMouseMove}
          onMouseUp={handleMouseUp}
          onMouseLeave={handleMouseUp}
        >
          {/* Subtle Grid Background */}
          <svg className="absolute inset-0 w-full h-full opacity-15 pointer-events-none">
            <defs>
              <pattern id="grid" width="30" height="30" patternUnits="userSpaceOnUse">
                <path d="M 30 0 L 0 0 0 30" fill="none" stroke="#38BDF8" strokeWidth="0.5" />
              </pattern>
            </defs>
            <rect width="100%" height="100%" fill="url(#grid)" />
          </svg>

          {/* Canvas SVG */}
          <svg className="w-full h-full">
            <g transform={`translate(${pan.x}, ${pan.y}) scale(${zoom})`}>
              {/* Edges */}
              {graphData.edges.map(edge => {
                const s = nodePositions[edge.source] || { x: 300, y: 300 };
                const t = nodePositions[edge.target] || { x: 400, y: 400 };
                const isCritical = edge.isCritical;

                return (
                  <g key={edge.id}>
                    <line
                      x1={s.x}
                      y1={s.y}
                      x2={t.x}
                      y2={t.y}
                      stroke={isCritical ? '#F43F5E' : '#334155'}
                      strokeWidth={isCritical ? 2.5 : 1.5}
                      strokeDasharray={edge.type === 'GOVERNS' ? '4,4' : undefined}
                      className={isCritical ? 'animate-pulse' : ''}
                    />
                    {/* Edge Midpoint Label */}
                    <text
                      x={(s.x + t.x) / 2}
                      y={(s.y + t.y) / 2 - 4}
                      fill={isCritical ? '#F43F5E' : '#64748B'}
                      fontSize="9"
                      fontFamily="monospace"
                      textAnchor="middle"
                    >
                      {edge.label || edge.type}
                    </text>
                  </g>
                );
              })}

              {/* Nodes */}
              {filteredNodes.map(node => {
                const pos = nodePositions[node.id] || { x: 300, y: 300 };
                const isSelected = selectedNode?.id === node.id;
                const color = getNodeColor(node);

                return (
                  <g
                    key={node.id}
                    transform={`translate(${pos.x}, ${pos.y})`}
                    onClick={(e) => {
                      e.stopPropagation();
                      setSelectedNode(node);
                    }}
                    className="cursor-pointer group"
                  >
                    {/* Outer glow ring if selected */}
                    {isSelected && (
                      <circle
                        r="24"
                        fill="none"
                        stroke={color}
                        strokeWidth="2"
                        strokeDasharray="4,2"
                        className="animate-spin"
                        style={{ animationDuration: '8s' }}
                      />
                    )}

                    {/* Node circle */}
                    <circle
                      r="16"
                      fill="#0B1120"
                      stroke={color}
                      strokeWidth={isSelected ? 3 : 2}
                      className="group-hover:scale-110 transition-transform"
                    />

                    {/* Node Center Dot */}
                    <circle r="4" fill={color} />

                    {/* Node Label */}
                    <text
                      y="28"
                      fill="#E2E8F0"
                      fontSize="10"
                      fontFamily="monospace"
                      fontWeight="600"
                      textAnchor="middle"
                      className="pointer-events-none drop-shadow"
                    >
                      {node.id}
                    </text>

                    {/* Subtitle */}
                    <text
                      y="39"
                      fill="#94A3B8"
                      fontSize="8"
                      fontFamily="sans-serif"
                      textAnchor="middle"
                      className="pointer-events-none"
                    >
                      {node.type}
                    </text>
                  </g>
                );
              })}
            </g>
          </svg>

          {/* Legend Overlay */}
          <div className="absolute bottom-3 left-3 p-2.5 bg-slate-900/90 backdrop-blur border border-slate-800 rounded-lg text-[10px] font-mono space-y-1.5 pointer-events-none">
            <div className="font-semibold text-slate-300 uppercase tracking-wider">Node Legend</div>
            <div className="flex items-center gap-3">
              <span className="flex items-center gap-1 text-cyan-400"><span className="w-2 h-2 rounded-full bg-cyan-400" /> Release</span>
              <span className="flex items-center gap-1 text-rose-400"><span className="w-2 h-2 rounded-full bg-rose-400" /> Blocker Issue</span>
              <span className="flex items-center gap-1 text-emerald-400"><span className="w-2 h-2 rounded-full bg-emerald-400" /> Component</span>
              <span className="flex items-center gap-1 text-purple-400"><span className="w-2 h-2 rounded-full bg-purple-400" /> ADR</span>
            </div>
            <div className="text-rose-400 pt-1 border-t border-slate-800 flex items-center gap-1">
              <span className="w-3 h-0.5 bg-rose-500" /> Red Line: Critical Blocking Chain
            </div>
          </div>
        </div>

        {/* Right Inspection Drawer (4 Cols) */}
        <div className="lg:col-span-4 bg-sentinel-900 border border-slate-800 rounded-xl p-5 flex flex-col justify-between">
          {selectedNode ? (
            <div className="space-y-5">
              <div className="pb-3 border-b border-slate-800 space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-slate-800 text-cyan-300 uppercase">
                    {selectedNode.type}
                  </span>
                  <ProvenanceBadge source={selectedNode.source} />
                </div>
                <h3 className="text-base font-bold text-slate-100">{selectedNode.label}</h3>
                {selectedNode.status && (
                  <div className="text-xs font-mono text-amber-400">Status: {selectedNode.status}</div>
                )}
              </div>

              {/* Node Relationships */}
              <div className="space-y-2">
                <h4 className="text-xs font-mono uppercase text-slate-400">Connected Relationships</h4>
                <div className="space-y-2 text-xs">
                  {graphData.edges
                    .filter(e => e.source === selectedNode.id || e.target === selectedNode.id)
                    .map(e => (
                      <div
                        key={e.id}
                        className="p-2 bg-slate-950 border border-slate-800 rounded flex items-center justify-between"
                      >
                        <span className="font-mono text-slate-300">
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
