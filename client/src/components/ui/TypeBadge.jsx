import { getProductTypeColors } from './identityPalette';
import './TypeBadge.css';

export default function TypeBadge({ label, size = 'md' }) {
  const displayLabel = label || 'Uncategorized';
  const colors = getProductTypeColors(displayLabel);

  return (
    <span
      className={`type-badge type-badge--${size}`}
      style={{
        '--type-badge-bg': colors.bg,
        '--type-badge-text': colors.text,
        '--type-badge-border': colors.border,
      }}
    >
      {displayLabel}
    </span>
  );
}

