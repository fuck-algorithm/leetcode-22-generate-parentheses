interface ResultsPanelProps {
  results: string[];
  isComplete?: boolean;
}

export function ResultsPanel({ results, isComplete: _isComplete = false }: ResultsPanelProps) {
  void _isComplete; // Reserved for future use
  return (
    <div style={styles.container}>
      <div style={styles.header}>
        <span style={styles.title}>✓ 结果</span>
        <span style={styles.count}>{results.length} 个</span>
      </div>
      <div style={styles.list} aria-label={`已收录的答案 ${results.length} 个`}>
        {results.length === 0 ? (
          <span style={styles.empty}>还没有答案，继续播放</span>
        ) : (
          results.map((result, index) => (
            <span key={`${index}-${result}`} style={isBalanced(result) ? styles.item : styles.itemInvalid}>{result}</span>
          ))
        )}
      </div>
    </div>
  );
}

function isBalanced(text: string): boolean {
  let balance = 0;
  for (const char of text) {
    balance += char === '(' ? 1 : -1;
    if (balance < 0) return false;
  }
  return balance === 0;
}

const styles: Record<string, React.CSSProperties> = {
  container: {
    padding: '8px 12px',
    backgroundColor: '#fff',
    borderRadius: '8px',
    boxShadow: '0 2px 4px rgba(0,0,0,0.1)',
    display: 'flex',
    flexDirection: 'column',
    minHeight: 0,
    maxHeight: 220,
  },
  header: {
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
    marginBottom: '6px',
    flexShrink: 0,
  },
  title: {
    fontSize: '12px',
    color: '#2e7d32',
  },
  count: {
    fontSize: '11px',
    color: '#888',
  },
  list: {
    display: 'flex',
    flexWrap: 'wrap',
    gap: '6px',
    overflowY: 'auto',
    minHeight: 0,
    alignContent: 'flex-start',
  },
  item: {
    padding: '2px 6px',
    fontSize: '11px',
    fontFamily: 'monospace',
    backgroundColor: '#e8f5e9',
    color: '#2e7d32',
    borderRadius: '3px',
  },
  itemInvalid: {
    padding: '2px 6px',
    fontSize: '11px',
    fontFamily: 'monospace',
    backgroundColor: '#fdecea',
    color: '#c62828',
    borderRadius: '3px',
  },
  empty: {
    color: '#9bb1a8',
    fontSize: '11px',
  }
};
