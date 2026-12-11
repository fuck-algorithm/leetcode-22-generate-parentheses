import { describe, expect, it } from 'vitest';
import { generateParentheses } from '../utils/algorithm';
import { buildCallStack } from './callStackData';

describe('buildCallStack', () => {
  it('replays the actual recursive frames, including parent restoration after return', () => {
    const { steps } = generateParentheses(2);
    const deepBranch = steps.findIndex(step => step.action === 'add_left' && step.currentString === '((');
    const returnToParent = steps.findIndex(step => step.action === 'backtrack' && step.currentString === '(');

    expect(buildCallStack(steps, deepBranch).map(frame => frame.current)).toEqual(['', '(', '((']);
    expect(buildCallStack(steps, returnToParent).map(frame => frame.current)).toEqual(['', '(']);
  });

  it('returns no frames for an invalid step index', () => {
    expect(buildCallStack([], 0)).toEqual([]);
    expect(buildCallStack(generateParentheses(1).steps, -1)).toEqual([]);
  });
});
