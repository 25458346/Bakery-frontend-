import './StatusPill.css';

const stateTokens = {
  success: {
    bg: 'var(--color-success-bg)',
    text: 'var(--color-success)',
    border: 'var(--color-success-border)',
  },
  warning: {
    bg: 'var(--color-warning-bg)',
    text: 'var(--color-warning)',
    border: 'var(--color-warning-border)',
  },
  danger: {
    bg: 'var(--color-danger-bg)',
    text: 'var(--color-danger)',
    border: 'var(--color-danger-border)',
  },
  neutral: {
    bg: 'var(--color-neutral-bg)',
    text: 'var(--color-neutral)',
    border: 'rgba(122, 98, 82, 0.18)',
  },
};

const stockThresholds = {
  inStock: { min: 11, state: 'success', label: 'In Stock' },
  lowStock: { min: 5, max: 10, state: 'warning', label: 'Low Stock' },
  critical: { min: 1, max: 4, state: 'danger', label: 'Critical' },
  outOfStock: { min: 0, max: 0, state: 'danger', label: 'Out of Stock', strikethrough: true },
};

function getStockState(quantity) {
  const qty = parseInt(quantity, 10) || 0;
  if (qty === 0) return stockThresholds.outOfStock;
  if (qty <= 4) return stockThresholds.critical;
  if (qty <= 10) return stockThresholds.lowStock;
  return stockThresholds.inStock;
}

export default function StatusPill({ 
  label, 
  state = 'neutral', 
  size = 'md', 
  showDot = true,
  stock = null,
  icon: Icon = null,
  pulse = false
}) {
  let resolvedState = state;
  let resolvedLabel = label;
  let showStrikethrough = false;
  let showPulse = pulse;

  if (stock !== null) {
    const stockInfo = getStockState(stock);
    resolvedState = stockInfo.state;
    resolvedLabel = label || stockInfo.label;
    showStrikethrough = stockInfo.strikethrough || false;
    showPulse = stockInfo.state === 'danger' && stock !== 0;
  }

  const tokens = stateTokens[resolvedState] || stateTokens.neutral;

  return (
    <span
      className={`status-pill status-pill--${size} ${showStrikethrough ? 'status-pill--strikethrough' : ''} ${showPulse ? 'status-pill--critical' : ''}`}
      style={{
        '--status-pill-bg': tokens.bg,
        '--status-pill-text': tokens.text,
        '--status-pill-border': tokens.border,
      }}
      aria-label={resolvedLabel}
    >
      {showDot && <span className="status-pill-dot" aria-hidden="true" />}
      {Icon && <span className="status-pill-icon" aria-hidden="true"><Icon size={size === 'sm' ? 12 : 14} /></span>}
      <span>{resolvedLabel}</span>
    </span>
  );
}

export { getStockState };

