"use client";

import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { DANGER_BUTTON, SECONDARY_BUTTON } from "./styles";

interface ConfirmButtonProps {
  /** Content of the button that starts the action. */
  children: ReactNode;
  className: string;
  /** Question asked before the action runs, e.g. "Delete all 20 invoices?". */
  question: string;
  confirmLabel: string;
  /** When false the action runs on the first click, because nothing would be lost. */
  requireConfirmation?: boolean;
  disabled?: boolean;
  onConfirm: () => void;
}

/**
 * A button for an action that cannot be undone. The first click asks an inline question
 * instead of a blocking browser dialog; focus moves to "Cancel" so a stray Enter is safe,
 * and returns to the button if the user cancels.
 */
export function ConfirmButton({
  children,
  className,
  question,
  confirmLabel,
  requireConfirmation = true,
  disabled = false,
  onConfirm,
}: ConfirmButtonProps) {
  const questionId = useId();
  const [asking, setAsking] = useState(false);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const cancelRef = useRef<HTMLButtonElement>(null);
  const returnFocus = useRef(false);

  useEffect(() => {
    if (asking) {
      cancelRef.current?.focus();
    } else if (returnFocus.current) {
      returnFocus.current = false;
      triggerRef.current?.focus();
    }
  }, [asking]);

  if (!asking) {
    return (
      <button
        ref={triggerRef}
        type="button"
        className={className}
        disabled={disabled}
        onClick={() => (requireConfirmation ? setAsking(true) : onConfirm())}
      >
        {children}
      </button>
    );
  }

  return (
    <div
      role="group"
      aria-labelledby={questionId}
      className="flex flex-wrap items-center gap-2 rounded-md border border-red-300 bg-red-50 px-3 py-2 dark:border-red-800 dark:bg-red-950"
    >
      <span id={questionId} className="text-sm font-medium">
        {question}
      </span>
      <button
        type="button"
        className={DANGER_BUTTON}
        onClick={() => {
          setAsking(false);
          onConfirm();
        }}
      >
        {confirmLabel}
      </button>
      <button
        ref={cancelRef}
        type="button"
        className={SECONDARY_BUTTON}
        onClick={() => {
          returnFocus.current = true;
          setAsking(false);
        }}
      >
        Cancel
      </button>
    </div>
  );
}
