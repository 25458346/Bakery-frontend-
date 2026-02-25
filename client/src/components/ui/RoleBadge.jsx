import { getRoleColors } from './identityPalette';
import './RoleBadge.css';

export default function RoleBadge({ label, templateKey, size = 'md' }) {
  const displayLabel = label || templateKey || 'Role';
  const colors = getRoleColors(templateKey, label);

  return (
    <span
      className={`role-badge role-badge--${size}`}
      style={{
        '--role-badge-bg': colors.bg,
        '--role-badge-text': colors.text,
        '--role-badge-border': colors.border,
      }}
    >
      {displayLabel}
    </span>
  );
}

