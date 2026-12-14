import { useEffect, useRef, type ReactNode } from 'react';
import { XIcon } from './Icons';

interface Props {
  title: string;
  onClose: () => void;
  children: ReactNode;
}

/** Centred dialog over a dimmed backdrop. Closes on X, Esc or a click outside. Blocks the page behind it. */
export function Modal({ title, onClose, children }: Props) {
  const dialog = useRef<HTMLDivElement>(null);

  useEffect(() => {
    dialog.current?.focus(); // the dialog itself, so no focus ring shows on the X after a tap
    const on = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', on);
    return () => window.removeEventListener('keydown', on);
  }, [onClose]);

  // Lock page scroll while open (counted, so stacked modals don't unlock early).
  useEffect(() => {
    const root = document.documentElement;
    const n = Number(root.dataset.modals ?? 0) + 1;
    root.dataset.modals = String(n);
    return () => {
      const left = Number(root.dataset.modals ?? 1) - 1;
      if (left > 0) root.dataset.modals = String(left);
      else delete root.dataset.modals;
    };
  }, []);

  return (
    <div className="modal-backdrop" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div ref={dialog} tabIndex={-1} className="modal" role="dialog" aria-modal="true" aria-label={title}>
        <div className="modal-head">
          <h2>{title}</h2>
          <button type="button" className="modal-x" aria-label="Close" onClick={onClose}>
            <XIcon />
          </button>
        </div>
        <div className="modal-body">{children}</div>
      </div>
    </div>
  );
}
