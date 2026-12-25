import { useEffect, useRef, type ReactNode } from 'react';

// A window over the world. Escape, the X and a click outside close it.
export function Dialog({ title, className = '', actions, onClose, children }: {
  title: string; className?: string; actions?: ReactNode; onClose: () => void; children: ReactNode;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const el = dialog.current!;
    el.showModal();
    return () => el.close();
  }, []);

  return (
    <dialog ref={dialog} className={className} aria-label={title}
      onCancel={e => {
        if (e.target !== e.currentTarget) return; // such as closing a file picker
        e.preventDefault();
        onClose();
      }}
      onPointerDown={e => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="window">
        <header className="row">
          <h1 className="grow">{title}</h1>
          {actions}
          <button type="button" aria-label="Close" onClick={onClose}>✕</button>
        </header>
        {children}
      </div>
    </dialog>
  );
}
