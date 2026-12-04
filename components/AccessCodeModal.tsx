"use client";

import { FormEvent, useEffect, useRef, useState } from "react";
import { LockClosedIcon } from "@heroicons/react/24/outline";

const CODE_LENGTH = 4;

type AccessCodeModalProps = {
  open: boolean;
  title: string;
  message: string;
  submitLabel: string;
  cancelLabel: string;
  loading?: boolean;
  error?: string | null;
  onSubmit: (code: string) => void;
  onCancel: () => void;
};

export default function AccessCodeModal({
  open,
  title,
  message,
  submitLabel,
  cancelLabel,
  loading = false,
  error = null,
  onSubmit,
  onCancel,
}: AccessCodeModalProps) {
  const [code, setCode] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!open) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [open]);

  // Focus the field when the modal opens and again after every attempt
  useEffect(() => {
    if (open && !loading) inputRef.current?.focus();
  }, [open, loading, error]);

  if (!open) return null;

  const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (loading || code.length !== CODE_LENGTH) return;

    onSubmit(code);
    setCode("");
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center overflow-x-hidden overflow-y-auto overscroll-contain bg-black/50 p-4 backdrop-blur-sm sm:p-6">
      <form
        role="dialog"
        aria-modal="true"
        aria-labelledby="access-title"
        aria-describedby="access-message"
        onSubmit={handleSubmit}
        className="my-auto w-full min-w-0 max-w-full overflow-hidden rounded-2xl border border-line bg-surface px-5 py-6 shadow-card sm:min-w-[420px] sm:max-w-md sm:px-10 sm:py-8"
      >
        <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-brand-soft text-brand sm:mb-6 sm:h-20 sm:w-20">
          <LockClosedIcon className="h-8 w-8 sm:h-10 sm:w-10" aria-hidden />
        </div>

        <h2
          id="access-title"
          className="text-center text-xl font-semibold text-foreground [overflow-wrap:anywhere]"
        >
          {title}
        </h2>
        <p
          id="access-message"
          className="mt-3 text-center text-sm text-muted [overflow-wrap:anywhere]"
        >
          {message}
        </p>

        <input
          ref={inputRef}
          type="password"
          inputMode="numeric"
          autoComplete="off"
          maxLength={CODE_LENGTH}
          value={code}
          disabled={loading}
          onChange={(e) =>
            setCode(e.target.value.replace(/\D/g, "").slice(0, CODE_LENGTH))
          }
          aria-label={title}
          aria-invalid={error ? true : undefined}
          className="mt-6 w-full rounded-xl border border-line bg-brand-soft p-3.5 text-center text-2xl font-semibold tracking-[0.5em] text-foreground focus:border-foreground focus:ring-2 focus:ring-brand/30 focus:outline-none disabled:opacity-60"
        />

        {error && (
          <p
            role="alert"
            className="mt-3 text-center text-sm text-red-600 [overflow-wrap:anywhere]"
          >
            {error}
          </p>
        )}

        <div className="mt-6 flex flex-col-reverse gap-3 sm:mt-8 sm:flex-row">
          <button
            type="button"
            onClick={onCancel}
            className="min-w-0 flex-1 cursor-pointer rounded-xl border border-line bg-surface px-4 py-3 text-sm font-semibold text-foreground transition hover:bg-surface-muted"
          >
            {cancelLabel}
          </button>
          <button
            type="submit"
            disabled={loading || code.length !== CODE_LENGTH}
            className="min-w-0 flex-1 cursor-pointer rounded-xl bg-brand px-4 py-3 text-sm font-semibold text-brand-contrast shadow-brand transition enabled:hover:bg-brand-hover disabled:cursor-not-allowed disabled:opacity-60"
          >
            {submitLabel}
          </button>
        </div>
      </form>
    </div>
  );
}