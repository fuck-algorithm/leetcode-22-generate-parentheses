import React from 'react';

export const styles: Record<string, React.CSSProperties> = {
  svg: {
    backgroundColor: '#fafafa',
    borderRadius: '8px',
    width: '100%',
    height: '100%'
  },
  panel: {
    height: '100%',
    minHeight: 0,
    display: 'flex',
    flexDirection: 'column' as const,
    gap: '8px',
    padding: '10px',
    background: '#f3f7f5',
    borderRadius: 10,
    border: '1px solid #dfe9e5',
    boxShadow: '0 2px 8px rgba(28,60,50,.06)',
    overflow: 'hidden'
  },
  panelHeader: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', color: '#29483e', fontSize: 11, fontWeight: 700, flexShrink: 0 },
  panelHint: { color: '#708079', fontSize: 9, fontWeight: 400 },
  canvas: { position: 'relative' as const, flex: 1, minHeight: 0, overflow: 'hidden', background: '#fff', borderRadius: 8, border: '1px solid #e3ebe8', display: 'flex', flexDirection: 'column' as const },
  pathStrip: { display: 'flex', alignItems: 'center', gap: 4, minHeight: 38, padding: '6px 8px', borderRadius: 7, background: '#fff', border: '1px solid #e0e9e5', overflow: 'hidden', flexShrink: 0 },
  pathToken: { width: 22, height: 25, display: 'grid', placeItems: 'center', borderRadius: 5, border: '1px solid #cfe4da', background: '#e4f1eb', color: '#1e6e56', font: '700 16px ui-monospace,monospace' },
  pathTokenOpen: { background: '#2d896d', borderColor: '#2d896d', color: '#fff' },
  pathTokenClose: { background: '#c7e4d9', borderColor: '#aed4c5', color: '#264a40' },
  pathEmpty: { color: '#82928b', fontSize: 10 },
  pathTail: { marginLeft: 4, color: '#73827b', fontSize: 9, whiteSpace: 'nowrap' as const },
  placeholder: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    height: '100%',
    color: '#999',
    fontSize: '14px',
    backgroundColor: '#fafafa',
    borderRadius: '8px'
  },
  legend: {
    position: 'absolute' as const,
    top: '10px',
    right: '10px',
    backgroundColor: 'rgba(255,255,255,0.95)',
    padding: '8px 12px',
    borderRadius: '6px',
    boxShadow: '0 2px 8px rgba(0,0,0,0.1)',
    fontSize: '11px',
    display: 'flex',
    flexDirection: 'column' as const,
    gap: '4px',
    zIndex: 10
  },
  legendTitle: {
    fontWeight: 600,
    marginBottom: '4px',
    color: '#333'
  },
  legendItem: {
    display: 'flex',
    alignItems: 'center',
    gap: '6px'
  },
  legendDot: {
    width: '10px',
    height: '10px',
    borderRadius: '50%'
  },
  actionIndicator: {
    position: 'absolute' as const,
    bottom: '52px',
    left: '50%',
    transform: 'translateX(-50%)',
    backgroundColor: 'rgba(33, 150, 243, 0.95)',
    color: '#fff',
    padding: '8px 16px',
    borderRadius: '20px',
    fontSize: '13px',
    fontWeight: 500,
    boxShadow: '0 2px 8px rgba(33, 150, 243, 0.3)',
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
    zIndex: 10
  },
  operationBadge: {
    position: 'absolute' as const,
    top: '10px',
    left: '10px',
    padding: '5px 10px',
    borderRadius: '999px',
    backgroundColor: '#287b75',
    color: '#fff',
    fontSize: '11px',
    fontWeight: 700,
    zIndex: 10
  },
  narration: {
    position: 'absolute' as const,
    left: '12px',
    right: '12px',
    bottom: '10px',
    padding: '8px 12px',
    borderRadius: '6px',
    backgroundColor: 'rgba(255,255,255,.96)',
    color: '#243b35',
    boxShadow: '0 2px 8px rgba(0,0,0,.1)',
    fontSize: '12px',
    lineHeight: 1.45,
    zIndex: 10
  },
  cameraControls: {
    position: 'absolute' as const,
    right: '10px',
    bottom: '10px',
    display: 'flex',
    gap: '4px',
    zIndex: 20
  },
  cameraButton: {
    padding: '4px 9px',
    border: '1px solid #cdded7',
    borderRadius: 6,
    background: 'rgba(255,255,255,.96)',
    color: '#30564a',
    fontSize: 10,
    fontWeight: 600,
    cursor: 'pointer',
    lineHeight: 1.2
  },
  cameraButtonActive: {
    background: '#287b75',
    borderColor: '#287b75',
    color: '#fff'
  },
  levelBadge: {
    position: 'absolute' as const,
    top: '10px',
    left: '112px',
    maxWidth: 'calc(100% - 420px)',
    padding: '5px 9px',
    borderRadius: 999,
    background: 'rgba(255,255,255,.96)',
    border: '1px solid #dce8e3',
    color: '#43645a',
    fontSize: 10,
    fontWeight: 600,
    whiteSpace: 'nowrap' as const,
    overflow: 'hidden',
    textOverflow: 'ellipsis',
    zIndex: 10
  },
  svgWrap: {
    position: 'relative' as const,
    flex: 1,
    minHeight: 0,
    overflow: 'hidden'
  },
  statusBar: {
    display: 'flex',
    alignItems: 'center',
    gap: 8,
    padding: '0 10px',
    borderTop: '1px solid #e3ebe8',
    background: '#fafcfb',
    minWidth: 0
  },
  statusNarration: {
    flex: 1,
    minWidth: 0,
    color: '#2c4a40',
    fontSize: 11,
    lineHeight: 1.3,
    whiteSpace: 'nowrap' as const,
    overflow: 'hidden',
    textOverflow: 'ellipsis'
  },
  progressTrack: {
    width: 90,
    height: 5,
    borderRadius: 3,
    background: '#e0ebe6',
    overflow: 'hidden' as const,
    flexShrink: 0
  },
  statusCount: {
    color: '#5b746c',
    fontSize: 10,
    fontVariantNumeric: 'tabular-nums',
    flexShrink: 0
  },
  levelStops: {
    position: 'absolute' as const,
    left: '10px',
    bottom: '44px',
    display: 'flex',
    flexDirection: 'column' as const,
    gap: 3,
    padding: '5px 0',
    zIndex: 10,
    pointerEvents: 'none' as const
  },
  progressFill: {
    height: '100%',
    borderRadius: 3,
    background: 'linear-gradient(90deg,#4b9b7b,#287b75)',
    transition: 'width .25s ease'
  },
  levelCell: {
    display: 'flex',
    alignItems: 'center',
    gap: 5,
    padding: '1px 7px 1px 3px',
    borderRadius: 4,
    background: 'rgba(255,255,255,.9)',
    color: '#56706a',
    font: '600 9px ui-monospace, monospace'
  },
  levelCellActive: {
    background: '#e4f1eb',
    color: '#1e6e56'
  },
  levelCellRemaining: {
    color: '#98a8a2'
  }
};

// 节点颜色配置
export const NODE_COLORS = {
  pending: {
    fill: '#e0e0e0',
    stroke: '#bdbdbd',
    text: '#666'
  },
  exploring: {
    fill: '#2196F3',
    stroke: '#1565C0',
    text: '#fff'
  },
  valid: {
    fill: '#4CAF50',
    stroke: '#2E7D32',
    text: '#fff'
  },
  complete: {
    fill: '#4CAF50',
    stroke: '#2E7D32',
    text: '#fff'
  },
  backtracking: {
    fill: '#FF9800',
    stroke: '#EF6C00',
    text: '#fff'
  },
  backtracked: {
    fill: '#9E9E9E',
    stroke: '#757575',
    text: '#fff'
  },
  pruned: {
    fill: '#f44336',
    stroke: '#c62828',
    text: '#fff'
  }
};

// 连线颜色配置
export const LINK_COLORS = {
  default: '#ccc',
  active: '#2196F3',
  valid: '#4CAF50',
  backtracking: '#FF9800'
};
