import { GenerationStep } from '../types';
import { getDecisionSummary } from './decisionData';

interface DecisionPanelProps {
  step: GenerationStep | null;
  n: number;
  prevStep?: GenerationStep | null;
}

export function DecisionPanel({ step, n, prevStep = null }: DecisionPanelProps) {
  const summary = getDecisionSummary(step, n);
  const previousPath = prevStep?.currentString ?? '';
  const change = describeChange(previousPath, summary.path, step?.action);
  return (
    <section style={styles.panel} aria-label="当前决策">
      <header style={styles.header}><span style={styles.eyebrow}>当前决策</span><span style={styles.step}>{step ? step.id.replace('step-', '步骤 ') : '准备开始'}</span></header>
      <div style={styles.pathLabel}>正在构造的括号串 <span style={styles.changeTag}>{change.text}</span></div>
      <div style={styles.path} aria-label={`当前路径 ${summary.path || '空'}`}>
        {Array.from(summary.path).map((char, index) => <span key={`${index}-${char}`} style={{ ...styles.token, ...(char === '(' ? styles.openToken : styles.closeToken), ...(change.index === index && change.kind === 'added' ? styles.tokenAdded : {}), ...(change.kind === 'removed' && index === Array.from(previousPath).length - 1 ? styles.tokenRemoved : {}) }}>{char}</span>)}
        {!summary.path.length && <span style={styles.emptyPath}>空路径 ε</span>}
        {!change.index && <span style={styles.cursor} aria-hidden="true">▏</span>}
      </div>
      <div style={styles.counts}>
        <Count label="左括号 (" used={summary.usedOpen} remaining={summary.remainingOpen} total={n} />
        <Count label="右括号 )" used={summary.usedClose} remaining={summary.remainingClose} total={n} />
      </div>
      <div style={styles.rules}>
        <Rule allowed={summary.canAddOpen} title="添加左括号 (" condition={`open < ${n}：${summary.usedOpen} < ${n}`} />
        <Rule allowed={summary.canAddClose} title="添加右括号 )" condition={`close < open：${summary.usedClose} < ${summary.usedOpen}`} />
      </div>
      <p style={styles.explanation} aria-live="polite">{summary.decision}</p>
      <footer style={styles.footer}>
        <span>已找到 <strong>{summary.resultCount}</strong> 个答案</span>
        <span>终止条件：长度 = {2 * n}</span>
      </footer>
    </section>
  );
}

type ChangeKind = 'added' | 'removed' | 'complete' | 'same';
interface Change { kind: ChangeKind; index: number; text: string }

function describeChange(previousPath: string, path: string, action?: string): Change {
  if (action === 'backtrack' && previousPath.length > path.length && previousPath.slice(0, path.length) === path) {
    return { kind: 'removed', index: path.length, text: `撤销「${previousPath.slice(-1)}」` };
  }
  if (path.length > previousPath.length && path.slice(0, previousPath.length) === previousPath) {
    return { kind: 'added', index: path.length - 1, text: `新增「${path.slice(-1)}」` };
  }
  if (action === 'complete') return { kind: 'complete', index: -1, text: '收录为答案' };
  return { kind: 'same', index: -1, text: '' };
}

function Count({ label, used, remaining, total }: { label: string; used: number; remaining: number; total: number }) {
  const pct = total > 0 ? Math.min(100, (used / total) * 100) : 0;
  return (
    <div style={styles.count}>
      <span>{label}</span>
      <strong>{used} 已用<small> / {total}</small></strong>
      <span style={styles.countTrack}><span style={{ ...styles.countFill, width: `${pct}%` }} /></span>
      <small>{remaining} 剩余</small>
    </div>
  );
}

function Rule({ allowed, title, condition }: { allowed: boolean; title: string; condition: string }) {
  return <div className={allowed ? 'allowed-rule' : 'blocked-rule'} style={{ ...styles.rule, ...(allowed ? styles.allowedRule : styles.blockedRule) }}>
    <span style={styles.ruleMark} aria-hidden="true">{allowed ? '✓' : '×'}</span><span><strong>{title}</strong><small>{condition} · {allowed ? '可以选' : '被规则挡住'}</small></span>
  </div>;
}

const styles: Record<string, React.CSSProperties> = {
  panel: { padding: '12px', background: '#fff', border: '1px solid #dce7e3', borderRadius: 10, boxShadow: '0 2px 8px rgba(25,70,58,.06)', color: '#1d302b', flexShrink: 0 },
  header: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 },
  eyebrow: { fontSize: 13, fontWeight: 750 },
  step: { fontSize: 10, color: '#61736d', background: '#f0f5f3', borderRadius: 999, padding: '3px 8px' },
  pathLabel: { display: 'flex', alignItems: 'center', gap: 6, color: '#61736d', fontSize: 10, marginBottom: 5 },
  changeTag: { marginLeft: 'auto', padding: '1px 7px', borderRadius: 999, background: '#f1f7f4', color: '#2d7a63', fontWeight: 700, fontSize: 9 },
  path: { minHeight: 42, display: 'flex', alignItems: 'center', gap: 3, padding: '6px 8px', background: '#f6f9f8', borderRadius: 7, border: '1px solid #e4ece9', overflow: 'hidden' },
  token: { display: 'inline-flex', width: 23, height: 28, alignItems: 'center', justifyContent: 'center', borderRadius: 5, font: '700 18px ui-monospace, monospace', transition: 'background-color .2s, color .2s' },
  openToken: { color: '#fff', background: '#2d896d' },
  closeToken: { color: '#264a40', background: '#c7e4d9' },
  tokenAdded: { boxShadow: '0 0 0 2px #ffb300, 0 0 10px rgba(255,179,0,.45)' },
  tokenRemoved: { background: '#f3e6e4', color: '#b9675f', textDecoration: 'line-through' },
  emptyPath: { color: '#84948e', font: '12px ui-monospace, monospace' },
  cursor: { color: '#278568', fontSize: 17 },
  counts: { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, marginTop: 9 },
  count: { display: 'grid', gridTemplateColumns: '1fr auto', gap: '3px 6px', padding: '7px 8px', background: '#f7faf9', borderRadius: 7, fontSize: 10 },
  countTrack: { gridColumn: '1 / 3', height: 4, borderRadius: 2, background: '#e3ebe8', overflow: 'hidden' },
  countFill: { display: 'block', height: '100%', borderRadius: 2, background: '#4b9b7b', transition: 'width .3s ease' },
  rules: { display: 'grid', gap: 6, marginTop: 9 },
  rule: { display: 'flex', gap: 8, alignItems: 'center', padding: '7px 8px', borderRadius: 7, fontSize: 10 },
  allowedRule: { background: '#eef7f2', border: '1px solid #d5eadf' },
  blockedRule: { background: '#f5f6f6', border: '1px solid #e4e7e6', color: '#74817d' },
  ruleMark: { width: 17, height: 17, display: 'grid', placeItems: 'center', flexShrink: 0, borderRadius: '50%', background: '#fff', fontWeight: 800 },
  explanation: { margin: '9px 0 0', padding: '8px 9px', borderLeft: '3px solid #4b9b7b', borderRadius: '0 6px 6px 0', background: '#f4f8f6', color: '#314b42', fontSize: 10, lineHeight: 1.5 },
  footer: { display: 'flex', justifyContent: 'space-between', gap: 6, marginTop: 8, color: '#71807b', fontSize: 9 }
};
