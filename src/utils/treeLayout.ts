import type { TreeNode } from '../types';
import type { Bounds } from './treeCamera';

export interface LayoutPoint {
  x: number;
  y: number;
  level: number;
}

export interface SearchLayout {
  positions: Map<string, LayoutPoint>;
  maxLevel: number;
  leafCount: number;
  nodeCount: number;
  bounds: Bounds;
}

/**
 * Lays out the full backtracking search tree on a fixed grid:
 * every edge drops exactly one level, every leaf gets its own column.
 *
 * Because the layout does not depend on the viewport, nodes never move when the
 * panel is resized or when the animation is replayed — the camera moves instead.
 */
export function computeSearchLayout(
  root: TreeNode,
  levelGap = 78,
  nodeGap = 62
): SearchLayout {
  const positions = new Map<string, LayoutPoint>();
  let leafSlot = 0;
  let maxLevel = 0;

  function visit(node: TreeNode, level: number): number {
    maxLevel = Math.max(maxLevel, level);
    let x: number;
    if (node.children.length === 0) {
      x = leafSlot++ * nodeGap;
    } else {
      const childXs = node.children.map(child => visit(child, level + 1));
      x = (Math.min(...childXs) + Math.max(...childXs)) / 2;
    }
    positions.set(node.id, { x, y: level * levelGap, level });
    return x;
  }

  visit(root, 0);

  const points = Array.from(positions.values());
  const minX = Math.min(...points.map(point => point.x));
  const maxX = Math.max(...points.map(point => point.x));
  const minY = Math.min(...points.map(point => point.y));
  const maxY = Math.max(...points.map(point => point.y));

  return {
    positions,
    maxLevel,
    leafCount: leafSlot,
    nodeCount: positions.size,
    bounds: { minX, minY, maxX, maxY }
  };
}

/**
 * Bounding box of the subset of nodes that playback has revealed so far.
 */
export function boundsOfNodes(
  nodeIds: string[],
  positions: Map<string, LayoutPoint>
): Bounds | null {
  const visible = nodeIds
    .map(id => positions.get(id))
    .filter((point): point is LayoutPoint => Boolean(point));
  if (visible.length === 0) return null;
  const xs = visible.map(point => point.x);
  const ys = visible.map(point => point.y);
  return {
    minX: Math.min(...xs),
    minY: Math.min(...ys),
    maxX: Math.max(...xs),
    maxY: Math.max(...ys)
  };
}

export interface PrunedChoice {
  label: '(' | ')';
  reason: string;
}

/**
 * The choices the algorithm refuses at a given prefix.
 *
 * These branches never become nodes, which is exactly why the search tree is
 * smaller than a full binary tree — the pruning cuts them before they exist.
 * Surfacing them lets the viewer see the rule, not just its result.
 */
export function derivePrunedChoices(path: string, maxPairs: number): PrunedChoice[] {
  const open = countChar(path, '(');
  const close = path.length - open;
  const choices: PrunedChoice[] = [];
  if (open >= maxPairs) {
    choices.push({ label: '(', reason: `左括号已用完（open = ${open}）` });
  }
  if (close >= open) {
    choices.push({ label: ')', reason: `会先出现 ) 使前缀非法（close = ${close} ≥ open = ${open}）` });
  }
  return choices;
}

function countChar(text: string, char: string): number {
  let count = 0;
  for (const candidate of text) if (candidate === char) count++;
  return count;
}

/**
 * Node ids worth drawing when the tree is too large to render completely:
 * the current node, its path back to the root, their direct children and
 * siblings. This keeps the "where am I / what did I pick / what can I pick next"
 * story intact at a cost that keeps the animation at an interactive frame rate.
 */
export function collectNeighborhoodIds(root: TreeNode, currentNodeId: string | null): Set<string> {
  const ids = new Set<string>();
  const current = currentNodeId ? findTreeNodeById(root, currentNodeId) : root;
  if (!current) return ids;
  let cursor: TreeNode | null = current;
  while (cursor) {
    ids.add(cursor.id);
    for (const child of cursor.children) ids.add(child.id);
    const parent: TreeNode | null = cursor.parentId ? findTreeNodeById(root, cursor.parentId) : null;
    for (const sibling of parent?.children ?? []) ids.add(sibling.id);
    cursor = parent;
  }
  return ids;
}

function findTreeNodeById(root: TreeNode, id: string): TreeNode | null {
  if (root.id === id) return root;
  for (const child of root.children) {
    const found = findTreeNodeById(child, id);
    if (found) return found;
  }
  return null;
}
