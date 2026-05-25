'use client';

import { useEffect, useRef, useState, useCallback } from 'react';
import * as d3 from 'd3-force';
import { ZoomIn, ZoomOut, RotateCcw } from 'lucide-react';
import { GraphNode, GraphLink } from '@/lib/graph-data';

interface SimulationNode extends GraphNode {
  x?: number;
  y?: number;
  vx?: number;
  vy?: number;
  index?: number;
}

interface SimulationLink {
  source: SimulationNode | string;
  target: SimulationNode | string;
  videoId: number;
}

interface GraphViewProps {
  nodes: GraphNode[];
  links: GraphLink[];
  selectedNodeId: string | null;
  onNodeClick: (node: GraphNode) => void;
  onNodeDoubleClick: (node: GraphNode) => void;
  localMode?: boolean;
  localDepth?: number;
  colorMode?: 'mastery' | 'default';
}

const PADDING = 40;
const ZOOM_STEP = 1.3;

export function GraphView({
  nodes,
  links,
  selectedNodeId,
  onNodeClick,
  onNodeDoubleClick,
  localMode = false,
  localDepth = 2,
  colorMode = 'default',
}: GraphViewProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const simRef = useRef<d3.Simulation<SimulationNode, SimulationLink> | null>(null);
  const nodeMapRef = useRef<Map<string, SimulationNode>>(new Map());
  const linkListRef = useRef<SimulationLink[]>([]);
  const transformRef = useRef({ x: 0, y: 0, k: 1 });
  const dragRef = useRef<{ dragging: boolean; startX: number; startY: number; initX: number; initY: number } | null>(null);
  const hoverNodeRef = useRef<string | null>(null);
  const focusIndexRef = useRef<number>(-1);
  const [hoverNode, setHoverNode] = useState<string | null>(null);
  const [tooltip, setTooltip] = useState<{ x: number; y: number; text: string } | null>(null);
  const [showLabels, setShowLabels] = useState(true);
  const rafRef = useRef<number>(0);
  const needsRenderRef = useRef(true);

  const sortedNodes = useRef<SimulationNode[]>([]);

  // Local graph filtering
  const getLocalGraph = useCallback(() => {
    if (!localMode || !selectedNodeId || localDepth <= 0) {
      return { filteredNodes: nodes, filteredLinks: links };
    }

    const neighborMap = new Map<string, Set<string>>();
    for (const l of links) {
      const s = l.source;
      const t = l.target;
      if (!neighborMap.has(s)) neighborMap.set(s, new Set());
      if (!neighborMap.has(t)) neighborMap.set(t, new Set());
      neighborMap.get(s)!.add(t);
      neighborMap.get(t)!.add(s);
    }

    const included = new Set<string>();
    included.add(selectedNodeId);
    let frontier = new Set<string>([selectedNodeId]);

    for (let d = 0; d < localDepth; d++) {
      const nextFrontier = new Set<string>();
      for (const nodeId of frontier) {
        const neighbors = neighborMap.get(nodeId);
        if (!neighbors) continue;
        for (const n of neighbors) {
          if (!included.has(n)) {
            included.add(n);
            nextFrontier.add(n);
          }
        }
      }
      frontier = nextFrontier;
    }

    const filteredNodes = nodes.filter((n) => included.has(n.id));
    const filteredLinks = links.filter((l) => {
      return included.has(l.source) && included.has(l.target);
    });

    return { filteredNodes, filteredLinks };
  }, [nodes, links, localMode, selectedNodeId, localDepth]);

  // Initialize simulation
  useEffect(() => {
    if (nodes.length === 0) return;

    const { filteredNodes, filteredLinks } = getLocalGraph();
    if (filteredNodes.length === 0) return;

    const simNodes: SimulationNode[] = filteredNodes.map((n, i) => ({
      ...n,
      x: (Math.random() - 0.5) * 200,
      y: (Math.random() - 0.5) * 200,
      index: i,
    }));

    const simLinks: SimulationLink[] = filteredLinks.map((l) => ({
      ...l,
      source: l.source,
      target: l.target,
    }));

    sortedNodes.current = [...simNodes].sort((a, b) => b.radius - a.radius);
    nodeMapRef.current = new Map(simNodes.map((n) => [n.id, n]));
    linkListRef.current = simLinks;

    const sim = d3
      .forceSimulation<SimulationNode>(simNodes)
      .force(
        'link',
        d3
          .forceLink<SimulationNode, SimulationLink>(simLinks)
          .id((d: any) => d.id)
          .distance(80)
      )
      .force('charge', d3.forceManyBody().strength(-200))
      .force('collide', d3.forceCollide<SimulationNode>().radius((d) => d.radius + 4))
      .force('center', d3.forceCenter(0, 0))
      .alphaDecay(0.02);

    sim.on('tick', () => {
      needsRenderRef.current = true;
    });

    simRef.current = sim;

    // Fit to screen after initial tick
    const unfit = setTimeout(() => {
      fitToScreen();
    }, 300);

    return () => {
      clearTimeout(unfit);
      sim.stop();
    };
  }, [getLocalGraph]);

  // Render loop
  useEffect(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let dpr = window.devicePixelRatio || 1;

    const resize = () => {
      const rect = container.getBoundingClientRect();
      dpr = window.devicePixelRatio || 1;
      canvas.width = rect.width * dpr;
      canvas.height = rect.height * dpr;
      canvas.style.width = rect.width + 'px';
      canvas.style.height = rect.height + 'px';
    };

    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(container);

    const render = () => {
      if (!needsRenderRef.current) {
        rafRef.current = requestAnimationFrame(render);
        return;
      }
      needsRenderRef.current = false;
      const rect = container.getBoundingClientRect();
      const w = rect.width;
      const h = rect.height;
      const t = transformRef.current;

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);

      ctx.save();
      ctx.translate(t.x + w / 2, t.y + h / 2);
      ctx.scale(t.k, t.k);

      const simNodes = sortedNodes.current;
      const simLinks = linkListRef.current;
      const selected = selectedNodeId;
      const hover = hoverNodeRef.current;

      // Determine opacity levels
      const isHighlighting = selected !== null || hover !== null;
      const activeNodeIds = new Set<string>();
      if (selected) activeNodeIds.add(selected);
      if (hover) activeNodeIds.add(hover);

      const activeLinkPairs = new Set<string>();
      if (isHighlighting) {
        for (const link of simLinks) {
          const s = typeof link.source === 'string' ? link.source : link.source.id;
          const tgt = typeof link.target === 'string' ? link.target : link.target.id;
          if (activeNodeIds.has(s) || activeNodeIds.has(tgt)) {
            activeLinkPairs.add(`${s}--${tgt}`);
            activeLinkPairs.add(`${tgt}--${s}`);
            activeNodeIds.add(s);
            activeNodeIds.add(tgt);
          }
        }
      }

      // Draw links
      for (const link of simLinks) {
        const s = typeof link.source === 'string' ? nodeMapRef.current.get(link.source) : link.source;
        const tgt = typeof link.target === 'string' ? nodeMapRef.current.get(link.target) : link.target;
        if (!s || !tgt || s.x == null || s.y == null || tgt.x == null || tgt.y == null) continue;

        let alpha = 1;
        let lw = 1;
        if (isHighlighting) {
          const sId = s.id;
          const tId = tgt.id;
          const isActive = activeLinkPairs.has(`${sId}--${tId}`);
          alpha = isActive ? 1 : 0.05;
          lw = isActive ? 2 : 1;
        }

        // Cross-video edge detection: nodes share no common videos
        const tVideos = new Set(tgt.videoIds);
        const hasSharedVideo = s.videoIds.some((vid) => tVideos.has(vid));
        const isCrossVideo = !hasSharedVideo;

        // Relation type styling
        const relationType = (link as any).relationType || 'related';
        const relationStyles: Record<string, { color: string; dash: number[] }> = {
          related: { color: '#CBD5E1', dash: [] },
          prerequisite: { color: '#8B5CF6', dash: [6, 3] },
          part_of: { color: '#3B82F6', dash: [2, 2] },
          contradicts: { color: '#EF4444', dash: [8, 4, 2, 4] },
          applies_to: { color: '#10B981', dash: [] },
        };
        const rStyle = relationStyles[relationType] || relationStyles.related;

        ctx.globalAlpha = alpha * 0.4;
        ctx.strokeStyle = isCrossVideo ? '#F59E0B' : rStyle.color;
        ctx.lineWidth = isCrossVideo ? Math.max(lw, 1.8) : lw;
        ctx.setLineDash(isCrossVideo ? [4, 3] : rStyle.dash);
        ctx.beginPath();
        ctx.moveTo(s.x, s.y);
        ctx.lineTo(tgt.x, tgt.y);
        ctx.stroke();
        ctx.setLineDash([]);
      }
      ctx.globalAlpha = 1;

      // Default color palette for non-mastery mode
      const DEFAULT_COLORS = ['#1E3A5F', '#1E40AF', '#2563EB', '#3B82F6', '#60A5FA', '#93C5FD'];
      const getDefaultColor = (index: number) => DEFAULT_COLORS[index % DEFAULT_COLORS.length];

      // Precompute default colors based on current sort order (by radius descending)
      const defaultColorMap = new Map<string, string>();
      if (colorMode === 'default') {
        simNodes.forEach((n, i) => defaultColorMap.set(n.id, getDefaultColor(i)));
      }

      // Draw nodes
      const labelThreshold = 8;
      const displayLabels = showLabels && t.k >= 0.5;

      for (const node of simNodes) {
        if (node.x == null || node.y == null) continue;

        let alpha = 1;
        if (isHighlighting && !activeNodeIds.has(node.id)) {
          alpha = 0.15;
        }

        const isHover = hover === node.id;
        const isSelected = selected === node.id;
        const r = isHover ? node.radius * 1.2 : node.radius;

        ctx.globalAlpha = alpha;
        ctx.fillStyle = colorMode === 'default' ? (defaultColorMap.get(node.id) || node.color) : node.color;
        ctx.beginPath();
        ctx.arc(node.x, node.y, r, 0, Math.PI * 2);
        ctx.fill();

        if (isSelected) {
          ctx.strokeStyle = '#B45309';
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.arc(node.x, node.y, r + 3, 0, Math.PI * 2);
          ctx.stroke();
        }

        // Labels
        if (displayLabels && node.radius >= labelThreshold) {
          ctx.globalAlpha = alpha;
          ctx.fillStyle = '#2D2926';
          ctx.font = '12px sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          let label = node.label;
          if (label.length > 6) label = label.slice(0, 6) + '...';
          ctx.fillText(label, node.x, node.y + r + 14);
        }
      }
      ctx.globalAlpha = 1;

      ctx.restore();

      rafRef.current = requestAnimationFrame(render);
    };

    rafRef.current = requestAnimationFrame(render);

    return () => {
      cancelAnimationFrame(rafRef.current);
      ro.disconnect();
    };
  }, [nodes, links, selectedNodeId, showLabels, hoverNode, colorMode]);

  // Fit all nodes to screen
  const fitToScreen = useCallback(() => {
    const container = containerRef.current;
    if (!container || sortedNodes.current.length === 0) return;

    const rect = container.getBoundingClientRect();
    const simNodes = sortedNodes.current.filter((n) => n.x != null && n.y != null);
    if (simNodes.length === 0) return;

    let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
    for (const n of simNodes) {
      minX = Math.min(minX, n.x! - n.radius);
      maxX = Math.max(maxX, n.x! + n.radius);
      minY = Math.min(minY, n.y! - n.radius);
      maxY = Math.max(maxY, n.y! + n.radius);
    }

    const width = maxX - minX;
    const height = maxY - minY;
    const scale = Math.min((rect.width - PADDING * 2) / width, (rect.height - PADDING * 2) / height, 3);
    const k = Math.max(0.1, scale);

    transformRef.current = {
      x: (rect.width - width * k) / 2 - minX * k - rect.width / 2,
      y: (rect.height - height * k) / 2 - minY * k - rect.height / 2,
      k,
    };
    setShowLabels(k >= 0.5);
  }, []);

  // Mouse / touch handlers
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const getPos = (e: MouseEvent | Touch) => {
      const rect = canvas.getBoundingClientRect();
      const t = transformRef.current;
      return {
        x: (e.clientX - rect.left - rect.width / 2 - t.x) / t.k,
        y: (e.clientY - rect.top - rect.height / 2 - t.y) / t.k,
      };
    };

    const findNode = (px: number, py: number) => {
      // Reverse iterate so larger nodes (drawn first) are picked last? Actually larger on top.
      // We iterate normally and pick the last match (top-most)
      let found: SimulationNode | null = null;
      for (const node of sortedNodes.current) {
        if (node.x == null || node.y == null) continue;
        const dx = px - node.x;
        const dy = py - node.y;
        const hitR = Math.max(node.radius + 4, 22); // 44px touch target / 2
        if (dx * dx + dy * dy <= hitR * hitR) {
          found = node;
        }
      }
      return found;
    };

    const handleMove = (e: MouseEvent) => {
      if (dragRef.current?.dragging) {
        const d = dragRef.current;
        transformRef.current.x = d.initX + (e.clientX - d.startX);
        transformRef.current.y = d.initY + (e.clientY - d.startY);
        needsRenderRef.current = true;
        return;
      }
      const pos = getPos(e);
      const node = findNode(pos.x, pos.y);
      if (node?.id !== hoverNodeRef.current) {
        hoverNodeRef.current = node?.id ?? null;
        setHoverNode(node?.id ?? null);
        if (node) {
          const tooltipW = 120;
          const tooltipH = 36;
          let tx = e.clientX + 12;
          let ty = e.clientY - 12;
          if (tx + tooltipW > window.innerWidth) tx = e.clientX - tooltipW - 12;
          if (ty < tooltipH) ty = e.clientY + 20;
          setTooltip({ x: tx, y: ty, text: node.label });
        } else {
          setTooltip(null);
        }
      } else if (node) {
        const tooltipW = 120;
        const tooltipH = 36;
        let tx = e.clientX + 12;
        let ty = e.clientY - 12;
        if (tx + tooltipW > window.innerWidth) tx = e.clientX - tooltipW - 12;
        if (ty < tooltipH) ty = e.clientY + 20;
        setTooltip({ x: tx, y: ty, text: node.label });
      }
      canvas.style.cursor = node ? 'pointer' : 'grab';
    };

    const handleDown = (e: MouseEvent) => {
      const pos = getPos(e);
      const node = findNode(pos.x, pos.y);
      if (!node) {
        dragRef.current = {
          dragging: true,
          startX: e.clientX,
          startY: e.clientY,
          initX: transformRef.current.x,
          initY: transformRef.current.y,
        };
        canvas.style.cursor = 'grabbing';
      }
    };

    const handleUp = (e: MouseEvent) => {
      if (dragRef.current?.dragging) {
        const moved = Math.abs(e.clientX - dragRef.current.startX) + Math.abs(e.clientY - dragRef.current.startY);
        dragRef.current = null;
        canvas.style.cursor = 'grab';
        if (moved > 5) return; // Drag, not click
      }

      const pos = getPos(e);
      const node = findNode(pos.x, pos.y);
      if (node) {
        onNodeClick(node);
      }
    };

    const handleDblClick = (e: MouseEvent) => {
      const pos = getPos(e);
      const node = findNode(pos.x, pos.y);
      if (node) {
        onNodeDoubleClick(node);
      }
    };

    const handleWheel = (e: WheelEvent) => {
      e.preventDefault();
      const rect = canvas.getBoundingClientRect();
      const t = transformRef.current;
      const mx = e.clientX - rect.left - rect.width / 2;
      const my = e.clientY - rect.top - rect.height / 2;
      const zoomFactor = e.deltaY < 0 ? ZOOM_STEP : 1 / ZOOM_STEP;
      const newK = Math.max(0.1, Math.min(5, t.k * zoomFactor));

      transformRef.current = {
        k: newK,
        x: mx - (mx - t.x) * (newK / t.k),
        y: my - (my - t.y) * (newK / t.k),
      };
      needsRenderRef.current = true;
      setShowLabels(newK >= 0.5);
    };

    const handleTouchStart = (e: TouchEvent) => {
      if (e.touches.length !== 1) return;
      e.preventDefault();
      const touch = e.touches[0];
      const pos = getPos(touch);
      const node = findNode(pos.x, pos.y);
      if (!node) {
        dragRef.current = {
          dragging: true,
          startX: touch.clientX,
          startY: touch.clientY,
          initX: transformRef.current.x,
          initY: transformRef.current.y,
        };
        canvas.style.cursor = 'grabbing';
      }
    };

    const handleTouchMove = (e: TouchEvent) => {
      if (e.touches.length !== 1) return;
      e.preventDefault();
      const touch = e.touches[0];
      if (dragRef.current?.dragging) {
        const d = dragRef.current;
        transformRef.current.x = d.initX + (touch.clientX - d.startX);
        transformRef.current.y = d.initY + (touch.clientY - d.startY);
        needsRenderRef.current = true;
        return;
      }
      const pos = getPos(touch);
      const node = findNode(pos.x, pos.y);
      if (node?.id !== hoverNodeRef.current) {
        hoverNodeRef.current = node?.id ?? null;
        setHoverNode(node?.id ?? null);
        if (node) {
          const tooltipW = 120;
          const tooltipH = 36;
          let tx = touch.clientX + 12;
          let ty = touch.clientY - 12;
          if (tx + tooltipW > window.innerWidth) tx = touch.clientX - tooltipW - 12;
          if (ty < tooltipH) ty = touch.clientY + 20;
          setTooltip({ x: tx, y: ty, text: node.label });
        } else {
          setTooltip(null);
        }
      }
    };

    const handleTouchEnd = (e: TouchEvent) => {
      if (dragRef.current?.dragging) {
        const moved = Math.abs(
          (e.changedTouches[0]?.clientX ?? 0) - dragRef.current.startX
        ) + Math.abs(
          (e.changedTouches[0]?.clientY ?? 0) - dragRef.current.startY
        );
        dragRef.current = null;
        canvas.style.cursor = 'grab';
        if (moved > 5) return;
      }
      const touch = e.changedTouches[0];
      if (!touch) return;
      const pos = getPos(touch);
      const node = findNode(pos.x, pos.y);
      if (node) {
        onNodeClick(node);
      }
    };

    canvas.addEventListener('mousemove', handleMove);
    canvas.addEventListener('mousedown', handleDown);
    canvas.addEventListener('mouseup', handleUp);
    canvas.addEventListener('dblclick', handleDblClick);
    canvas.addEventListener('wheel', handleWheel, { passive: false });
    canvas.addEventListener('touchstart', handleTouchStart, { passive: false });
    canvas.addEventListener('touchmove', handleTouchMove, { passive: false });
    canvas.addEventListener('touchend', handleTouchEnd, { passive: false });

    return () => {
      canvas.removeEventListener('mousemove', handleMove);
      canvas.removeEventListener('mousedown', handleDown);
      canvas.removeEventListener('mouseup', handleUp);
      canvas.removeEventListener('dblclick', handleDblClick);
      canvas.removeEventListener('wheel', handleWheel);
      canvas.removeEventListener('touchstart', handleTouchStart);
      canvas.removeEventListener('touchmove', handleTouchMove);
      canvas.removeEventListener('touchend', handleTouchEnd);
    };
  }, [onNodeClick, onNodeDoubleClick]);

  // Keyboard navigation
  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'r' || e.key === 'R') {
        e.preventDefault();
        fitToScreen();
        return;
      }
      if (e.key === 'Tab') {
        e.preventDefault();
        const list = sortedNodes.current;
        if (list.length === 0) return;
        if (e.shiftKey) {
          focusIndexRef.current = (focusIndexRef.current - 1 + list.length) % list.length;
        } else {
          focusIndexRef.current = (focusIndexRef.current + 1) % list.length;
        }
        const node = list[focusIndexRef.current];
        if (node) {
          onNodeClick(node);
        }
        return;
      }
      if (e.key === 'Enter') {
        const list = sortedNodes.current;
        if (focusIndexRef.current >= 0 && focusIndexRef.current < list.length) {
          const node = list[focusIndexRef.current];
          if (node) onNodeDoubleClick(node);
        }
      }
    };

    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [onNodeClick, onNodeDoubleClick, fitToScreen]);

  const zoomIn = () => {
    const t = transformRef.current;
    const newK = Math.min(5, t.k * ZOOM_STEP);
    transformRef.current = { ...t, k: newK };
    setShowLabels(newK >= 0.5);
  };

  const zoomOut = () => {
    const t = transformRef.current;
    const newK = Math.max(0.1, t.k / ZOOM_STEP);
    transformRef.current = { ...t, k: newK };
    setShowLabels(newK >= 0.5);
  };

  return (
    <div ref={containerRef} className="relative w-full h-full overflow-hidden">
      <canvas
        ref={canvasRef}
        className="absolute inset-0 w-full h-full"
        style={{ cursor: 'grab' }}
        role="img"
        aria-label={`知识网络图，共 ${nodes.length} 个概念节点，${links.length} 条关联`}
      />

      {/* Hidden semantic list for screen readers */}
      <ul className="sr-only">
        {nodes.map((n) => (
          <li key={n.id}>
            {n.label}，来源视频数 {n.videoIds.length}
          </li>
        ))}
      </ul>

      {/* Controls */}
      <div className="absolute bottom-4 right-4 flex flex-col gap-1.5 opacity-60 hover:opacity-100 transition-opacity">
        <button
          onClick={zoomIn}
          className="w-7 h-7 rounded-full bg-background/80 backdrop-blur border shadow-sm flex items-center justify-center text-foreground hover:bg-muted transition-colors"
          title="放大"
        >
          <ZoomIn className="w-3.5 h-3.5" />
        </button>
        <button
          onClick={zoomOut}
          className="w-7 h-7 rounded-full bg-background/80 backdrop-blur border shadow-sm flex items-center justify-center text-foreground hover:bg-muted transition-colors"
          title="缩小"
        >
          <ZoomOut className="w-3.5 h-3.5" />
        </button>
        <button
          onClick={fitToScreen}
          className="w-7 h-7 rounded-full bg-background/80 backdrop-blur border shadow-sm flex items-center justify-center text-foreground hover:bg-muted transition-colors"
          title="重置视角 (R)"
        >
          <RotateCcw className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Tooltip */}
      {tooltip && (
        <div
          className="absolute pointer-events-none bg-white shadow-md rounded-md px-3 py-2 text-sm text-foreground z-50"
          style={{ left: tooltip.x, top: tooltip.y }}
        >
          {tooltip.text}
        </div>
      )}
    </div>
  );
}
