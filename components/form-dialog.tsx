"use client";

import { useEffect, useId } from "react";

type FormDialogProps = {
  eyebrow: string;
  title: string;
  onClose: () => void;
  children: React.ReactNode;
};

// Shared modal for editing a single record. Closes on Escape, on a click
// outside the card, and with the × button.
export function FormDialog({
  eyebrow,
  title,
  onClose,
  children,
}: FormDialogProps) {
  const titleId = useId();

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onClose]);

  return (
    <div className="form-dialog-backdrop" onMouseDown={onClose}>
      <section
        className="form-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        onMouseDown={(event) => event.stopPropagation()}
      >
        <div className="form-dialog-header">
          <div>
            <p className="eyebrow">{eyebrow}</p>
            <h2 id={titleId}>{title}</h2>
          </div>

          <button
            type="button"
            className="form-dialog-close"
            aria-label="Close"
            onClick={onClose}
          >
            ×
          </button>
        </div>

        {children}
      </section>
    </div>
  );
}
