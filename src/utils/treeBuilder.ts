import { TreeNode, GenerationStep } from '../types';

/**
 * Builds a tree structure from generation steps.
 * 
 * @param steps - Array of generation steps from the algorithm
 * @param n - Number of parentheses pairs
 * @returns Root TreeNode of the constructed tree
 */
export function buildTreeFromSteps(steps: GenerationStep[], n: number): TreeNode {
  const nodeMap = new Map<string, TreeNode>();
  
  // Create root node
  const root: TreeNode = {
    id: 'root',
    parentId: null,
    value: '',
    path: '',
    children: [],
    status: 'exploring',
    leftRemaining: n,
    rightRemaining: n
  };
  nodeMap.set('root', root);

  for (const step of steps) {
    if (step.action === 'add_left' || step.action === 'add_right') {
      // Skip root initialization step
      if (step.parentNodeId === null && step.currentString === '') {
        nodeMap.set(step.nodeId, root);
        root.activePath = true;
        continue;
      }

      const parentNode = step.parentNodeId ? nodeMap.get(step.parentNodeId) : root;
      if (!parentNode) continue;

      const newNode: TreeNode = {
        id: step.nodeId,
        parentId: parentNode.id,
        value: step.action === 'add_left' ? '(' : ')',
        path: step.currentString,
        children: [],
        status: 'pending',
        leftRemaining: step.leftRemaining,
        rightRemaining: step.rightRemaining,
        annotation: generateActionAnnotation(step.action),
      };

      // Determine node status and set pruneReason if needed
      const statusInfo = determineNodeStatusWithReason(newNode, n);
      newNode.status = statusInfo.status;
      if (statusInfo.pruneReason) {
        newNode.pruneReason = statusInfo.pruneReason;
        newNode.annotation = statusInfo.pruneReason;
      }

      parentNode.children.push(newNode);
      nodeMap.set(step.nodeId, newNode);
    } else if (step.action === 'complete') {
      const node = nodeMap.get(step.nodeId);
      if (node) {
        node.status = 'valid';
        node.annotation = '✓ 有效';
      }
    }
  }

  applyVisibility(root, new Set(['root']));
  return root;
}

/**
 * Generates annotation text for a node showing remaining bracket counts.
 */
export function generateAnnotation(leftRemaining: number, rightRemaining: number): string {
  return `L:${leftRemaining} R:${rightRemaining}`;
}

/**
 * Generates action annotation text for a node showing the action taken.
 */
export function generateActionAnnotation(action: 'add_left' | 'add_right'): string {
  if (action === 'add_left') {
    return '选左括号 (';
  } else {
    return '选右括号 )';
  }
}

/**
 * Generates edge label for the action taken.
 */
export function generateEdgeLabel(action: 'add_left' | 'add_right'): string {
  return action === 'add_left' ? '添加 (' : '添加 )';
}

/**
 * Determines the status of a tree node based on its path.
 */
export function determineNodeStatus(node: TreeNode, n: number): TreeNode['status'] {
  return determineNodeStatusWithReason(node, n).status;
}

/**
 * Determines the status of a tree node with reason for pruning.
 */
export function determineNodeStatusWithReason(node: TreeNode, n: number): { status: TreeNode['status']; pruneReason?: string } {
  const path = node.path;
  
  // Check if path is complete and valid
  if (path.length === 2 * n) {
    if (isValidPath(path)) {
      return { status: 'valid' };
    }
    return { status: 'pruned', pruneReason: '无效组合' };
  }
  
  // Check if path is invalid (more right than left at any point)
  if (!isValidPrefix(path)) {
    return { status: 'pruned', pruneReason: '右括号过多' };
  }
  
  return { status: 'pending' };
}

/**
 * Checks if a path is a valid complete parentheses combination.
 */
export function isValidPath(path: string): boolean {
  let balance = 0;
  for (const char of path) {
    if (char === '(') balance++;
    else if (char === ')') balance--;
    if (balance < 0) return false;
  }
  return balance === 0;
}

/**
 * Checks if a path prefix is valid (no point has more right than left brackets).
 */
export function isValidPrefix(path: string): boolean {
  let balance = 0;
  for (const char of path) {
    if (char === '(') balance++;
    else if (char === ')') balance--;
    if (balance < 0) return false;
  }
  return true;
}

/**
 * Finds a node by ID in the tree.
 * 
 * @param root - Root node of the tree
 * @param id - ID of the node to find
 * @returns The found TreeNode or null
 */
export function getNodeById(root: TreeNode, id: string): TreeNode | null {
  if (root.id === id) return root;
  
  for (const child of root.children) {
    const found = getNodeById(child, id);
    if (found) return found;
  }
  
  return null;
}

/**
 * Updates tree node statuses up to a given step index.
 * 
 * @param root - Root node of the tree
 * @param steps - All generation steps
 * @param currentStepIndex - Current step index
 */
export function updateTreeStatus(root: TreeNode, steps: GenerationStep[], currentStepIndex: number): void {
  // Rebuild status from the selected snapshot so previous branches remain visibly explored.
  resetNodeStatus(root);
  const visitedIds = new Set<string>();
  const activePathIds = new Set<string>();
  const visibleIds = new Set<string>(['root']);

  // Process steps up to current index
  for (let i = 0; i <= currentStepIndex && i < steps.length; i++) {
    const step = steps[i];
    const node = getNodeById(root, step.nodeId);
    
    if (node) {
      visitedIds.add(node.id);
      visibleIds.add(node.id);
      if (node.parentId) visibleIds.add(node.parentId);
      if (i === currentStepIndex) {
        let active: TreeNode | null = node;
        while (active) {
          activePathIds.add(active.id);
          active = active.parentId ? getNodeById(root, active.parentId) : null;
        }
      }
      if (step.action === 'complete') node.status = 'valid';
      else if (i === currentStepIndex) node.status = 'exploring';
      else if (step.action === 'add_left' || step.action === 'add_right') node.explored = true;
    }
  }
  for (const id of activePathIds) {
    const node = getNodeById(root, id);
    if (node) {
      node.activePath = true;
      visibleIds.add(id);
    }
  }
  applyVisibility(root, visibleIds);
  for (const id of visitedIds) {
    const node = getNodeById(root, id);
    if (node && node.status === 'pending') node.status = 'exploring';
  }
}

function applyVisibility(node: TreeNode, visibleIds: Set<string>): void {
  node.visible = visibleIds.has(node.id);
  for (const child of node.children) applyVisibility(child, visibleIds);
}

function resetNodeStatus(node: TreeNode): void {
  node.status = 'pending';
  node.explored = false;
  node.activePath = false;
  node.visible = false;
  for (const child of node.children) {
    resetNodeStatus(child);
  }
}
