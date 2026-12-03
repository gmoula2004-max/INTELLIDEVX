import React, { useState, useMemo, useRef } from 'react';
import {
  ZoomIn,
  ZoomOut,
  Maximize2,
  Search,
  Layers,
  Database,
  Code2,
  ShieldAlert,
  TestTube,
  ListTodo,
  FileText,
  GitCommit,
  Info,
  ArrowRight,
  ArrowLeft,
  Sparkles
} from 'lucide-react';
import { TraceLink, ValidationStatus } from '../../types/traceability';

interface VisualDependencyGraphProps {
  projectId?: string;
  traceLinks: TraceLink[];
  orphanRequirements?: Array<{ id: string; text: string; type: string; reason?: string }>;
  orphanApis?: Array<{ id: string; name: string }>;
  orphanTables?: Array<{ id: string; name: string }>;
  orphanTestCases?: Array<{ id: string; name: string }>;
}

interface GraphNode {
  id: string;
  name: string;
  type: string;
  column: number;
  status: ValidationStatus;
  similarityScore?: number;
  raw?: unknown;
}

interface GraphEdge {
  id: string;
  sourceId: string;
  targetId: string;
  relationshipType: string;
  similarityScore: number;
  status: ValidationStatus;
  evidence?: string;
}

const COLUMN_ORDER = [
  'requirement',
  'architecture_component',
  'database_table',
  'api_endpoint',
  'security_threat',
  'test_case',
  'project_task',
  'srs_section'
];

const COLUMN_LABELS: Record<string, string> = {
  requirement: 'Requirements',
  architecture_component: 'Architecture',
  database_table: 'Database',
  api_endpoint: 'API Endpoints',
  security_threat: 'Security',
  test_case: 'QA Tests',
  project_task: 'Tasks',
  srs_section: 'SRS Sections'
};

export const VisualDependencyGraph: React.FC<VisualDependencyGraphProps> = ({
  traceLinks = [],
  orphanRequirements = [],
  orphanApis = [],
  orphanTables = [],
  orphanTestCases = []
}) => {
  const [zoom, setZoom] = useState<number>(1);
  const [pan, setPan] = useState<{ x: number; y: number }>({ x: 40, y: 40 });
  const [isDragging, setIsDragging] = useState<boolean>(false);
  const [dragStart, setDragStart] = useState<{ x: number; y: number }>({ x: 0, y: 0 });

  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);
  const [selectedEdgeId, setSelectedEdgeId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [viewMode, setViewMode] = useState<'forward' | 'reverse'>('forward');

  const [visibleColumns, setVisibleColumns] = useState<Record<string, boolean>>({
    requirement: true,
    architecture_component: true,
    database_table: true,
    api_endpoint: true,
    security_threat: true,
    test_case: true,
    project_task: true,
    srs_section: true
  });

  const svgRef = useRef<SVGSVGElement | null>(null);

  // 1. Build authoritative nodes & edges from persisted trace links
  const { nodes, edges, nodeMap } = useMemo(() => {
    const nMap = new Map<string, GraphNode>();
    const edgeList: GraphEdge[] = [];

    // Process all PostgreSQL trace links
    traceLinks.forEach((link) => {
      // Source node (Requirement)
      const srcId = link.source_artifact_id;
      if (!nMap.has(srcId)) {
        nMap.set(srcId, {
          id: srcId,
          name: link.source_artifact_name || srcId.slice(0, 8),
          type: 'requirement',
          column: 0,
          status: link.validation_status,
          similarityScore: link.similarity_score
        });
      }

      // Target node
      const tgtId = `${link.target_artifact_type}:${link.target_artifact_id}`;
      const colIndex = COLUMN_ORDER.indexOf(link.target_artifact_type);
      if (!nMap.has(tgtId)) {
        nMap.set(tgtId, {
          id: tgtId,
          name: link.target_artifact_name || link.target_artifact_id,
          type: link.target_artifact_type,
          column: colIndex >= 0 ? colIndex : 1,
          status: link.validation_status,
          similarityScore: link.similarity_score
        });
      }

      edgeList.push({
        id: link.id,
        sourceId: srcId,
        targetId: tgtId,
        relationshipType: link.relationship_type,
        similarityScore: link.similarity_score,
        status: link.validation_status,
        evidence: link.evidence
      });
    });

    // Add orphan requirements
    orphanRequirements.forEach((req) => {
      if (!nMap.has(req.id)) {
        nMap.set(req.id, {
          id: req.id,
          name: req.text.slice(0, 40) + '...',
          type: 'requirement',
          column: 0,
          status: 'ORPHAN'
        });
      }
    });

    // Add orphan APIs
    orphanApis.forEach((api) => {
      const id = `api_endpoint:${api.id}`;
      if (!nMap.has(id)) {
        nMap.set(id, {
          id,
          name: api.name,
          type: 'api_endpoint',
          column: COLUMN_ORDER.indexOf('api_endpoint'),
          status: 'ORPHAN'
        });
      }
    });

    // Add orphan Tables
    orphanTables.forEach((tbl) => {
      const id = `database_table:${tbl.id}`;
      if (!nMap.has(id)) {
        nMap.set(id, {
          id,
          name: tbl.name,
          type: 'database_table',
          column: COLUMN_ORDER.indexOf('database_table'),
          status: 'ORPHAN'
        });
      }
    });

    // Add orphan Test Cases
    orphanTestCases.forEach((tc) => {
      const id = `test_case:${tc.id}`;
      if (!nMap.has(id)) {
        nMap.set(id, {
          id,
          name: tc.name,
          type: 'test_case',
          column: COLUMN_ORDER.indexOf('test_case'),
          status: 'ORPHAN'
        });
      }
    });

    return {
      nodes: Array.from(nMap.values()),
      edges: edgeList,
      nodeMap: nMap
    };
  }, [traceLinks, orphanRequirements, orphanApis, orphanTables, orphanTestCases]);

  // 2. Filter nodes and compute layout coordinates
  const { filteredNodes, filteredEdges, nodeCoordinates } = useMemo(() => {
    // Filter by type visibility and status
    const fNodes = nodes.filter((n) => {
      if (!visibleColumns[n.type]) return false;
      if (statusFilter !== 'ALL' && n.status !== statusFilter) return false;
      if (searchQuery) {
        return n.name.toLowerCase().includes(searchQuery.toLowerCase());
      }
      return true;
    });

    const activeNodeIds = new Set(fNodes.map((n) => n.id));

    // Filter edges connecting visible nodes
    const fEdges = edges.filter((e) => {
      if (!activeNodeIds.has(e.sourceId) || !activeNodeIds.has(e.targetId)) return false;
      if (statusFilter !== 'ALL' && e.status !== statusFilter) return false;
      return true;
    });

    // Group nodes by column for layout
    const cols: Record<number, GraphNode[]> = {};
    COLUMN_ORDER.forEach((_, idx) => {
      cols[idx] = [];
    });

    fNodes.forEach((n) => {
      if (!cols[n.column]) cols[n.column] = [];
      cols[n.column].push(n);
    });

    const coords = new Map<string, { x: number; y: number; width: number; height: number }>();
    const colWidth = 260;
    const colSpacing = 90;
    const nodeHeight = 54;
    const nodeSpacing = 20;

    let activeColIndex = 0;
    COLUMN_ORDER.forEach((colKey, origColIdx) => {
      if (!visibleColumns[colKey]) return;
      const columnNodes = cols[origColIdx] || [];
      const x = 50 + activeColIndex * (colWidth + colSpacing);

      columnNodes.forEach((node, rowIdx) => {
        const y = 80 + rowIdx * (nodeHeight + nodeSpacing);
        coords.set(node.id, { x, y, width: colWidth, height: nodeHeight });
      });

      activeColIndex++;
    });

    return {
      filteredNodes: fNodes,
      filteredEdges: fEdges,
      nodeCoordinates: coords
    };
  }, [nodes, edges, visibleColumns, statusFilter, searchQuery]);

  // Handle Canvas Dragging / Panning
  const handleMouseDown = (e: React.MouseEvent) => {
    if (e.button !== 0) return;
    setIsDragging(true);
    setDragStart({ x: e.clientX - pan.x, y: e.clientY - pan.y });
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!isDragging) return;
    setPan({
      x: e.clientX - dragStart.x,
      y: e.clientY - dragStart.y
    });
  };

  const handleMouseUp = () => {
    setIsDragging(false);
  };

  // Connected highlights
  const connectedNodeIds = useMemo(() => {
    if (!selectedNodeId) return null;
    const set = new Set<string>();
    set.add(selectedNodeId);

    filteredEdges.forEach((e) => {
      if (e.sourceId === selectedNodeId) set.add(e.targetId);
      if (e.targetId === selectedNodeId) set.add(e.sourceId);
    });

    return set;
  }, [selectedNodeId, filteredEdges]);

  // Node and Edge color tokens
  const getStatusColor = (status: ValidationStatus) => {
    switch (status) {
      case 'VALID':
        return '#10B981'; // emerald-500
      case 'WARNING':
        return '#F59E0B'; // amber-500
      case 'ERROR':
        return '#F43F5E'; // rose-500
      case 'ORPHAN':
        return '#8B5CF6'; // purple-500
      default:
        return '#64748B'; // slate-500
    }
  };

  const getTypeIcon = (type: string) => {
    switch (type) {
      case 'requirement':
        return <GitCommit className="w-3.5 h-3.5 text-sky-400" />;
      case 'architecture_component':
        return <Layers className="w-3.5 h-3.5 text-purple-400" />;
      case 'database_table':
        return <Database className="w-3.5 h-3.5 text-emerald-400" />;
      case 'api_endpoint':
        return <Code2 className="w-3.5 h-3.5 text-cyan-400" />;
      case 'security_threat':
        return <ShieldAlert className="w-3.5 h-3.5 text-rose-400" />;
      case 'test_case':
        return <TestTube className="w-3.5 h-3.5 text-amber-400" />;
      case 'project_task':
        return <ListTodo className="w-3.5 h-3.5 text-indigo-400" />;
      case 'srs_section':
        return <FileText className="w-3.5 h-3.5 text-teal-400" />;
      default:
        return <Sparkles className="w-3.5 h-3.5 text-neutral-400" />;
    }
  };

  const selectedNode = selectedNodeId ? nodeMap.get(selectedNodeId) : null;
  const selectedEdge = selectedEdgeId ? edges.find((e) => e.id === selectedEdgeId) : null;

  return (
    <div className="bg-white border border-slate-200/90 rounded-2xl overflow-hidden flex flex-col relative h-[680px] shadow-xs">
      {/* Top Toolbar */}
      <div className="p-3.5 bg-slate-50/90 border-b border-slate-200 flex items-center justify-between gap-4 flex-wrap z-10">
        <div className="flex items-center gap-2">
          <span className="text-xs font-mono font-bold text-slate-900 uppercase flex items-center gap-1.5">
            <Layers className="w-4 h-4 text-sky-600" />
            Visual Traceability Graph
          </span>
          <span className="text-[11px] font-mono px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 font-semibold">
            {filteredNodes.length} Nodes • {filteredEdges.length} Relations
          </span>
        </div>

        {/* View Mode & Filters */}
        <div className="flex items-center gap-2 flex-wrap">
          {/* View mode toggle */}
          <div className="flex items-center rounded-xl bg-slate-200/70 border border-slate-200 p-0.5 text-xs font-mono">
            <button
              onClick={() => setViewMode('forward')}
              className={`px-2.5 py-1 rounded-lg transition-all cursor-pointer flex items-center gap-1 ${
                viewMode === 'forward' ? 'bg-white text-slate-900 font-bold shadow-xs' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <ArrowRight className="w-3 h-3" /> Req-Centered
            </button>
            <button
              onClick={() => setViewMode('reverse')}
              className={`px-2.5 py-1 rounded-lg transition-all cursor-pointer flex items-center gap-1 ${
                viewMode === 'reverse' ? 'bg-white text-slate-900 font-bold shadow-xs' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <ArrowLeft className="w-3 h-3" /> Artifact-Reverse
            </button>
          </div>

          {/* Status Filter */}
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="bg-white text-slate-700 text-xs font-mono px-2.5 py-1 rounded-lg border border-slate-200 shadow-xs focus:outline-hidden"
          >
            <option value="ALL">Status: All</option>
            <option value="VALID">Valid Only</option>
            <option value="WARNING">Warnings Only</option>
            <option value="ERROR">Errors Only</option>
            <option value="ORPHAN">Orphans Only</option>
          </select>

          {/* Search box */}
          <div className="relative">
            <Search className="w-3 h-3 text-slate-400 absolute left-2.5 top-2" />
            <input
              type="text"
              placeholder="Search graph..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="bg-white text-slate-800 text-xs font-mono pl-7 pr-2.5 py-1 rounded-lg border border-slate-200 placeholder-slate-400 shadow-xs focus:border-sky-500 focus:outline-hidden w-36"
            />
          </div>

          {/* Zoom controls */}
          <div className="flex items-center gap-1 bg-slate-100 border border-slate-200 rounded-lg p-0.5">
            <button
              onClick={() => setZoom((z) => Math.max(0.4, z - 0.15))}
              className="p-1 hover:bg-white rounded text-slate-600 hover:text-slate-900 cursor-pointer transition-colors"
              title="Zoom out"
            >
              <ZoomOut className="w-3.5 h-3.5" />
            </button>
            <span className="text-[11px] font-mono text-slate-600 px-1 font-semibold">{Math.round(zoom * 100)}%</span>
            <button
              onClick={() => setZoom((z) => Math.min(2.0, z + 0.15))}
              className="p-1 hover:bg-white rounded text-slate-600 hover:text-slate-900 cursor-pointer transition-colors"
              title="Zoom in"
            >
              <ZoomIn className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={() => {
                setZoom(1);
                setPan({ x: 40, y: 40 });
              }}
              className="p-1 hover:bg-white rounded text-slate-600 hover:text-slate-900 cursor-pointer transition-colors"
              title="Reset View"
            >
              <Maximize2 className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* Artifact Column Toggles */}
      <div className="px-4 py-2 bg-slate-50/50 border-b border-slate-100 flex items-center gap-3 overflow-x-auto text-[11px] font-mono text-slate-600 z-10">
        <span className="text-slate-400 uppercase font-bold">Columns:</span>
        {COLUMN_ORDER.map((colKey) => (
          <label key={colKey} className="flex items-center gap-1.5 cursor-pointer hover:text-slate-900">
            <input
              type="checkbox"
              checked={visibleColumns[colKey]}
              onChange={(e) =>
                setVisibleColumns((prev) => ({ ...prev, [colKey]: e.target.checked }))
              }
              className="rounded bg-white border-slate-300 text-sky-600 focus:ring-0"
            />
            {COLUMN_LABELS[colKey]}
          </label>
        ))}
      </div>

      {/* Main Graph Canvas */}
      <div
        className="flex-1 w-full h-full cursor-grab active:cursor-grabbing overflow-hidden relative bg-[#FAF9FC]"
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
      >
        <svg
          ref={svgRef}
          className="w-full h-full select-none"
          style={{
            backgroundImage: 'radial-gradient(#CBD5E1 1.2px, transparent 1.2px)',
            backgroundSize: '24px 24px'
          }}
        >
          <g transform={`translate(${pan.x}, ${pan.y}) scale(${zoom})`}>
            {/* 1. Draw Column Background Headers */}
            {COLUMN_ORDER.map((colKey) => {
              if (!visibleColumns[colKey]) return null;
              // Find x of first node in this column
              const sampleNode = filteredNodes.find((n) => n.type === colKey);
              if (!sampleNode) return null;
              const pos = nodeCoordinates.get(sampleNode.id);
              if (!pos) return null;

              return (
                <g key={`header-${colKey}`}>
                  <rect
                    x={pos.x - 10}
                    y={25}
                    width={pos.width + 20}
                    height={32}
                    rx={8}
                    fill="#F1F5F9"
                    stroke="#E2E8F0"
                  />
                  <text
                    x={pos.x + pos.width / 2}
                    y={46}
                    textAnchor="middle"
                    fill="#475569"
                    fontFamily="monospace"
                    fontSize={11}
                    fontWeight="bold"
                  >
                    {COLUMN_LABELS[colKey].toUpperCase()}
                  </text>
                </g>
              );
            })}

            {/* 2. Draw Edges */}
            {filteredEdges.map((edge) => {
              const srcPos = nodeCoordinates.get(edge.sourceId);
              const tgtPos = nodeCoordinates.get(edge.targetId);
              if (!srcPos || !tgtPos) return null;

              const isSelected = selectedEdgeId === edge.id;
              const isHighlighted =
                connectedNodeIds &&
                (edge.sourceId === selectedNodeId || edge.targetId === selectedNodeId);
              const isDimmed =
                (selectedNodeId && !isHighlighted) || (selectedEdgeId && !isSelected);

              // Bezier coordinates: start from right of src, end on left of tgt
              const x1 = srcPos.x + srcPos.width;
              const y1 = srcPos.y + srcPos.height / 2;
              const x2 = tgtPos.x;
              const y2 = tgtPos.y + tgtPos.height / 2;
              const dx = Math.abs(x2 - x1) * 0.5;
              const pathData = `M ${x1} ${y1} C ${x1 + dx} ${y1}, ${x2 - dx} ${y2}, ${x2} ${y2}`;

              const strokeColor = getStatusColor(edge.status);

              return (
                <g key={edge.id}>
                  {/* Invisible wider path for easy clicking */}
                  <path
                    d={pathData}
                    fill="none"
                    stroke="transparent"
                    strokeWidth={14}
                    className="cursor-pointer"
                    onClick={(e) => {
                      e.stopPropagation();
                      setSelectedEdgeId(edge.id);
                      setSelectedNodeId(null);
                    }}
                  />
                  <path
                    d={pathData}
                    fill="none"
                    stroke={strokeColor}
                    strokeWidth={isSelected ? 3 : isHighlighted ? 2.5 : 1.5}
                    strokeOpacity={isDimmed ? 0.15 : isSelected || isHighlighted ? 1 : 0.6}
                    strokeDasharray={edge.status === 'WARNING' ? '4 3' : 'none'}
                    className="transition-all pointer-events-none"
                  />
                  {/* Small similarity badge in center of edge if selected or highlighted */}
                  {(isSelected || isHighlighted) && (
                    <g transform={`translate(${(x1 + x2) / 2}, ${(y1 + y2) / 2 - 8})`}>
                      <rect
                        x={-24}
                        y={-9}
                        width={48}
                        height={18}
                        rx={4}
                        fill="#FFFFFF"
                        stroke={strokeColor}
                        strokeWidth={1}
                      />
                      <text
                        x={0}
                        y={4}
                        textAnchor="middle"
                        fill="#0F172A"
                        fontFamily="monospace"
                        fontSize={9}
                        fontWeight="bold"
                      >
                        {Math.round(edge.similarityScore * 100)}%
                      </text>
                    </g>
                  )}
                </g>
              );
            })}

            {/* 3. Draw Nodes */}
            {filteredNodes.map((node) => {
              const pos = nodeCoordinates.get(node.id);
              if (!pos) return null;

              const isSelected = selectedNodeId === node.id;
              const isConnected = connectedNodeIds ? connectedNodeIds.has(node.id) : false;
              const isDimmed = selectedNodeId ? !isConnected : false;
              const strokeColor = getStatusColor(node.status);

              return (
                <g
                  key={node.id}
                  transform={`translate(${pos.x}, ${pos.y})`}
                  className="cursor-pointer"
                  onClick={(e) => {
                    e.stopPropagation();
                    setSelectedNodeId(node.id);
                    setSelectedEdgeId(null);
                  }}
                >
                  <rect
                    width={pos.width}
                    height={pos.height}
                    rx={10}
                    fill={isSelected ? '#F8FAFC' : '#FFFFFF'}
                    stroke={isSelected ? '#0284C7' : strokeColor}
                    strokeWidth={isSelected ? 2 : 1}
                    strokeOpacity={isDimmed ? 0.25 : 1}
                    className="transition-all hover:fill-slate-50 filter drop-shadow-xs"
                  />

                  {/* Left status color strip */}
                  <rect
                    x={0}
                    y={0}
                    width={5}
                    height={pos.height}
                    rx={2}
                    fill={strokeColor}
                    fillOpacity={isDimmed ? 0.3 : 1}
                  />

                  {/* Node Title & Type text */}
                  <text
                    x={16}
                    y={22}
                    fill={isDimmed ? '#94A3B8' : '#0F172A'}
                    fontFamily="monospace"
                    fontSize={11}
                    fontWeight="bold"
                  >
                    {node.name.length > 24 ? node.name.slice(0, 24) + '...' : node.name}
                  </text>

                  <text
                    x={16}
                    y={40}
                    fill={isDimmed ? '#CBD5E1' : '#64748B'}
                    fontFamily="monospace"
                    fontSize={9}
                  >
                    {node.type.replace('_', ' ').toUpperCase()} • {node.status}
                  </text>

                  {/* Similarity Badge if available */}
                  {node.similarityScore !== undefined && (
                    <text
                      x={pos.width - 12}
                      y={22}
                      textAnchor="end"
                      fill={strokeColor}
                      fontFamily="monospace"
                      fontSize={10}
                      fontWeight="bold"
                    >
                      {Math.round(node.similarityScore * 100)}%
                    </text>
                  )}
                </g>
              );
            })}
          </g>
        </svg>

        {/* Floating Inspector Panel for Selected Node */}
        {selectedNode && (
          <div className="absolute right-4 bottom-4 w-80 bg-white/95 border border-slate-200/90 rounded-2xl p-4 shadow-xl backdrop-blur-md space-y-3 z-20 text-slate-800">
            <div className="flex items-center justify-between border-b border-slate-200 pb-2">
              <div className="flex items-center gap-2">
                {getTypeIcon(selectedNode.type)}
                <span className="text-xs font-bold text-slate-900 font-mono">{selectedNode.type.toUpperCase()}</span>
              </div>
              <button
                onClick={() => setSelectedNodeId(null)}
                className="text-slate-400 hover:text-slate-700 text-xs cursor-pointer p-1"
              >
                ✕
              </button>
            </div>

            <div>
              <span className="text-[10px] text-slate-400 font-mono block uppercase font-semibold">IDENTIFIER</span>
              <p className="text-xs font-mono text-slate-900 break-all font-semibold">{selectedNode.name}</p>
            </div>

            <div className="flex items-center justify-between text-xs font-mono pt-1">
              <span className="text-slate-500">Status:</span>
              <span
                className="px-2 py-0.5 rounded text-[10px] font-bold"
                style={{
                  backgroundColor: `${getStatusColor(selectedNode.status)}15`,
                  color: getStatusColor(selectedNode.status)
                }}
              >
                {selectedNode.status}
              </span>
            </div>

            {selectedNode.similarityScore !== undefined && (
              <div className="flex items-center justify-between text-xs font-mono">
                <span className="text-slate-500">Semantic Similarity:</span>
                <span className="text-emerald-600 font-bold">{Math.round(selectedNode.similarityScore * 100)}%</span>
              </div>
            )}

            <div className="pt-2 border-t border-slate-200 text-[11px] font-mono text-slate-500">
              <span>Linked Relationships: {connectedNodeIds ? connectedNodeIds.size - 1 : 0}</span>
            </div>
          </div>
        )}

        {/* Floating Inspector Panel for Selected Edge */}
        {selectedEdge && (
          <div className="absolute right-4 bottom-4 w-80 bg-white/95 border border-slate-200/90 rounded-2xl p-4 shadow-xl backdrop-blur-md space-y-3 z-20 text-slate-800">
            <div className="flex items-center justify-between border-b border-slate-200 pb-2">
              <span className="text-xs font-bold text-slate-900 font-mono flex items-center gap-1.5">
                <Info className="w-3.5 h-3.5 text-sky-600" />
                RELATIONSHIP EVIDENCE
              </span>
              <button
                onClick={() => setSelectedEdgeId(null)}
                className="text-slate-400 hover:text-slate-700 text-xs cursor-pointer p-1"
              >
                ✕
              </button>
            </div>

            <div className="space-y-1.5 text-xs font-mono">
              <div className="flex justify-between">
                <span className="text-slate-500">Relationship:</span>
                <span className="text-sky-700 uppercase font-bold">{selectedEdge.relationshipType}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Similarity Score:</span>
                <span className="text-emerald-600 font-bold">{(selectedEdge.similarityScore * 100).toFixed(1)}%</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Validation:</span>
                <span
                  style={{ color: getStatusColor(selectedEdge.status) }}
                  className="font-bold"
                >
                  {selectedEdge.status}
                </span>
              </div>
            </div>

            {selectedEdge.evidence && (
              <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-200 text-[11px] font-mono text-slate-700 leading-relaxed">
                {selectedEdge.evidence}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
