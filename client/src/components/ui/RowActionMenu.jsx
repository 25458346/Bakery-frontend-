import { useEffect, useId, useRef, useState } from 'react';
import './RowActionMenu.css';

function DotsIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.5">
      <circle cx="2.5" cy="7" r="0.9" />
      <circle cx="7" cy="7" r="0.9" />
      <circle cx="11.5" cy="7" r="0.9" />
    </svg>
  );
}

export default function RowActionMenu({ items = [], label = 'Actions', align = 'right' }) {
  const [open, setOpen] = useState(false);
  const triggerRef = useRef(null);
  const menuRef = useRef(null);
  const itemRefs = useRef([]);
  const menuId = useId();

  const focusItem = (index) => {
    const count = items.length;
    if (!count) return;

    let nextIndex = index;
    for (let step = 0; step < count; step += 1) {
      const current = (nextIndex + count) % count;
      if (!items[current]?.disabled) {
        itemRefs.current[current]?.focus();
        return;
      }
      nextIndex += 1;
    }
  };

  const closeMenu = (restoreFocus = false) => {
    setOpen(false);
    if (restoreFocus) {
      triggerRef.current?.focus();
    }
  };

  useEffect(() => {
    if (!open) return undefined;

    const onPointerDown = (event) => {
      if (
        menuRef.current?.contains(event.target) ||
        triggerRef.current?.contains(event.target)
      ) {
        return;
      }
      closeMenu(false);
    };

    document.addEventListener('mousedown', onPointerDown);
    document.addEventListener('touchstart', onPointerDown);

    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      document.removeEventListener('touchstart', onPointerDown);
    };
  }, [open]);

  useEffect(() => {
    if (!open) return;
    requestAnimationFrame(() => focusItem(0));
  }, [open]);

  const onTriggerKeyDown = (event) => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      if (!open) {
        setOpen(true);
      }
      return;
    }

    if (event.key === 'ArrowDown') {
      event.preventDefault();
      setOpen(true);
      requestAnimationFrame(() => focusItem(0));
      return;
    }

    if (event.key === 'ArrowUp') {
      event.preventDefault();
      setOpen(true);
      requestAnimationFrame(() => focusItem(items.length - 1));
    }
  };

  const onItemKeyDown = (event, index) => {
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      focusItem(index + 1);
      return;
    }

    if (event.key === 'ArrowUp') {
      event.preventDefault();
      focusItem(index - 1);
      return;
    }

    if (event.key === 'Home') {
      event.preventDefault();
      focusItem(0);
      return;
    }

    if (event.key === 'End') {
      event.preventDefault();
      focusItem(items.length - 1);
      return;
    }

    if (event.key === 'Escape') {
      event.preventDefault();
      closeMenu(true);
      return;
    }

    if (event.key === 'Tab') {
      closeMenu(false);
    }
  };

  const onSelect = (item) => {
    if (item.disabled) return;
    item.onSelect?.();
    closeMenu(true);
  };

  return (
    <div className="row-action-menu-shell">
      <button
        type="button"
        ref={triggerRef}
        className="row-action-menu-trigger"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={open ? menuId : undefined}
        onClick={() => setOpen((current) => !current)}
        onKeyDown={onTriggerKeyDown}
      >
        <DotsIcon />
        <span>{label}</span>
      </button>

      {open && (
        <div
          id={menuId}
          role="menu"
          ref={menuRef}
          className={`row-action-menu-list row-action-menu-list--${align}`}
        >
          {items.map((item, index) => (
            <button
              key={item.id}
              type="button"
              role="menuitem"
              ref={(el) => {
                itemRefs.current[index] = el;
              }}
              className={`row-action-menu-item ${item.tone === 'danger' ? 'row-action-menu-item--danger' : ''}`}
              onClick={() => onSelect(item)}
              onKeyDown={(event) => onItemKeyDown(event, index)}
              disabled={item.disabled}
            >
              {item.icon ? <span className="row-action-menu-icon" aria-hidden="true">{item.icon}</span> : null}
              <span>{item.label}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

