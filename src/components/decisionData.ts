import type { GenerationStep } from '../types';

export interface DecisionSummary {
  path: string;
  usedOpen: number;
  usedClose: number;
  remainingOpen: number;
  remainingClose: number;
  canAddOpen: boolean;
  canAddClose: boolean;
  decision: string;
  resultCount: number;
}

export function getDecisionSummary(step: GenerationStep | null, n: number): DecisionSummary {
  const usedOpen = step?.variables.open ?? 0;
  const usedClose = step?.variables.close ?? 0;
  const remainingOpen = step?.leftRemaining ?? n;
  const remainingClose = step?.rightRemaining ?? n;
  const canAddOpen = remainingOpen > 0;
  const canAddClose = usedClose < usedOpen;
  let decision: string;
  if (step?.action === 'complete') decision = '左右括号都已用完，当前前缀合法，加入答案。';
  else if (step?.action === 'backtrack') decision = `这个分支已经探索完，撤销最后一个括号，回到「${step.currentString || '空路径'}」继续尝试。`;
  else if (step?.action === 'add_left') decision = canAddOpen
    ? `还剩 ${remainingOpen} 个左括号，因此可以继续添加 “(”。`
    : '左括号已经用完，不能再添加 “(”。';
  else if (step?.action === 'add_right') decision = usedClose <= usedOpen
    ? `刚添加了 “)”。添加前必须满足 close < open；现在 open=${usedOpen}、close=${usedClose}，前缀仍然合法。`
    : '没有未配对的左括号，这个右括号会让前缀非法。';
  else decision = `从空路径开始；每次只在规则允许时添加括号，共需放入 ${n} 对。`;

  return { path: step?.currentString ?? '', usedOpen, usedClose, remainingOpen, remainingClose, canAddOpen, canAddClose, decision,
    resultCount: step?.variables.resultSnapshot.length ?? 0 };
}
