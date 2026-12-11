import { useEffect, useMemo, useRef, useState } from 'react';
import * as d3 from 'd3';
import { TreeNode } from '../types';
import { styles, NODE_COLORS, LINK_COLORS } from './TreeVisualization.styles';
import { boundsOfNodes, collectNeighborhoodIds, computeSearchLayout, derivePrunedChoices, type LayoutPoint, type PrunedChoice, type SearchLayout } from '../utils/treeLayout';
import { computeFitTransform, computeFocusTransform, MIN_FIT_ZOOM, type Bounds, type CameraTransform, type Viewport } from '../utils/treeCamera';

/**
 * n=7/8 expand to 2000/7000 nodes. Rendering them all would drop the animation
 * to a crawl, so above this budget the view renders only the current node's
 * neighborhood (path, children, siblings) while the camera keeps following.
 */
const MAX_RENDERED_NODES = 700;

interface TreeVisualizationProps {
  treeData: TreeNode | null;
  currentNodeId: string | null;
  width: number;
  height: number;
  currentAction?: string;
  narration?: string;
  operation?: string;
  stepIndex?: number;
  totalSteps?: number;
}

const NODE_RADIUS = 22;
const LEVEL_GAP = 84;
const NODE_GAP = 64;
const CAMERA_ZOOM_FLOOR = MIN_FIT_ZOOM;

function treeTransitionMs(): number {
  return typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ? 0 : 240;
}

function cameraTransitionMs(): number {
  return typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ? 0 : 200;
}

interface LinkDatum {
  source: TreeNode;
  target: TreeNode;
}

interface NodeDatum {
  node: TreeNode;
  point: LayoutPoint;
}

const linkPath = (datum: { source: LayoutPoint; target: LayoutPoint }): string => {
  const midY = (datum.source.y + datum.target.y) / 2;
  return `M${datum.source.x},${datum.source.y} C${datum.source.x},${midY} ${datum.target.x},${midY} ${datum.target.x},${datum.target.y}`;
};

export function TreeVisualization({ treeData, currentNodeId, width, height, currentAction, narration, operation, stepIndex, totalSteps }: TreeVisualizationProps) {
  const svgRef = useRef<SVGSVGElement>(null);
  const zoomLayerRef = useRef<SVGGElement | null>(null);
  const zoomRef = useRef<d3.ZoomBehavior<SVGSVGElement, unknown> | null>(null);
  const cameraModeRef = useRef<'follow' | 'manual'>('follow');
  const [cameraMode, setCameraMode] = useState<'follow' | 'manual'>('follow');

  // The layout is derived from the tree only, never from the viewport, so nodes
  // stay put while the camera moves. That is what keeps playback legible.
  const layout: SearchLayout | null = useMemo(
    () => (treeData ? computeSearchLayout(treeData, LEVEL_GAP, NODE_GAP) : null),
    [treeData]
  );
  // Too large to render every node as its own SVG element at 60fps; switch to
  // the focus-only view that tracks the playback cursor through the grid.
  const globalView = Boolean(layout && layout.nodeCount > MAX_RENDERED_NODES);

  useEffect(() => {
    if (!svgRef.current) return;
    const svg = d3.select(svgRef.current);
    const defs = svg.append('defs');
    const glow = defs.append('filter').attr('id', 'glow').attr('x', '-50%').attr('y', '-50%').attr('width', '200%').attr('height', '200%');
    glow.append('feGaussianBlur').attr('stdDeviation', 3).attr('result', 'blur');
    glow.append('feMerge').selectAll('feMergeNode').data(['blur', 'SourceGraphic']).join('feMergeNode').attr('in', d => d);
    defs.append('marker').attr('id', 'arrowhead').attr('viewBox', '0 -5 10 10').attr('refX', 8).attr('orient', 'auto').attr('markerWidth', 6).attr('markerHeight', 6)
      .append('path').attr('d', 'M0,-5L10,0L0,5').attr('fill', LINK_COLORS.active);
    const zoomLayer = svg.append('g').attr('class', 'zoom-layer');
    zoomLayer.append('g').attr('class', 'links');
    zoomLayer.append('g').attr('class', 'pruned');
    zoomLayer.append('g').attr('class', 'nodes');
    zoomLayerRef.current = zoomLayer.node();

    const zoom = d3.zoom<SVGSVGElement, unknown>()
      .scaleExtent([CAMERA_ZOOM_FLOOR, 3])
      // Explicit extent: d3-zoom's default probes the SVG viewBox, which is absent
      // in jsdom (and in a freshly mounted element). Supplying it keeps wheel zoom
      // and programmatic moves in the same coordinate system.
      .extent((): [[number, number], [number, number]] => [[0, 0], [viewportExtent.width, viewportExtent.height]])
      .on('zoom', event => {
        zoomLayer.attr('transform', event.transform.toString());
        if (event.sourceEvent) {
          cameraModeRef.current = 'manual';
          setCameraMode('manual');
        }
      });
    zoomRef.current = zoom;
    svg.call(zoom);
    return () => { svg.on('.zoom', null); svg.selectAll('*').interrupt(); };
  }, []);

  // Draw the tree. Positions come from the fixed layout, so a step change only
  // adds new nodes and recolors existing ones.
  useEffect(() => {
    if (!svgRef.current || !zoomLayerRef.current || !layout || !treeData || width <= 0 || height <= 0) return;
    const zoomLayer = d3.select(zoomLayerRef.current);
    const nodes: NodeDatum[] = flattenVisible(treeData)
      .map(node => ({ node, point: layout.positions.get(node.id) }))
      .filter((entry): entry is { node: TreeNode; point: LayoutPoint } => Boolean(entry.point));
    // Huge trees (n=7/8) cannot be animated at 60fps if every node is its own
    // element. In that mode the view becomes a "local window": the path you took
    // here, where you are, and what you may do next.
    const windowIds = globalView ? collectNeighborhoodIds(treeData, currentNodeId) : null;
    const renderedNodes = windowIds ? nodes.filter(entry => windowIds.has(entry.node.id)) : nodes;
    const visibleIds = new Set(renderedNodes.map(entry => entry.node.id));
    const links: LinkDatum[] = arrayOfLinks(treeData).filter(link => visibleIds.has(link.source.id) && visibleIds.has(link.target.id));

    const linkSelection = zoomLayer.select<SVGGElement>('.links').selectAll<SVGPathElement, LinkDatum>('path.link')
      .data(links, link => link.target.id)
      .join(
        enter => enter.append('path').attr('class', 'link').attr('fill', 'none').attr('opacity', 0).attr('marker-end', 'url(#arrowhead)'),
        update => update,
        exit => exit.interrupt().transition().duration(treeTransitionMs()).attr('opacity', 0).on('end', function() { this.remove(); })
      );
    linkSelection.interrupt().transition().duration(treeTransitionMs())
      .attr('d', link => linkPath({ source: layout.positions.get(link.source.id)!, target: layout.positions.get(link.target.id)! }))
      .attr('stroke', link => getLinkColor(link, currentNodeId, currentAction))
      .attr('stroke-width', link => isLinkActive(link, currentNodeId) ? 3.5 : 1.5)
      .attr('stroke-dasharray', link => currentAction === 'backtrack' && isLinkActive(link, currentNodeId) ? '5,5' : null)
      .attr('opacity', 1);

    const tree = treeData;
    const nodeSelection = zoomLayer.select<SVGGElement>('.nodes').selectAll<SVGGElement, NodeDatum>('g.node')
      .data(renderedNodes, entry => entry.node.id)
      .join(
        enter => {
          const group = enter.append('g').attr('class', 'node').attr('opacity', 0);
          group.append('circle').attr('class', 'node-ring').attr('r', NODE_RADIUS + 4).attr('fill', 'none');
          group.append('circle').attr('class', 'node-circle').attr('r', NODE_RADIUS);
          group.append('text').attr('class', 'node-label').attr('dy', 5).attr('text-anchor', 'middle').attr('font-size', 18).attr('font-weight', 'bold');
          group.append('rect').attr('class', 'annotation-bg').attr('y', -NODE_RADIUS - 24).attr('height', 16).attr('rx', 3).attr('opacity', 0);
          group.append('text').attr('class', 'annotation-label').attr('y', -NODE_RADIUS - 12).attr('text-anchor', 'middle').attr('font-size', 10);
          group.append('text').attr('class', 'status-icon').attr('x', NODE_RADIUS - 5).attr('y', -NODE_RADIUS + 5).attr('font-size', 12);
          group.append('text').attr('class', 'focus-chip').attr('y', NODE_RADIUS + 14).attr('text-anchor', 'middle').attr('font-size', 10).attr('font-weight', 'bold').attr('fill', '#1565c0').attr('opacity', 0);
          return group;
        },
        update => update,
        exit => exit.interrupt().transition().duration(treeTransitionMs()).attr('opacity', 0).on('end', function() { this.remove(); })
      );

    // Apply positioning synchronously: node ids stay stable across steps, so a
    // tween here would keep the previous step's coordinates and make new nodes
    // flash at the wrong place while playback moves on quickly.
    nodeSelection.interrupt()
      .attr('transform', entry => `translate(${entry.point.x},${entry.point.y})`)
      .attr('opacity', 1);
    nodeSelection.each(function(entry) {
      const group = d3.select(this);
      const node = entry.node;
      const color = getNodeColor(node, currentNodeId, currentAction);
      const focused = node.id === currentNodeId;
      const onCurrentPath = currentNodeId ? isOnPath(node, currentNodeId, tree) : Boolean(node.activePath);
      // The current step can sit on a node reached by an earlier "add" step
      // (backtrack moves the cursor to the parent), so compare by path too.
      const currentPathText = currentNodeId ? (findNodePath(tree, currentNodeId) ?? '') : null;
      const isActiveNode = focused || (currentPathText !== null && node.path === currentPathText && node.path.length > 0);
      group.select<SVGCircleElement>('.node-circle').interrupt().transition().duration(treeTransitionMs())
        .attr('fill', isActiveNode && !focused ? NODE_COLORS.exploring.fill : color.fill)
        .attr('stroke', color.stroke).attr('stroke-width', isActiveNode ? 3 : 1.5).attr('filter', isActiveNode ? 'url(#glow)' : null);
      group.select<SVGCircleElement>('.node-ring').attr('stroke', isActiveNode ? color.stroke : onCurrentPath ? '#287b75' : 'transparent')
        .attr('stroke-width', focused ? 2 : 3).attr('stroke-dasharray', focused ? '4,4' : onCurrentPath ? '2,3' : null);
      group.select<SVGTextElement>('.node-label').attr('fill', isActiveNode && !focused ? '#fff' : color.text).text(node.value || 'ε');
      const annotation = node.annotation || '';
      const label = group.select<SVGTextElement>('.annotation-label').attr('fill', isActiveNode ? '#1565c0' : color.stroke).attr('font-weight', isActiveNode ? 'bold' : 'normal').text(annotation);
      const textWidth = annotation.length * 6 + 8;
      group.select<SVGRectElement>('.annotation-bg').attr('x', -textWidth / 2).attr('width', textWidth)
        .attr('fill', isActiveNode ? 'rgba(25,118,210,.15)' : 'rgba(0,0,0,.05)').attr('stroke', isActiveNode ? '#1976d2' : '#ccc').attr('opacity', annotation ? 1 : 0);
      label.attr('opacity', annotation ? 1 : 0);
      group.select<SVGTextElement>('.status-icon').text('');
      group.select<SVGTextElement>('.focus-chip')
        .attr('opacity', isActiveNode ? 1 : 0)
        .text(isActiveNode ? `第 ${entry.point.level} 层` : '');
      group.attr('data-node-id', node.id).attr('data-status', focused ? 'current' : node.status || 'pending')
        .attr('data-on-current-path', onCurrentPath ? 'true' : 'false').classed('is-on-current-path', onCurrentPath)
        .classed('is-explored', Boolean(node.explored));
      if (!isActiveNode && node.explored && node.status !== 'valid') {
        group.select<SVGCircleElement>('.node-circle').attr('fill', '#cbd4d0').attr('stroke', '#788982');
        group.select<SVGTextElement>('.node-label').attr('fill', '#31473f');
        group.select<SVGCircleElement>('.node-ring').attr('stroke', 'transparent');
      }
      if (!isActiveNode && node.activePath) {
        group.select<SVGCircleElement>('.node-circle').attr('stroke', '#287b75').attr('stroke-width', 2.5);
      }
    });

    drawPrunedChoices(zoomLayer.select<SVGGElement>('.pruned'), treeData, currentNodeId, layout, treeData ? maxPairsOf(treeData) : 0);
  }, [treeData, currentNodeId, layout, width, height, currentAction, globalView]);

  // Camera: follow the node under the playback cursor unless the user has moved
  // the viewport by hand. This is what makes deep trees readable at 1:1.
  useEffect(() => {
    if (!svgRef.current || !zoomRef.current || !layout || cameraMode !== 'follow') return;
    const viewport: Viewport = { width, height };
    const point = (currentNodeId && layout.positions.get(currentNodeId)) || layout.positions.get('root');
    if (!point) return;
    const target = computeFocusTransform(point, viewport, 1, 0.28);
    // Apply immediately (no tween): a new step can arrive before a 200ms tween
    // finishes, and interrupting a d3-zoom tween mid-way leaves the camera on a
    // stale intermediate transform while playback moves on.
    applyTransform(svgRef.current, zoomRef.current, width, height, target, 0);
  }, [treeData, layout, currentNodeId, width, height, cameraMode]);

  const applyCamera = (mode: 'follow' | 'overview' | 'reset') => {
    if (!svgRef.current || !zoomRef.current || !layout || !treeData) return;
    const viewport: Viewport = { width, height };
    const currentPoint = (currentNodeId && layout.positions.get(currentNodeId)) || layout.positions.get('root')!;
    cameraModeRef.current = mode === 'overview' ? 'manual' : 'follow';
    setCameraMode(mode === 'overview' ? 'manual' : 'follow');

    // Overview frames what playback has already revealed, not the abstract
    // grid of the full tree: otherwise early steps collapse into a corner.
    const target = mode === 'overview'
      ? computeFitTransform(revealedBoundsOr(treeData, layout, currentNodeId), viewport, NODE_RADIUS + 18, 1)
      : computeFocusTransform(currentPoint, viewport, 1, 0.28);
    applyTransform(svgRef.current, zoomRef.current, width, height, target, cameraTransitionMs());
  };

  const currentPath = treeData && currentNodeId ? findNodePath(treeData, currentNodeId) : null;
  const visiblePath = currentPath?.length ? Array.from(currentPath).slice(-10) : [];
  const hiddenPathCount = Math.max(0, (currentPath?.length ?? 0) - visiblePath.length);
  const revealedCount = treeData ? countVisible(treeData) : 0;
  const totalCount = treeData ? countAll(treeData) : 0;
  const totalLevels = layout?.maxLevel ?? 0;
  const currentLevel = Math.min(totalLevels, currentPath?.length ?? 0);
  const answersFound = treeData ? countAnswers(treeData) : 0;
  const progress = totalCount > 0 ? Math.round((revealedCount / totalCount) * 100) : 0;

  return (
    <div style={styles.panel}>
      <div style={styles.panelHeader}>
        <span>回溯搜索树</span>
        <span style={styles.panelHint}>滚轮缩放 · 拖拽平移 · 虚线描边 = 当前路径 · 绿色节点 = 已找到答案 · {totalSteps ? `步骤 ${(stepIndex ?? 0) + 1}/${totalSteps}` : '回到结果'}</span>
      </div>
      <div style={styles.canvas}>
        <div className="legend-compact" aria-label="图例">
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 3 }}><i className="legend-dot" style={{ display: 'inline-block', borderRadius: '50%', background: NODE_COLORS.exploring.fill }} />当前</span>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 3 }}><i className="legend-dot" style={{ display: 'inline-block', borderRadius: '50%', background: NODE_COLORS.valid.fill }} />答案</span>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 3 }}><i className="legend-dot" style={{ display: 'inline-block', borderRadius: '50%', background: NODE_COLORS.backtracked.fill }} />已探索</span>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 3 }}><i className="legend-dot" style={{ display: 'inline-block', borderRadius: '50%', background: '#c9736c' }} />被剪掉</span>
        </div>
        <div style={styles.svgWrap}>
          <svg ref={svgRef} width={width} height={height} style={{ ...styles.svg, display: treeData ? 'block' : 'none' }} role="img" aria-label="括号生成回溯决策树" />
          {!treeData && <div style={styles.placeholder}>请输入 n 值并点击“生成”开始可视化</div>}
          {treeData && (
            <>
              <div style={styles.operationBadge} className="operation-badge" data-operation={operation || 'init'}>{getOperationLabel(operation)}</div>
              <div style={styles.levelBadge} className="level-badge">
                第 {currentLevel} / {totalLevels} 层 · 已展开 {revealedCount} / {totalCount} 个节点 · 已找到 {answersFound} 个答案
                {globalView ? ' · 大 n 只渲染当前节点附近' : ''}
              </div>
              <div style={styles.legend} className="tree-legend" aria-label="节点状态图例">
                <div style={styles.legendTitle}>如何读这棵树</div>
                <LegendItem color={NODE_COLORS.exploring.fill} label="当前所在节点" />
                <LegendItem color={NODE_COLORS.valid.fill} label="已完成的答案" />
                <LegendItem color={NODE_COLORS.backtracked.fill} label="已探索的分支" />
                <LegendItem color={NODE_COLORS.pending.fill} label="尚未探索" />
                <LegendItem color="#c9736c" label="被规则剪掉的选择（虚线）" />
                <div style={styles.legendTitle}>每条边 = 添加一个括号</div>
              </div>
              <div style={styles.cameraControls} className="camera-controls" aria-label="视图控制">
                <button style={{ ...styles.cameraButton, ...(cameraMode === 'follow' ? styles.cameraButtonActive : {}) }} onClick={() => applyCamera('follow')} title="让视图跟随播放中的节点">⌖ 跟随</button>
                <button style={{ ...styles.cameraButton, ...(cameraMode === 'manual' ? styles.cameraButtonActive : {}) }} onClick={() => applyCamera('overview')} title="缩小以查看整棵搜索树">⤢ 整棵树</button>
                <button style={styles.cameraButton} onClick={() => applyCamera('reset')} title="回到 1:1 并居中当前节点">100%</button>
              </div>
            </>
          )}
        </div>
        {treeData && (
          <div style={styles.statusBar} role="status" aria-label="搜索进度">
            <span style={styles.statusNarration}>{narration || '逐步观察递归如何构造合法括号序列。'}</span>
            <div style={styles.progressTrack}><div style={{ ...styles.progressFill, width: `${progress}%` }} /></div>
            <span style={styles.statusCount}>进度 {progress}%</span>
          </div>
        )}
      </div>
      <div style={styles.pathStrip} aria-label={`当前构造路径 ${currentPath || '空路径'}`}>
        {visiblePath.length ? visiblePath.map((char, index) => <span key={`${index}-${char}`} style={{ ...styles.pathToken, ...(char === '(' ? styles.pathTokenOpen : styles.pathTokenClose) }}>{char}</span>) : <span style={styles.pathEmpty}>空路径 ε</span>}
        <span style={styles.pathTail}>{hiddenPathCount ? `…前面 ${hiddenPathCount} 个` : ''} ← 当前构造路径</span>
      </div>
    </div>
  );
}

function LegendItem({ color, label }: { color: string; label: string }) {
  return <div style={styles.legendItem}><span style={{ ...styles.legendDot, backgroundColor: color }} /><span>{label}</span></div>;
}

/**
 * Draws the choices the rules refuse at the current prefix as dashed "ghost"
 * branches. They never exist in the real recursion tree — showing them explains
 * why the tree is smaller than a full binary tree of depth 2n.
 */
function drawPrunedChoices(
  layer: d3.Selection<SVGGElement, unknown, null, undefined>,
  tree: TreeNode,
  currentNodeId: string | null,
  layout: SearchLayout,
  maxPairs: number
): void {
  const current = currentNodeId ? findTreeNode(tree, currentNodeId) : null;
  const currentPoint = currentNodeId ? resolvePointOf(tree, currentNodeId, layout) : null;
  const pruned: PrunedChoice[] = current && currentPoint ? derivePrunedChoices(current.path, maxPairs) : [];
  const step = NODE_GAP / 2;

  const groups = layer.selectAll<SVGGElement, PrunedChoice>('g.pruned-choice')
    .data(pruned, choice => choice.label)
    .join(
      enter => {
        const g = enter.append('g').attr('class', 'pruned-choice').attr('opacity', 0);
        g.append('path').attr('class', 'pruned-link');
        g.append('circle').attr('class', 'pruned-circle').attr('r', NODE_RADIUS - 6)
          .attr('fill', '#fdf6f5').attr('stroke', '#c9736c').attr('stroke-width', 1.5).attr('stroke-dasharray', '4,3');
        g.append('text').attr('class', 'pruned-label').attr('dy', 5).attr('text-anchor', 'middle').attr('font-size', 15).attr('fill', '#b0635c').attr('font-weight', 'bold');
        g.append('text').attr('class', 'pruned-reason').attr('dy', 42).attr('text-anchor', 'middle').attr('font-size', 9).attr('fill', '#a5695f');
        return g;
      },
      update => update,
      exit => exit.remove()
    );
  groups.attr('opacity', 1);

  if (!currentPoint) { groups.remove(); return; }
  const reasonText = (choice: PrunedChoice) => `✕ 不能加 ${choice.label}`;
  groups.each(function(choice) {
    const g = d3.select(this);
    const x = currentPoint.x + (pruned.length > 1 ? (choice.label === '(' ? -step : step) : step);
    const y = currentPoint.y + LEVEL_GAP;
    g.select<SVGPathElement>('.pruned-link')
      .attr('d', linkPath({ source: currentPoint, target: { x, y, level: currentPoint.level + 1 } }))
      .attr('stroke', '#d9a5a0').attr('stroke-width', 1.2).attr('stroke-dasharray', '3,4').attr('fill', 'none');
    g.select<SVGCircleElement>('.pruned-circle').attr('cx', x).attr('cy', y);
    g.select<SVGTextElement>('.pruned-label').attr('x', x).attr('y', y).text(choice.label);
    g.select<SVGTextElement>('.pruned-reason').attr('x', x).attr('y', y).text(reasonText(choice));
  });
}

/**
 * Bounds of the nodes the viewer can actually see. In the large-tree mode that
 * is the current neighborhood, otherwise every revealed node.
 */
function revealedBoundsOr(tree: TreeNode, layout: SearchLayout, currentNodeId: string | null): Bounds {
  const ids = layout.nodeCount > MAX_RENDERED_NODES
    ? Array.from(collectNeighborhoodIds(tree, currentNodeId))
    : collectVisibleIds(tree);
  const found = boundsOfNodes(ids, layout.positions);
  return found ?? layout.bounds;
}

function collectVisibleIds(root: TreeNode): string[] {
  return flattenVisible(root).map(node => node.id);
}

function resolvePointOf(tree: TreeNode, currentNodeId: string | null, layout: SearchLayout): LayoutPoint | null {
  if (!currentNodeId) return null;
  const direct = layout.positions.get(currentNodeId);
  if (direct) return direct;
  const node = findTreeNode(tree, currentNodeId);
  return node ? (layout.positions.get(node.id) ?? null) : null;
}

/** n of the tree, read from its deepest leaf path. */
function maxPairsOf(tree: TreeNode): number {
  let deepest = 0;
  (function walk(node: TreeNode) {
    if (node.path.length > deepest) deepest = node.path.length;
    for (const child of node.children) walk(child);
  })(tree);
  return Math.max(1, deepest / 2);
}

/**
 * Moves the camera through d3-zoom itself so its internal state (used by wheel
 * zoom and drag) stays in sync with what the viewer sees.
 */
function applyTransform(
  svg: SVGSVGElement | null,
  zoom: d3.ZoomBehavior<SVGSVGElement, unknown>,
  width: number,
  height: number,
  target: CameraTransform,
  duration: number
): void {
  if (!svg) return;
  viewportExtent.width = width;
  viewportExtent.height = height;
  const selection = d3.select(svg);
  selection.interrupt();
  const identity = d3.zoomIdentity.translate(target.x, target.y).scale(target.k);
  if (duration > 0) selection.transition().duration(duration).call(zoom.transform, identity);
  else selection.call(zoom.transform, identity);
}

// Extent source shared with the zoom behavior (see the zoom setup effect).
const viewportExtent: Viewport = { width: 600, height: 400 };

function flattenVisible(root: TreeNode): TreeNode[] {
  const out: TreeNode[] = [];
  (function walk(node: TreeNode) {
    if (node.visible === false) return;
    out.push(node);
    for (const child of node.children) walk(child);
  })(root);
  return out;
}

function arrayOfLinks(root: TreeNode): LinkDatum[] {
  const out: LinkDatum[] = [];
  (function walk(node: TreeNode) {
    if (node.visible === false) return;
    for (const child of node.children) {
      if (child.visible !== false) out.push({ source: node, target: child });
      walk(child);
    }
  })(root);
  return out;
}

function countVisible(root: TreeNode): number {
  let count = 0;
  (function walk(node: TreeNode) {
    if (node.visible === false) return;
    count++;
    for (const child of node.children) walk(child);
  })(root);
  return count;
}

function countAll(root: TreeNode): number {
  let count = 0;
  (function walk(node: TreeNode) {
    count++;
    for (const child of node.children) walk(child);
  })(root);
  return count;
}

function countAnswers(root: TreeNode): number {
  let count = 0;
  (function walk(node: TreeNode) {
    if (node.visible === false) return;
    if (node.status === 'valid' || node.status === 'complete') count++;
    for (const child of node.children) walk(child);
  })(root);
  return count;
}

function findNodePath(root: TreeNode, id: string): string | null {
  if (root.id === id) return root.path;
  for (const child of root.children) {
    const result = findNodePath(child, id);
    if (result !== null) return result;
  }
  return null;
}

function findTreeNode(root: TreeNode, id: string): TreeNode | null {
  if (root.id === id) return root;
  for (const child of root.children) {
    const found = findTreeNode(child, id);
    if (found) return found;
  }
  return null;
}

function isOnPath(node: TreeNode, currentNodeId: string, root: TreeNode): boolean {
  let cursor = findTreeNode(root, currentNodeId);
  while (cursor) {
    if (cursor.id === node.id) return true;
    cursor = cursor.parentId ? findTreeNode(root, cursor.parentId) : null;
  }
  return false;
}

function getNodeColor(node: TreeNode, currentNodeId: string | null, currentAction?: string) {
  if (node.id === currentNodeId) return currentAction === 'backtrack' ? NODE_COLORS.backtracking : currentAction === 'complete' ? NODE_COLORS.valid : NODE_COLORS.exploring;
  if (node.status === 'complete' || node.status === 'valid') return NODE_COLORS.valid;
  if (node.status === 'pruned') return NODE_COLORS.pruned;
  if (node.status === 'exploring') return NODE_COLORS.backtracked;
  return NODE_COLORS.pending;
}

function getLinkColor(link: LinkDatum, currentNodeId: string | null, currentAction?: string): string {
  if (link.target.id === currentNodeId) return currentAction === 'backtrack' ? LINK_COLORS.backtracking : LINK_COLORS.active;
  if (link.target.status === 'complete' || link.target.status === 'valid') return LINK_COLORS.valid;
  return LINK_COLORS.default;
}

function isLinkActive(link: LinkDatum, currentNodeId: string | null): boolean { return link.target.id === currentNodeId; }
function getOperationLabel(operation?: string): string { return operation === 'insert' ? '添加括号' : operation === 'return' ? '回溯返回' : operation === 'done' ? '找到答案' : '初始化'; }
