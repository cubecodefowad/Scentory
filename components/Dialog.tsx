"use client";

import { X } from "lucide-react";
import { useEffect, type ReactNode } from "react";

type Props = {
  open: boolean;
  onClose: () => void;
  title: string;
  eyebrow?: string;
  children: ReactNode;
  width?: "md" | "lg";
};

export function Dialog({ open, onClose, title, eyebrow, children, width = "md" }: Props) {
  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKey);
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = previous;
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 p-0 sm:items-center sm:p-6 dark:bg-black/60"
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className={`rise scroll-thin max-h-[92dvh] w-full overflow-y-auto rounded-t-2xl border border-line bg-surface p-6 shadow-[var(--shadow)] sm:rounded-2xl ${
          width === "lg" ? "sm:max-w-[680px]" : "sm:max-w-[480px]"
        }`}
      >
        <div className="mb-5 flex items-start justify-between gap-6">
          <div>
            {eyebrow ? <p className="mb-1 text-[12px] text-ink-soft">{eyebrow}</p> : null}
            <h2 className="text-[20px] font-semibold tracking-[-0.02em]">{title}</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="btn btn-ghost -mr-1 -mt-1 h-8 w-8 shrink-0 px-0"
            aria-label="Close"
          >
            <X size={17} strokeWidth={1.8} />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}
