import React, { useState, useMemo, useRef, useEffect, useCallback } from 'react';
import { NovaDatabaseSchema, DatabaseEntity } from '../../types';
import {
  KeyRound,
  Link as LinkIcon,
  ZoomIn,
  ZoomOut,
  Maximize2,
  RotateCcw,
  LayoutGrid,
  Layers,
  Database,
  X,
  Play,
  ArrowRight,
  ChevronRight
} from 'lucide-react';

interface ERDiagramProps {
  schema: NovaDatabaseSchema;
  onRunNova?: () => void;
  isGenerating?: boolean;
}

interface TablePosition {
  x: number;
  y: number;
}

interface NormalizedRelationship {
  id: string;
  sourceTable: string;
  targetTable: string;
  cardinality: '1:1' | '1:N' | 'N:1' | 'N:M';
  foreignKey: string;
  isDerived: boolean;
}

const CARD_WIDTH = 290;
const COL_HEIGHT = 26;
const CARD_HEADER_HEIGHT = 44;
const CARD_FOOTER_HEIGHT = 28;

function getCardHeight(attrCount: number): number {
  return CARD_HEADER_HEIGHT + Math.max(1, attrCount) * COL_HEIGHT + CARD_FOOTER_HEIGHT;
}

export const ERDiagram: React.FC<ERDiagramProps> = ({
  schema,
  onRunNova,
  isGenerating = false
}) => {
  const viewportRef = useRef<HTMLDivElement>(null);

  const [scale, setScale] = useState(1);
  const [isPanning, setIsPanning] = useState(false);
  const [panStart, setPanStart] = useState({ x: 0, y: 0, scrollLeft: 0, scrollTop: 0 });

  const [selectedTable, setSelectedTable] = useState<DatabaseEntity | null>(null);
  const [hoveredTableId, setHoveredTableId] = useState<string | null>(null);
  const [hoveredRelId, setHoveredRelId] = useState<string | null>(null);

  const [layoutMode, setLayoutMode] = useState<'layered' | 'grid'>('layered');

  // Dragging individual tables
  const [positions, setPositions] = useState<Record<string, TablePosition>>({});
  const [draggingTableId, setDraggingTableId] = useState<string | null>(null);
  const [dragOffset, setDragOffset] = useState({ x: 0, y: 0 });

  const entities = useMemo(() => schema?.entities || [], [schema?.entities]);

  // Normalize relationships from schema.relationships and table foreign_keys
  const normalizedRelationships = useMemo<NormalizedRelationship[]>(() => {
    const rels: NormalizedRelationship[] = [];
    const seen = new Set<string>();

    // 1. Explicit relationships from backend
    (schema?.relationships || []).forEach((r, idx) => {
      if (!r.sourceEntity || !r.targetEntity) return;
      const key = `${r.sourceEntity}->${r.targetEntity}-${r.foreignKey || ''}`;
      seen.add(key);

      let card: '1:1' | '1:N' | 'N:1' | 'N:M';
      const rawType = (r.type || '').toUpperCase();
      if (rawType.includes('1:1') || rawType.includes('ONE_TO_ONE')) card = '1:1';
      else if (rawType.includes('N:M') || rawType.includes('MANY_TO_MANY')) card = 'N:M';
      else if (rawType.includes('N:1')) card = 'N:1';
      else card = '1:N';

      rels.push({
        id: r.id || `rel-${idx + 1}`,
        sourceTable: r.sourceEntity,
        targetTable: r.targetEntity,
        cardinality: card,
        foreignKey: r.foreignKey || 'fk_column',
        isDerived: false
      });
    });

    // 2. Infer any additional FK relationships from table attributes
    entities.forEach((entity) => {
      entity.attributes.forEach((attr) => {
        if (attr.isForeign && attr.references) {
          const [refTable] = attr.references.split('.');
          if (refTable && refTable !== entity.tableName) {
            const key = `${refTable}->${entity.tableName}-${attr.name}`;
            if (!seen.has(key)) {
              seen.add(key);
              rels.push({
                id: `derived-rel-${entity.tableName}-${attr.name}`,
                sourceTable: refTable,
                targetTable: entity.tableName,
                cardinality: '1:N',
                foreignKey: attr.name,
                isDerived: true
              });
            }
          }
        }
      });
    });

    return rels;
  }, [schema, entities]);

  // Automatic Layout Calculator (Sugiyama-style DAG layer assignment)
  const computeAutomaticLayout = useCallback(() => {
    if (entities.length === 0) return {};

    const tableNames = new Set(entities.map((e) => e.tableName));
    const newPositions: Record<string, TablePosition> = {};

    if (layoutMode === 'grid') {
      const cols = Math.ceil(Math.sqrt(entities.length)) || 2;
      const xGap = 60;
      const yGap = 50;

      entities.forEach((entity, index) => {
        const col = index % cols;
        const row = Math.floor(index / cols);
        newPositions[entity.tableName] = {
          x: 40 + col * (CARD_WIDTH + xGap),
          y: 40 + row * (getCardHeight(entity.attributes.length) + yGap)
        };
      });
      return newPositions;
    }

    // Layered / Hierarchical Layout
    const parentsOf: Record<string, string[]> = {};
    const childrenOf: Record<string, string[]> = {};

    entities.forEach((e) => {
      parentsOf[e.tableName] = [];
      childrenOf[e.tableName] = [];
    });

    normalizedRelationships.forEach((rel) => {
      if (tableNames.has(rel.sourceTable) && tableNames.has(rel.targetTable)) {
        if (!childrenOf[rel.sourceTable].includes(rel.targetTable)) {
          childrenOf[rel.sourceTable].push(rel.targetTable);
        }
        if (!parentsOf[rel.targetTable].includes(rel.sourceTable)) {
          parentsOf[rel.targetTable].push(rel.sourceTable);
        }
      }
    });

    // Compute topological depth for each entity
    const depth: Record<string, number> = {};
    const getDepth = (name: string, visited: Set<string> = new Set()): number => {
      if (depth[name] !== undefined) return depth[name];
      if (visited.has(name)) return 0;
      visited.add(name);

      const parents = parentsOf[name] || [];
      if (parents.length === 0) {
        depth[name] = 0;
        return 0;
      }

      let maxParentDepth = 0;
      parents.forEach((p) => {
        maxParentDepth = Math.max(maxParentDepth, getDepth(p, new Set(visited)));
      });

      const d = maxParentDepth + 1;
      depth[name] = d;
      return d;
    };

    entities.forEach((e) => {
      getDepth(e.tableName);
    });

    // Group tables by layer
    const layers: Record<number, DatabaseEntity[]> = {};
    entities.forEach((e) => {
      const d = depth[e.tableName] || 0;
      if (!layers[d]) layers[d] = [];
      layers[d].push(e);
    });

    const layerKeys = Object.keys(layers)
      .map(Number)
      .sort((a, b) => a - b);

    // Compute (x, y) coordinates starting from positive top-left
    let currentY = 40;
    const horizontalGap = 70;
    const verticalGap = 70;

    layerKeys.forEach((layerIdx) => {
      const layerTables = layers[layerIdx];
      let maxHeightInLayer = 0;

      layerTables.forEach((t, i) => {
        const height = getCardHeight(t.attributes.length);
        if (height > maxHeightInLayer) maxHeightInLayer = height;

        newPositions[t.tableName] = {
          x: 40 + i * (CARD_WIDTH + horizontalGap),
          y: currentY
        };
      });

      currentY += maxHeightInLayer + verticalGap;
    });

    return newPositions;
  }, [entities, normalizedRelationships, layoutMode]);

  // Recalculate positions on schema or layout mode change
  useEffect(() => {
    const t = setTimeout(() => {
      setPositions(computeAutomaticLayout());
    }, 0);
    return () => clearTimeout(t);
  }, [computeAutomaticLayout]);

  // Dynamic Content & Canvas Dimensions calculation
  const canvasDimensions = useMemo(() => {
    let maxTableRight = 800;
    let maxTableBottom = 600;

    entities.forEach((e) => {
      const p = positions[e.tableName];
      if (p) {
        const h = getCardHeight(e.attributes.length);
        maxTableRight = Math.max(maxTableRight, p.x + CARD_WIDTH + 80);
        maxTableBottom = Math.max(maxTableBottom, p.y + h + 80);
      }
    });

    const unscaledWidth = maxTableRight;
    const unscaledHeight = maxTableBottom;
    const width = Math.max(unscaledWidth * scale, 900);
    const height = Math.max(unscaledHeight * scale, 600);

    return {
      unscaledWidth,
      unscaledHeight,
      width,
      height
    };
  }, [entities, positions, scale]);

  // Canvas Mouse Pan Handlers
  const handleViewportMouseDown = (e: React.MouseEvent) => {
    if (
      (e.target as HTMLElement).closest('.er-card') ||
      (e.target as HTMLElement).closest('.er-control') ||
      (e.target as HTMLElement).closest('.er-inspector')
    ) {
      return;
    }
    setIsPanning(true);
    if (viewportRef.current) {
      setPanStart({
        x: e.clientX,
        y: e.clientY,
        scrollLeft: viewportRef.current.scrollLeft,
        scrollTop: viewportRef.current.scrollTop
      });
    }
  };

  const handleViewportMouseMove = (e: React.MouseEvent) => {
    if (draggingTableId && viewportRef.current) {
      // Precise card dragging in unscaled canvas coordinate space
      const rect = viewportRef.current.getBoundingClientRect();
      const canvasMouseX = (e.clientX - rect.left + viewportRef.current.scrollLeft) / scale;
      const canvasMouseY = (e.clientY - rect.top + viewportRef.current.scrollTop) / scale;

      setPositions((prev) => ({
        ...prev,
        [draggingTableId]: {
          x: Math.max(20, canvasMouseX - dragOffset.x),
          y: Math.max(20, canvasMouseY - dragOffset.y)
        }
      }));
    } else if (isPanning && viewportRef.current) {
      // Canvas pan via mouse drag
      const dx = e.clientX - panStart.x;
      const dy = e.clientY - panStart.y;
      viewportRef.current.scrollLeft = panStart.scrollLeft - dx;
      viewportRef.current.scrollTop = panStart.scrollTop - dy;
    }
  };

  const handleViewportMouseUp = () => {
    setIsPanning(false);
    setDraggingTableId(null);
  };

  // Wheel zoom when Ctrl/Cmd is pressed; otherwise allow native scroll
  const handleWheel = (e: React.WheelEvent) => {
    if (e.ctrlKey || e.metaKey) {
      e.preventDefault();
      const delta = e.deltaY > 0 ? -0.1 : 0.1;
      setScale((s) => Math.min(1.8, Math.max(0.4, Number((s + delta).toFixed(2)))));
    }
  };

  // Zoom controls
  const handleZoomIn = () => setScale((s) => Math.min(1.8, Number((s + 0.15).toFixed(2))));
  const handleZoomOut = () => setScale((s) => Math.max(0.4, Number((s - 0.15).toFixed(2))));

  const handleResetView = () => {
    setScale(1);
    setPositions(computeAutomaticLayout());
    if (viewportRef.current) {
      viewportRef.current.scrollTop = 0;
      viewportRef.current.scrollLeft = 0;
    }
  };

  // Fit to Screen accounts for the ENTIRE bounding box of all tables
  const handleFitToScreen = () => {
    if (!viewportRef.current || entities.length === 0) return;
    const viewport = viewportRef.current;
    const vpWidth = viewport.clientWidth;
    const vpHeight = viewport.clientHeight;

    let minX = Infinity;
    let maxX = -Infinity;
    let minY = Infinity;
    let maxY = -Infinity;

    entities.forEach((e) => {
      const p = positions[e.tableName];
      if (p) {
        const h = getCardHeight(e.attributes.length);
        minX = Math.min(minX, p.x);
        maxX = Math.max(maxX, p.x + CARD_WIDTH);
        minY = Math.min(minY, p.y);
        maxY = Math.max(maxY, p.y + h);
      }
    });

    if (minX === Infinity || minY === Infinity) return;

    const contentWidth = maxX - minX + 80;
    const contentHeight = maxY - minY + 80;

    const scaleX = (vpWidth - 60) / contentWidth;
    const scaleY = (vpHeight - 60) / contentHeight;
    const nextScale = Math.min(1.15, Math.max(0.45, Math.min(scaleX, scaleY)));

    setScale(Number(nextScale.toFixed(2)));

    setTimeout(() => {
      if (viewportRef.current) {
        const scaledW = contentWidth * nextScale;
        const scaledH = contentHeight * nextScale;
        viewportRef.current.scrollLeft = Math.max(0, minX * nextScale - Math.max(0, (vpWidth - scaledW) / 2));
        viewportRef.current.scrollTop = Math.max(0, minY * nextScale - Math.max(0, (vpHeight - scaledH) / 2));
      }
    }, 40);
  };

  // Empty State Check
  if (!schema || entities.length === 0) {
    return (
      <div className="bg-white border border-slate-200/80 rounded-2xl p-12 text-center space-y-4 font-mono shadow-sm">
        <div className="w-14 h-14 rounded-2xl mx-auto flex items-center justify-center bg-orange-50 border border-orange-200 text-orange-600 shadow-sm">
          <Database className="w-6 h-6" />
        </div>
        <h3 className="text-lg font-bold text-slate-900">Database Schema Not Generated Yet</h3>
        <p className="text-xs text-slate-500 max-w-md mx-auto leading-relaxed">
          Execute Nova to model domain entities, primary and foreign key constraints, and compile PostgreSQL 18 DDL migration scripts.
        </p>
        {onRunNova && (
          <button
            onClick={onRunNova}
            disabled={isGenerating}
            className="px-5 py-2.5 rounded-xl bg-orange-500 text-white font-mono text-xs font-bold hover:bg-orange-600 transition-all inline-flex items-center gap-2 cursor-pointer shadow-md disabled:opacity-50"
          >
            <Play className="w-4 h-4 fill-current" />
            {isGenerating ? 'Engineering Schema...' : 'Run Nova Agent'}
          </button>
        )}
      </div>
    );
  }

  // Calculate SVG connector lines between tables
  const connectorPaths = normalizedRelationships.map((rel) => {
    const srcPos = positions[rel.sourceTable];
    const tgtPos = positions[rel.targetTable];
    const srcEntity = entities.find((e) => e.tableName === rel.sourceTable);
    const tgtEntity = entities.find((e) => e.tableName === rel.targetTable);

    if (!srcPos || !tgtPos || !srcEntity || !tgtEntity) return null;

    const srcHeight = getCardHeight(srcEntity.attributes.length);
    const tgtHeight = getCardHeight(tgtEntity.attributes.length);

    // Determine anchors based on relative positions
    let x1 = srcPos.x + CARD_WIDTH / 2;
    let y1 = srcPos.y + srcHeight;
    let x2 = tgtPos.x + CARD_WIDTH / 2;
    let y2 = tgtPos.y;

    const dx = tgtPos.x - srcPos.x;
    const dy = tgtPos.y - srcPos.y;

    // If source is below target
    if (dy < -60) {
      y1 = srcPos.y;
      y2 = tgtPos.y + tgtHeight;
    } else if (Math.abs(dy) <= 60) {
      // Side-by-side
      if (dx > 0) {
        x1 = srcPos.x + CARD_WIDTH;
        y1 = srcPos.y + srcHeight / 2;
        x2 = tgtPos.x;
        y2 = tgtPos.y + tgtHeight / 2;
      } else {
        x1 = srcPos.x;
        y1 = srcPos.y + srcHeight / 2;
        x2 = tgtPos.x + CARD_WIDTH;
        y2 = tgtPos.y + tgtHeight / 2;
      }
    }

    // Bézier control points
    const c1x = x1;
    const c1y = y1 + (y2 - y1) * 0.5;
    const c2x = x2;
    const c2y = y2 - (y2 - y1) * 0.5;

    const pathData = `M ${x1} ${y1} C ${c1x} ${c1y}, ${c2x} ${c2y}, ${x2} ${y2}`;
    const midX = (x1 + x2) / 2;
    const midY = (y1 + y2) / 2;

    const isHovered =
      hoveredRelId === rel.id ||
      hoveredTableId === rel.sourceTable ||
      hoveredTableId === rel.targetTable;

    return {
      rel,
      pathData,
      midX,
      midY,
      isHovered,
      srcTable: rel.sourceTable,
      tgtTable: rel.targetTable
    };
  }).filter(Boolean);

  return (
    <div className="relative w-full rounded-2xl border border-slate-200/90 bg-white shadow-xl overflow-hidden flex flex-col font-mono">
      {/* Top Controls & Information Bar */}
      <div className="bg-slate-50/80 border-b border-slate-200 p-4 flex flex-col md:flex-row md:items-center justify-between gap-3 z-30">
        <div className="flex items-center gap-3 flex-wrap">
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-[#F97316] animate-pulse" />
            <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wide">
              Entity-Relationship Visual Topology
            </h3>
          </div>
          <span className="px-2.5 py-0.5 rounded bg-orange-50 text-orange-700 border border-orange-200 text-[11px] font-bold">
            PostgreSQL 18
          </span>
          <span className="text-xs text-slate-500">
            {entities.length} Tables · {normalizedRelationships.length} Foreign Keys · 3NF Normalized
          </span>
        </div>

        {/* Toolbar controls */}
        <div className="flex items-center gap-1.5 self-start md:self-auto er-control flex-wrap">
          <button
            onClick={() => setLayoutMode(layoutMode === 'layered' ? 'grid' : 'layered')}
            title={`Switch to ${layoutMode === 'layered' ? 'Grid' : 'Hierarchical'} Layout`}
            className="px-3 py-1.5 rounded-lg bg-white text-slate-700 hover:text-slate-900 border border-slate-200 hover:border-slate-300 text-xs flex items-center gap-1.5 cursor-pointer transition-colors shadow-xs font-semibold"
          >
            {layoutMode === 'layered' ? <LayoutGrid className="w-3.5 h-3.5 text-[#F97316]" /> : <Layers className="w-3.5 h-3.5 text-[#F97316]" />}
            <span>{layoutMode === 'layered' ? 'Hierarchical' : 'Grid'}</span>
          </button>

          <div className="h-4 w-px bg-slate-200 mx-1" />

          <button
            onClick={handleZoomIn}
            title="Zoom In (+)"
            className="p-1.5 rounded-lg bg-white text-slate-700 hover:text-slate-900 border border-slate-200 hover:border-slate-300 cursor-pointer shadow-xs"
          >
            <ZoomIn className="w-4 h-4" />
          </button>

          <span className="text-xs text-slate-600 px-1 font-mono min-w-[40px] text-center font-bold">
            {Math.round(scale * 100)}%
          </span>

          <button
            onClick={handleZoomOut}
            title="Zoom Out (-)"
            className="p-1.5 rounded-lg bg-white text-slate-700 hover:text-slate-900 border border-slate-200 hover:border-slate-300 cursor-pointer shadow-xs"
          >
            <ZoomOut className="w-4 h-4" />
          </button>

          <button
            onClick={handleFitToScreen}
            title="Fit to Screen (Show all tables)"
            className="p-1.5 rounded-lg bg-white text-slate-700 hover:text-slate-900 border border-slate-200 hover:border-slate-300 cursor-pointer shadow-xs"
          >
            <Maximize2 className="w-4 h-4" />
          </button>

          <button
            onClick={handleResetView}
            title="Reset View (100% Zoom)"
            className="p-1.5 rounded-lg bg-white text-slate-700 hover:text-slate-900 border border-slate-200 hover:border-slate-300 cursor-pointer shadow-xs"
          >
            <RotateCcw className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Scrollable Viewport */}
      <div
        ref={viewportRef}
        onMouseDown={handleViewportMouseDown}
        onMouseMove={handleViewportMouseMove}
        onMouseUp={handleViewportMouseUp}
        onMouseLeave={handleViewportMouseUp}
        onWheel={handleWheel}
        className={`relative w-full h-[660px] min-h-[500px] max-h-[82vh] overflow-auto select-none er-viewport bg-[#FAF9FC] ${
          isPanning ? 'cursor-grabbing' : 'cursor-grab'
        } [&::-webkit-scrollbar]:w-2.5 [&::-webkit-scrollbar]:h-2.5 [&::-webkit-scrollbar-track]:bg-slate-100 [&::-webkit-scrollbar-thumb]:bg-slate-300 [&::-webkit-scrollbar-thumb]:rounded-full hover:[&::-webkit-scrollbar-thumb]:bg-[#F97316]/60`}
        style={{
          backgroundImage: `radial-gradient(#CBD5E1 1.5px, transparent 1.5px)`,
          backgroundSize: '24px 24px'
        }}
      >
        {/* Dynamic Sizer Container that provides full scrollable bounds */}
        <div
          style={{
            width: `${canvasDimensions.width}px`,
            height: `${canvasDimensions.height}px`,
            position: 'relative',
            minWidth: '100%',
            minHeight: '100%'
          }}
        >
          {/* Scaled Transform / Canvas Layer */}
          <div
            style={{
              transform: `scale(${scale})`,
              transformOrigin: '0 0',
              position: 'absolute',
              top: 0,
              left: 0,
              width: `${canvasDimensions.unscaledWidth}px`,
              height: `${canvasDimensions.unscaledHeight}px`
            }}
          >
            {/* SVG Connectors Layer */}
            <svg
              className="absolute top-0 left-0 pointer-events-none"
              style={{
                width: `${canvasDimensions.unscaledWidth}px`,
                height: `${canvasDimensions.unscaledHeight}px`,
                overflow: 'visible'
              }}
            >
              <defs>
                <marker
                  id="er-arrow"
                  viewBox="0 0 10 10"
                  refX="8"
                  refY="5"
                  markerWidth="6"
                  markerHeight="6"
                  orient="auto-start-reverse"
                >
                  <path d="M 0 1 L 10 5 L 0 9 z" fill="#FB923C" />
                </marker>
                <marker
                  id="er-arrow-active"
                  viewBox="0 0 10 10"
                  refX="8"
                  refY="5"
                  markerWidth="8"
                  markerHeight="8"
                  orient="auto-start-reverse"
                >
                  <path d="M 0 1 L 10 5 L 0 9 z" fill="#38BDF8" />
                </marker>
              </defs>

              {connectorPaths.map((item) => {
                if (!item) return null;
                const { rel, pathData, midX, midY, isHovered } = item;

                return (
                  <g key={rel.id} className="pointer-events-auto cursor-pointer">
                    {/* Wider hit-test stroke for easier hovering */}
                    <path
                      d={pathData}
                      fill="none"
                      stroke="transparent"
                      strokeWidth="18"
                      onMouseEnter={() => setHoveredRelId(rel.id)}
                      onMouseLeave={() => setHoveredRelId(null)}
                    />

                    {/* Visual Relationship Line */}
                    <path
                      d={pathData}
                      fill="none"
                      stroke={isHovered ? '#38BDF8' : '#FB923C'}
                      strokeWidth={isHovered ? '2.5' : '1.8'}
                      strokeDasharray={rel.isDerived ? '4,4' : undefined}
                      markerEnd={isHovered ? 'url(#er-arrow-active)' : 'url(#er-arrow)'}
                      className="transition-colors duration-200"
                    />

                    {/* Cardinality Pill Badge */}
                    <g
                      transform={`translate(${midX}, ${midY})`}
                      onMouseEnter={() => setHoveredRelId(rel.id)}
                      onMouseLeave={() => setHoveredRelId(null)}
                    >
                      <rect
                        x="-24"
                        y="-11"
                        width="48"
                        height="22"
                        rx="11"
                        fill={isHovered ? '#0C1E2E' : '#18191E'}
                        stroke={isHovered ? '#38BDF8' : '#FB923C'}
                        strokeWidth="1.5"
                      />
                      <text
                        textAnchor="middle"
                        dominantBaseline="central"
                        className="font-mono font-bold text-[10px]"
                        fill={isHovered ? '#38BDF8' : '#FB923C'}
                      >
                        {rel.cardinality}
                      </text>
                    </g>
                  </g>
                );
              })}
            </svg>

            {/* Table Entity Cards */}
            {entities.map((entity, entityIdx) => {
              const pos = positions[entity.tableName] || { x: 40, y: 40 };
              const isSelected = selectedTable?.tableName === entity.tableName;
              const isHovered =
                hoveredTableId === entity.tableName ||
                connectorPaths.some(
                  (c) =>
                    c &&
                    c.isHovered &&
                    (c.srcTable === entity.tableName || c.tgtTable === entity.tableName)
                );

              const ENTITY_HEADER_COLORS = [
                'bg-[#0284C7]', // Users (Cerulean Blue)
                'bg-[#F97316]', // Course_Enrollments (Orange)
                'bg-[#10B981]', // Requirements (Emerald Green)
                'bg-[#EAB308]', // Architecture_Models (Yellow/Amber)
                'bg-[#8B5CF6]', // Test_Results (Purple)
                'bg-[#EC4899]', // Pink
                'bg-[#0D9488]'  // Teal
              ];
              const headerColor = ENTITY_HEADER_COLORS[entityIdx % ENTITY_HEADER_COLORS.length];

              return (
                <div
                  key={entity.id || entity.tableName}
                  className={`er-card absolute rounded-xl border-2 transition-all duration-150 font-mono shadow-md select-none bg-white ${
                    isSelected
                      ? 'border-[#F97316] ring-2 ring-[#F97316]/40 z-30 shadow-[0_0_25px_rgba(249,115,22,0.3)]'
                      : isHovered
                      ? 'border-[#0284C7] z-20 shadow-[0_0_20px_rgba(2,132,199,0.25)]'
                      : 'border-slate-300 hover:border-slate-400 z-10'
                  }`}
                  style={{
                    transform: `translate(${pos.x}px, ${pos.y}px)`,
                    width: `${CARD_WIDTH}px`
                  }}
                  onMouseEnter={() => setHoveredTableId(entity.tableName)}
                  onMouseLeave={() => setHoveredTableId(null)}
                  onClick={() => setSelectedTable(entity)}
                >
                  {/* Table Header (Draggable Handle) */}
                  <div
                    onMouseDown={(e) => {
                      e.stopPropagation();
                      if (!viewportRef.current) return;
                      const rect = viewportRef.current.getBoundingClientRect();
                      const canvasMouseX = (e.clientX - rect.left + viewportRef.current.scrollLeft) / scale;
                      const canvasMouseY = (e.clientY - rect.top + viewportRef.current.scrollTop) / scale;

                      setDraggingTableId(entity.tableName);
                      setDragOffset({
                        x: canvasMouseX - pos.x,
                        y: canvasMouseY - pos.y
                      });
                    }}
                    className={`p-2.5 rounded-t-lg flex items-center justify-between cursor-move text-white shadow-sm ${headerColor}`}
                  >
                    <div className="flex items-center gap-2 overflow-hidden">
                      <Database className="w-3.5 h-3.5 shrink-0 text-white" />
                      <span className="font-bold text-xs uppercase tracking-wider truncate">
                        {entity.tableName}
                      </span>
                    </div>
                    <span className="text-[10px] text-white bg-black/25 px-1.5 py-0.5 rounded shrink-0 font-bold">
                      {entity.attributes.length} cols
                    </span>
                  </div>

                  {/* Columns List */}
                  <div className="divide-y divide-slate-100 text-xs bg-white rounded-b-xl">
                    {entity.attributes.map((attr, idx) => (
                      <div
                        key={idx}
                        className="px-2.5 py-1 flex items-center justify-between gap-2 hover:bg-slate-50 transition-colors"
                        style={{ height: `${COL_HEIGHT}px` }}
                      >
                        <div className="flex items-center gap-1.5 overflow-hidden">
                          {attr.isPrimary ? (
                            <span title="Primary Key" className="shrink-0">
                              <KeyRound className="w-3.5 h-3.5 text-amber-500" />
                            </span>
                          ) : attr.isForeign ? (
                            <span title={`Foreign Key -> ${attr.references || 'parent table'}`} className="shrink-0">
                              <LinkIcon className="w-3.5 h-3.5 text-sky-500" />
                            </span>
                          ) : (
                            <span className="w-3.5 h-3.5 inline-block shrink-0" />
                          )}

                          <span
                            className={`truncate text-[11px] ${
                              attr.isPrimary
                                ? 'text-amber-800 font-bold'
                                : attr.isForeign
                                ? 'text-sky-800 font-semibold'
                                : 'text-slate-800 font-medium'
                            }`}
                          >
                            {attr.name}
                          </span>
                        </div>

                        <div className="flex items-center gap-1 text-[10px] shrink-0 font-mono">
                          <span className="text-slate-400 uppercase">{attr.type}</span>
                          {attr.isPrimary && (
                            <span className="px-1 py-0.2 bg-amber-100 text-amber-800 border border-amber-200 rounded text-[9px] font-bold">
                              PK
                            </span>
                          )}
                          {attr.isForeign && (
                            <span className="px-1 py-0.2 bg-sky-100 text-sky-800 dark:bg-sky-500/20 dark:text-sky-300 border border-sky-200 dark:border-sky-500/30 rounded text-[9px] font-bold">
                              FK
                            </span>
                          )}
                          {!attr.isNullable && (
                            <span className="text-[9px] text-rose-600 bg-rose-50 dark:bg-rose-500/10 px-0.5 rounded font-mono font-bold" title="NOT NULL">
                              NN
                            </span>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Table Footer */}
                  <div
                    className="bg-slate-50 px-2.5 py-1.5 rounded-b-xl border-t border-slate-100 text-[10px] text-slate-500 truncate flex items-center justify-between"
                    style={{ height: `${CARD_FOOTER_HEIGHT}px` }}
                  >
                    <span className="truncate">{entity.description || 'Relational entity'}</span>
                    <ChevronRight className="w-3 h-3 text-slate-400 shrink-0" />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Floating Table Inspector Drawer (Anchored to ER Container) */}
      {selectedTable && (
        <div className="er-inspector absolute top-16 right-4 w-80 max-h-[520px] bg-white/95 backdrop-blur-md border border-slate-200/90 rounded-2xl shadow-xl p-4 overflow-y-auto space-y-4 font-mono z-40 text-xs text-slate-800 animate-in fade-in slide-in-from-right-4 duration-150">
          <div className="flex items-center justify-between border-b border-slate-200 pb-2.5">
            <div className="flex items-center gap-2">
              <Database className="w-4 h-4 text-[#FB923C]" />
              <span className="font-bold text-slate-900 text-sm uppercase">
                {selectedTable.tableName}
              </span>
            </div>
            <button
              onClick={() => setSelectedTable(null)}
              className="p-1 rounded-lg hover:bg-slate-100 text-slate-400 hover:text-slate-700 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <p className="text-slate-600 text-[11px] leading-relaxed">
            {selectedTable.description || 'No description provided.'}
          </p>

          <div className="space-y-2">
            <span className="text-[10px] text-slate-400 uppercase tracking-wider block font-bold">
              Columns & Constraints ({selectedTable.attributes.length})
            </span>
            <div className="space-y-1.5 max-h-48 overflow-y-auto pr-1">
              {selectedTable.attributes.map((attr, i) => (
                <div key={i} className="p-2 rounded-lg bg-slate-50 border border-slate-200 space-y-1">
                  <div className="flex items-center justify-between">
                    <span className={`font-bold ${attr.isPrimary ? 'text-amber-700' : attr.isForeign ? 'text-sky-700' : 'text-slate-900'}`}>
                      {attr.name}
                    </span>
                    <span className="text-slate-500 text-[10px] font-semibold">{attr.type}</span>
                  </div>
                  <div className="flex gap-1.5 flex-wrap text-[9px]">
                    {attr.isPrimary && (
                      <span className="px-1.5 py-0.5 rounded bg-amber-50 text-amber-700 border border-amber-200 font-bold">
                        PRIMARY KEY
                      </span>
                    )}
                    {attr.isForeign && (
                      <span className="px-1.5 py-0.5 rounded bg-sky-50 text-sky-700 border border-sky-200 font-bold">
                        FK {attr.references ? `-> ${attr.references}` : ''}
                      </span>
                    )}
                    {!attr.isNullable && (
                      <span className="px-1.5 py-0.5 rounded bg-slate-100 text-slate-600 border border-slate-200">
                        NOT NULL
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Foreign Key Links to other tables */}
          <div className="space-y-2 pt-2 border-t border-slate-200">
            <span className="text-[10px] text-slate-400 uppercase tracking-wider block font-bold">
              Connected Relationships
            </span>
            {normalizedRelationships.filter(
              (r) => r.sourceTable === selectedTable.tableName || r.targetTable === selectedTable.tableName
            ).length === 0 ? (
              <div className="text-slate-400 text-[11px]">No foreign keys declared.</div>
            ) : (
              <div className="space-y-1.5">
                {normalizedRelationships
                  .filter((r) => r.sourceTable === selectedTable.tableName || r.targetTable === selectedTable.tableName)
                  .map((r) => (
                    <div key={r.id} className="p-2 rounded-lg bg-slate-50 border border-slate-200 flex items-center justify-between text-[11px]">
                      <span className="text-slate-700 font-medium">{r.sourceTable}</span>
                      <div className="flex items-center gap-1 text-[#FB923C]">
                        <span className="text-[10px] font-bold">[{r.cardinality}]</span>
                        <ArrowRight className="w-3 h-3" />
                      </div>
                      <span className="text-slate-700 font-medium">{r.targetTable}</span>
                    </div>
                  ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Canvas Bottom Legend (Anchored to ER Container) */}
      <div className="absolute bottom-3 left-3 bg-white/90 backdrop-blur-md border border-slate-200/80 rounded-xl px-3.5 py-2 flex items-center gap-4 text-[11px] font-mono text-slate-600 z-30 pointer-events-none shadow-sm">
        <div className="flex items-center gap-1.5">
          <KeyRound className="w-3.5 h-3.5 text-amber-500" />
          <span className="font-medium">Primary Key</span>
        </div>
        <div className="flex items-center gap-1.5">
          <LinkIcon className="w-3.5 h-3.5 text-sky-500" />
          <span className="font-medium">Foreign Key</span>
        </div>
        <div className="flex items-center gap-1.5">
          <div className="w-3 h-0.5 bg-[#FB923C]" />
          <span className="font-medium">1:N Relational Connector</span>
        </div>
        <span className="text-[10px] text-slate-400">Scroll: Mouse wheel · Pan: Drag canvas · Drag card to move</span>
      </div>
    </div>
  );
};
