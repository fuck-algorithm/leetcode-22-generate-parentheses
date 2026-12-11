import { CallStackFrame, GenerationStep } from '../types';

let stepCounter = 0;
let nodeCounter = 0;

/**
 * Generates all valid parentheses combinations and records each step.
 * Uses backtracking algorithm to explore all possibilities.
 * 
 * @param n - Number of parentheses pairs to generate
 * @returns Array of GenerationStep objects representing the algorithm execution
 */
export function generateParentheses(n: number): { steps: GenerationStep[]; results: string[] } {
  const steps: GenerationStep[] = [];
  const results: string[] = [];
  stepCounter = 0;
  nodeCounter = 0;
  const initialCallStack: CallStackFrame[] = [{ depth: 0, current: '', open: 0, close: 0, max: n }];

  // Create root node step (entering backtrack function)
  const rootNodeId = 'root';
  steps.push({
    id: `step-${stepCounter++}`,
    action: 'add_left',
    operation: 'init',
    narration: `初始化空路径：还需放入 ${n} 对括号，递归从左括号开始构造。`,
    anchorIds: ['backtrack-signature'],
    callStack: initialCallStack,
    currentString: '',
    leftRemaining: n,
    rightRemaining: n,
    nodeId: rootNodeId,
    parentNodeId: null,
    isValid: true,
    codeLine: 8,  // Line: private void backtrack(...)
    callStackDepth: 0,
    variables: {
      current: '',
      open: 0,
      close: 0,
      max: n,
      resultSnapshot: []
    },
    changedVariable: null
  });

  backtrack('', 0, 0, n, steps, results, rootNodeId, 0, initialCallStack);

  return { steps, results };
}

function backtrack(
  current: string,
  open: number,      // Used left brackets
  close: number,     // Used right brackets
  max: number,       // n value
  steps: GenerationStep[],
  results: string[],
  parentNodeId: string,
  depth: number,
  callStack: CallStackFrame[]
): void {
  const leftRemaining = max - open;
  const rightRemaining = max - close;

  // Base case: string is complete (length == max * 2)
  if (current.length === max * 2) {
    results.push(current);
    steps.push({
      id: `step-${stepCounter++}`,
      action: 'complete',
      operation: 'done',
      narration: `路径 ${current} 已包含 ${2 * max} 个括号且左右匹配，因此收录为一个答案。`,
      anchorIds: ['result-add'],
      callStack,
      currentString: current,
      leftRemaining: 0,
      rightRemaining: 0,
      nodeId: parentNodeId,
      parentNodeId: null,
      isValid: true,
      codeLine: 11,  // Line: result.add(current.toString());
      callStackDepth: depth,
      variables: {
        current,
        open,
        close,
        max,
        resultSnapshot: [...results]
      },
      changedVariable: 'result'
    });
    return;
  }

  // Try adding left bracket (if open < max)
  if (open < max) {
    const newNodeId = `node-${nodeCounter++}`;
    const newString = current + '(';
    const newOpen = open + 1;
    const childCallStack = [...callStack, { depth: depth + 1, current: newString, open: newOpen, close, max }];

    // Step for current.append('(')
    steps.push({
      id: `step-${stepCounter++}`,
      action: 'add_left',
      operation: 'insert',
      narration: `在路径 ${current || 'ε'} 末尾添加“(”，因为左括号尚未用完，后续才有机会闭合配对。`,
      anchorIds: ['append-left'],
      callStack: childCallStack,
      currentString: newString,
      leftRemaining: max - newOpen,
      rightRemaining: rightRemaining,
      nodeId: newNodeId,
      parentNodeId: parentNodeId,
      isValid: true,
      codeLine: 16,  // Line: current.append('(');
      callStackDepth: depth,
      variables: {
        current: newString,
        open: newOpen,
        close,
        max,
        resultSnapshot: [...results]
      },
      changedVariable: 'current'
    });

    backtrack(newString, newOpen, close, max, steps, results, newNodeId, depth + 1, childCallStack);

    // Backtrack step: current.deleteCharAt(...)
    steps.push({
      id: `step-${stepCounter++}`,
      action: 'backtrack',
      operation: 'return',
      narration: `当前子分支已探索完，撤销末尾括号并恢复父路径 ${current || 'ε'}，再尝试另一种选择。`,
      anchorIds: ['delete-last'],
      callStack,
      currentString: current,
      leftRemaining: leftRemaining,
      rightRemaining: rightRemaining,
      nodeId: parentNodeId,
      parentNodeId: null,
      isValid: true,
      codeLine: 18,  // Line: current.deleteCharAt(current.length() - 1);
      callStackDepth: depth,
      variables: {
        current,
        open,
        close,
        max,
        resultSnapshot: [...results]
      },
      changedVariable: 'current'
    });
  }

  // Try adding right bracket (if close < open)
  if (close < open) {
    const newNodeId = `node-${nodeCounter++}`;
    const newString = current + ')';
    const newClose = close + 1;
    const childCallStack = [...callStack, { depth: depth + 1, current: newString, open, close: newClose, max }];

    // Step for current.append(')')
    steps.push({
      id: `step-${stepCounter++}`,
      action: 'add_right',
      operation: 'insert',
      narration: `在路径 ${current} 末尾添加“)”，因为已有未闭合的左括号可匹配，前缀始终保持合法。`,
      anchorIds: ['append-right'],
      callStack: childCallStack,
      currentString: newString,
      leftRemaining: leftRemaining,
      rightRemaining: max - newClose,
      nodeId: newNodeId,
      parentNodeId: parentNodeId,
      isValid: true,
      codeLine: 22,  // Line: current.append(')');
      callStackDepth: depth,
      variables: {
        current: newString,
        open,
        close: newClose,
        max,
        resultSnapshot: [...results]
      },
      changedVariable: 'current'
    });

    backtrack(newString, open, newClose, max, steps, results, newNodeId, depth + 1, childCallStack);

    // Backtrack step: current.deleteCharAt(...)
    steps.push({
      id: `step-${stepCounter++}`,
      action: 'backtrack',
      operation: 'return',
      narration: `当前子分支已探索完，撤销末尾括号并恢复父路径 ${current || 'ε'}，再尝试另一种选择。`,
      anchorIds: ['delete-last'],
      callStack,
      currentString: current,
      leftRemaining: leftRemaining,
      rightRemaining: rightRemaining,
      nodeId: parentNodeId,
      parentNodeId: null,
      isValid: true,
      codeLine: 24,  // Line: current.deleteCharAt(current.length() - 1);
      callStackDepth: depth,
      variables: {
        current,
        open,
        close,
        max,
        resultSnapshot: [...results]
      },
      changedVariable: 'current'
    });
  }
}

/**
 * Calculate the Catalan number C(n) = (2n)! / ((n+1)! * n!)
 * This gives the count of valid parentheses combinations for n pairs.
 */
export function catalanNumber(n: number): number {
  if (n <= 0) return 1;
  
  let result = 1;
  for (let i = 0; i < n; i++) {
    result = result * 2 * (2 * i + 1) / (i + 2);
  }
  return Math.round(result);
}
