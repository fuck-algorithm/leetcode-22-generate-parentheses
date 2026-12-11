import { describe, expect, it } from 'vitest';
import { getDecisionSummary } from './decisionData';
import { generateParentheses } from '../utils/algorithm';

describe('getDecisionSummary', () => {
  const steps = generateParentheses(1).steps;

  it('explains that adding a right bracket is safe only after an unmatched left bracket', () => {
    const step = steps.find(item => item.action === 'add_right')!;
    const summary = getDecisionSummary(step, 1);
    expect(summary.path).toBe('()');
    expect(summary.canAddOpen).toBe(false);
    expect(summary.canAddClose).toBe(false);
    expect(summary.decision).toContain('close < open');
    expect(summary.decision).toContain('前缀仍然合法');
  });

  it('preserves zero remaining counts and explains a completed answer', () => {
    const complete = steps.find(step => step.action === 'complete')!;
    const summary = getDecisionSummary(complete, 1);
    expect(summary.remainingOpen).toBe(0);
    expect(summary.remainingClose).toBe(0);
    expect(summary.decision).toContain('加入答案');
    expect(summary.resultCount).toBe(1);
  });

  it('blocks closing parentheses when no opening parenthesis is unmatched', () => {
    const summary = getDecisionSummary(null, 1);
    expect(summary.canAddClose).toBe(false);
    expect(summary.decision).toContain('空路径');
  });
});
