import { describe, expect, it } from 'vitest';
import { computeSearchLayout, boundsOfNodes, derivePrunedChoices } from './treeLayout';
import { buildTreeFromSteps } from './treeBuilder';
import { generateParentheses } from './algorithm';

describe('computeSearchLayout', () => {
  it('drops exactly one level per edge and keeps leaves on distinct columns', () => {
    const { steps } = generateParentheses(3);
    const tree = buildTreeFromSteps(steps, 3);
    const layout = computeSearchLayout(tree, 80, 60);

    for (const [id, point] of layout.positions) {
      if (id === 'root') {
        expect(point.level).toBe(0);
        continue;
      }
      const node = findTreeNode(tree, id)!;
      expect(point.level).toBe(node.path.length);
    }

    expect(layout.maxLevel).toBe(6);
    expect(layout.leafCount).toBe(5);
    const root = layout.positions.get('root')!;
    expect(root.y).toBe(0);
    expect(layout.bounds.minX).toBe(0);
    expect(layout.bounds.maxX - layout.bounds.minX).toBe((layout.leafCount - 1) * 60);
    expect(layout.bounds.maxY).toBe(6 * 80);
  });

  it('keeps the layout independent of playback state so nodes never jump', () => {
    const { steps } = generateParentheses(4);
    const tree = buildTreeFromSteps(steps, 4);
    const a = computeSearchLayout(tree);
    const b = computeSearchLayout(tree);
    expect(Array.from(a.positions.entries())).toEqual(Array.from(b.positions.entries()));
  });

  it('returns the bounding box of the revealed nodes only', () => {
    const { steps } = generateParentheses(2);
    const tree = buildTreeFromSteps(steps, 2);
    const layout = computeSearchLayout(tree);
    const rootBounds = boundsOfNodes(['root'], layout.positions)!;
    expect(rootBounds.minX).toBe(rootBounds.maxX);
    expect(boundsOfNodes([], layout.positions)).toBeNull();
  });
});

describe('derivePrunedChoices', () => {
  it('blocks the right bracket at the empty prefix', () => {
    const choices = derivePrunedChoices('', 3);
    expect(choices.map(choice => choice.label)).toEqual([')']);
    expect(choices[0].reason).toContain('非法');
  });

  it('blocks both choices once every pair is used', () => {
    const choices = derivePrunedChoices('((()))', 3);
    expect(choices.map(choice => choice.label)).toEqual(['(', ')']);
  });

  it('allows both choices at a balanced-but-open prefix', () => {
    expect(derivePrunedChoices('((', 3)).toEqual([]);
    expect(derivePrunedChoices('(()', 3)).toEqual([]);
    expect(derivePrunedChoices('()', 3).map(choice => choice.label)).toEqual([')']);
  });

  it('never prunes a choice that the browser would actually allow', () => {
    const { steps } = generateParentheses(4);
    for (const step of steps) {
      if (step.action !== 'add_left' && step.action !== 'add_right') continue;
      const parentPath = step.currentString.slice(0, -1);
      const pruned = derivePrunedChoices(parentPath, 4);
      expect(pruned.some(choice => choice.label === (step.action === 'add_left' ? '(' : ')'))).toBe(false);
    }
  });
});

function findTreeNode(root: ReturnType<typeof buildTreeFromSteps>, id: string): ReturnType<typeof buildTreeFromSteps> | null {
  if (root.id === id) return root;
  for (const child of root.children) {
    const found = findTreeNode(child, id);
    if (found) return found;
  }
  return null;
}
