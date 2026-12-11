import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import { TreeVisualization } from './TreeVisualization';
import { buildTreeFromSteps, updateTreeStatus } from '../utils/treeBuilder';
import { generateParentheses } from '../utils/algorithm';

function renderAt(n: number, stepIndex: number, props: Partial<React.ComponentProps<typeof TreeVisualization>> = {}) {
  const { steps } = generateParentheses(n);
  const tree = buildTreeFromSteps(steps, n);
  updateTreeStatus(tree, steps, stepIndex);
  const step = steps[stepIndex];
  const view = render(<TreeVisualization treeData={tree} currentNodeId={step.nodeId} width={720} height={520}
    currentAction={step.action} narration={step.narration} operation={step.operation}
    stepIndex={stepIndex} totalSteps={steps.length} {...props} />);
  return { ...view, steps, tree, step };
}

describe('TreeVisualization teaching cues', () => {
  it('explains the tree legend, current operation and path without duplicate action chips', () => {
    const { container } = renderAt(2, 1);
    expect(screen.getByText('回溯搜索树')).toBeTruthy();
    expect(screen.getByText('当前所在节点')).toBeTruthy();
    expect(screen.getByText('已探索的分支')).toBeTruthy();
    expect(screen.getByText('被规则剪掉的选择（虚线）')).toBeTruthy();
    expect(screen.getByText('添加括号')).toBeTruthy();
    expect(screen.getByLabelText('当前构造路径 (')).toBeTruthy();
    expect(document.querySelector('.action-indicator')).toBeNull();
    // Root + the node just added by step 1.
    expect(container.querySelectorAll('g.node').length).toBe(2);
  });

  it('renders the refused choice as a dashed ghost branch so pruning is visible', () => {
    const { container } = renderAt(3, 0);
    const ghost = container.querySelectorAll('g.pruned-choice');
    expect(ghost.length).toBe(1);
    expect(ghost[0].querySelector('.pruned-label')?.textContent).toBe(')');
    expect(ghost[0].querySelector('.pruned-reason')?.textContent).toContain('不能加');
  });

  it('shows both refused choices once a full pairing is reached', () => {
    const { container, steps } = renderAt(2, 0);
    const completeIndex = steps.findIndex(step => step.action === 'complete');
    const atEnd = renderAt(2, completeIndex);
    expect(container.querySelectorAll('g.node').length).toBeGreaterThan(0);
    expect(atEnd.container.querySelectorAll('g.pruned-choice').length).toBe(2);
  });

  it('reports how much of the search tree has been revealed', () => {
    renderAt(3, 9);
    expect(screen.getByText(/已展开/)).toBeTruthy();
    expect(screen.getByText(/已找到 1 个答案/)).toBeTruthy();
  });
});
