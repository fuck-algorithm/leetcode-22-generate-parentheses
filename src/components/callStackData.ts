import type { CallStackFrame, GenerationStep } from '../types';

export function buildCallStack(steps: GenerationStep[], currentStepIndex: number): CallStackFrame[] {
  if (currentStepIndex < 0) return [];
  return steps[currentStepIndex]?.callStack ?? [];
}
