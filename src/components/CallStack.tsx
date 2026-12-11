import { GenerationStep } from '../types';
import { buildCallStack } from './callStackData';

interface CallStackProps {
  steps: GenerationStep[];
  currentStepIndex: number;
}

export function CallStack({ steps, currentStepIndex }: CallStackProps) {
  const stack = buildCallStack(steps, currentStepIndex);
  const current = stack[stack.length - 1];
  const parent = stack.length > 1 ? stack[stack.length - 2] : undefined;
  return (
    <div style={styles.container} aria-label="递归调用栈">
      <div style={styles.header}>
        <span>递归调用栈</span>
        <span style={styles.headerBadge}>{stack.length} 层 · 最深 {current?.depth ?? 0}</span>
      </div>
      {current ? (
        <div style={styles.currentFrame}>
          <div style={styles.currentTitle}>
            <span>当前帧 backtrack(…)</span>
            <span style={styles.depthChip}>#{current.depth}</span>
          </div>
          <div style={styles.paramRow}>
            <Value name="current" value={`"${current.current || 'ε'}"`} tone="string" />
            <Value name="open" value={current.open} tone="num" />
            <Value name="close" value={current.close} tone="num" />
          </div>
          {parent && (
            <div style={styles.parentRow} title="当前帧返回后会恢复到这一帧">
              <span style={styles.parentLabel}>↩ 返回后回到 # {parent.depth}</span>
              <span style={styles.parentValue}>current="{parent.current || 'ε'}" · open={parent.open} · close={parent.close}</span>
            </div>
          )}
        </div>
      ) : <div style={styles.empty}>等待执行…</div>}
      <div style={styles.legendRow}>
        <span>栈顶是正在执行的递归调用；每次“回溯返回”都弹出栈顶，把括号串还原给上一帧。</span>
      </div>
    </div>
  );
}

function Value({ name, value, tone }: { name: string; value: string | number; tone: 'string' | 'num' }) {
  return <span style={styles.param}><span style={styles.paramName}>{name}</span><span style={tone === 'string' ? styles.paramStringValue : styles.paramNumValue}>{value}</span></span>;
}

const styles: Record<string, React.CSSProperties> = {
  container: { backgroundColor: '#1e1e1e', borderRadius: '6px', overflow: 'hidden', fontSize: '11px', border: '1px solid #333' },
  header: { padding: '6px 12px', backgroundColor: '#252526', color: '#ddd', display: 'flex', alignItems: 'center', gap: '6px', borderBottom: '1px solid #333', fontWeight: 600 },
  headerBadge: { marginLeft: 'auto', backgroundColor: '#4a4a4a', color: '#b5cea8', padding: '1px 6px', borderRadius: '3px', fontSize: '9px' },
  currentFrame: { padding: '8px 12px', backgroundColor: '#2a3f38', borderBottom: '1px solid #333' },
  currentTitle: { display: 'flex', alignItems: 'center', gap: 6, color: '#a9dec4', fontFamily: 'Consolas, monospace', fontSize: 11, marginBottom: 6 },
  depthChip: { marginLeft: 'auto', padding: '1px 6px', borderRadius: 3, background: '#3c5a4e', color: '#c8ecdb', fontSize: 9 },
  paramRow: { display: 'flex', flexWrap: 'wrap', gap: 12 },
  param: { display: 'flex', alignItems: 'center', gap: 4, background: 'rgba(0,0,0,.18)', padding: '1px 6px', borderRadius: 3 },
  paramName: { color: '#9cdcfe', fontFamily: 'Consolas, monospace', fontSize: 10 },
  paramStringValue: { color: '#ce9178', fontFamily: 'Consolas, monospace', fontSize: 10 },
  paramNumValue: { color: '#b5cea8', fontFamily: 'Consolas, monospace', fontSize: 10, fontWeight: 600 },
  parentRow: { marginTop: 6, display: 'flex', gap: 6, alignItems: 'center', color: '#8ba79c', fontSize: 9 },
  parentLabel: { flexShrink: 0, fontWeight: 700, color: '#78c6a3' },
  parentValue: { overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' },
  empty: { color: '#888', textAlign: 'center', padding: '12px' },
  legendRow: { padding: '5px 12px 7px', color: '#83938c', fontSize: 9, lineHeight: 1.4, borderTop: '1px solid #303030' }
};
