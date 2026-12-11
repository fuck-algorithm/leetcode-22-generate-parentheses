import { describe, it, expect } from 'vitest';
import * as fc from 'fast-check';
import { generateParentheses, catalanNumber } from './algorithm';

/**
 * Helper function to check if a string is a valid parentheses combination.
 */
function isValidParentheses(s: string): boolean {
  let balance = 0;
  for (const char of s) {
    if (char === '(') balance++;
    else if (char === ')') balance--;
    if (balance < 0) return false;
  }
  return balance === 0;
}

describe('generateParentheses', () => {
  /**
   * **Feature: parentheses-generator-visualization, Property 9: Results Collection Completeness**
   * *For any* completed algorithm run with input n, the results list SHALL contain exactly
   * the Catalan number C(n) valid combinations, where C(n) = (2n)! / ((n+1)! * n!).
   * **Validates: Requirements 4.3, 4.4**
   */
  it('Property 9: should generate exactly Catalan(n) valid combinations', () => {
    fc.assert(
      fc.property(fc.integer({ min: 1, max: 8 }), (n) => {
        const { steps, results } = generateParentheses(n);
        const expectedCount = catalanNumber(n);
        
        // Check count matches Catalan number
        expect(results.length).toBe(expectedCount);
        
        // Check all results are valid
        for (const result of results) {
          expect(result.length).toBe(2 * n);
          expect(isValidParentheses(result)).toBe(true);
        }
        
        // Every visual step carries a semantic operation, narration and code anchor.
        expect(steps.every(step => step.operation && step.narration.trim() && step.anchorIds.length > 0)).toBe(true);
        expect(steps.every(step => step.callStack.length === step.callStack[step.callStack.length - 1].depth + 1)).toBe(true);

        // Check no duplicates
        const uniqueResults = new Set(results);
        expect(uniqueResults.size).toBe(results.length);
      }),
      { numRuns: 100 }
    );
  });

  it('should generate correct results for n=1', () => {
    const { results } = generateParentheses(1);
    expect(results).toEqual(['()']);
  });

  it('should generate correct results for n=2', () => {
    const { results } = generateParentheses(2);
    expect(results.sort()).toEqual(['(())', '()()'].sort());
  });

  it('should generate correct results for n=3', () => {
    const { results } = generateParentheses(3);
    expect(results.length).toBe(5);
    expect(results.sort()).toEqual(['((()))', '(()())', '(())()', '()(())', '()()()'].sort());
  });
});

describe('semantic animation snapshots', () => {
  it('records a real recursion stack and restores the parent frame on backtrack', () => {
    const { steps } = generateParentheses(2);
    const add = steps.find(step => step.action === 'add_left' && step.currentString === '((');
    const backtrack = steps.find(step => step.action === 'backtrack' && step.currentString === '(');
    expect(add?.callStack.map(frame => frame.current)).toEqual(['', '(', '((']);
    expect(backtrack?.callStack.map(frame => frame.current)).toEqual(['', '(']);
  });

  it('assigns non-empty, distinct narration to adjacent steps', () => {
    const { steps } = generateParentheses(3);
    expect(steps.every(step => step.operation && step.anchorIds.length > 0 && step.narration.length > 10)).toBe(true);
    expect(steps.every((step, index) => index === 0 || step.narration !== steps[index - 1].narration)).toBe(true);
  });
});

describe('catalanNumber', () => {
  it('should calculate correct Catalan numbers', () => {
    expect(catalanNumber(0)).toBe(1);
    expect(catalanNumber(1)).toBe(1);
    expect(catalanNumber(2)).toBe(2);
    expect(catalanNumber(3)).toBe(5);
    expect(catalanNumber(4)).toBe(14);
    expect(catalanNumber(5)).toBe(42);
    expect(catalanNumber(6)).toBe(132);
    expect(catalanNumber(7)).toBe(429);
    expect(catalanNumber(8)).toBe(1430);
  });
});
