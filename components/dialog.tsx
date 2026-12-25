"use client";

import { useId, useLayoutEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import { MAX_NAME_LENGTH } from "@/lib/names";
import type { Library } from "@/lib/types";
import { changeLibrary } from "@/lib/use-library";

/** A pop-up that traps focus and closes with Escape. Render it only while open. */
export function Dialog({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  useLayoutEffect(() => {
    const dialog = ref.current;
    dialog?.showModal();
    // Closing before removal lets the browser return focus to the opening button.
    return () => dialog?.close();
  }, []);

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      onCancel={(event) => {
        // A window opened from this one, or a file picker, says "cancel" up here too. Only our own counts.
        if (event.target !== event.currentTarget) return;
        event.preventDefault();
        onClose();
      }}
    >
      <h2 id={titleId}>{title}</h2>
      {children}
    </dialog>
  );
}

/** A pop-up that saves one change, and stays open with a message if it can't. */
export function FormDialog(props: {
  title: string;
  submitLabel: string;
  danger?: boolean;
  change: (library: Library, form: FormData) => Library;
  onDone: (form: FormData) => void;
  onClose: () => void;
  children: ReactNode;
}) {
  const [error, setError] = useState<string | null>(null);

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const problem = changeLibrary((library) => props.change(library, form));
    setError(problem);
    if (!problem) {
      props.onDone(form);
      props.onClose();
    }
  }

  return (
    <Dialog title={props.title} onClose={props.onClose}>
      <form onSubmit={submit}>
        {props.children}
        {error && <p role="alert" className="error">{error}</p>}
        <div className="actions">
          <button type="button" onClick={props.onClose}>Cancel</button>
          <button type="submit" className={props.danger ? "danger" : "primary"}>{props.submitLabel}</button>
        </div>
      </form>
    </Dialog>
  );
}

export function NameField({ defaultValue }: { defaultValue?: string }) {
  return (
    <>
      <label htmlFor="name">Name</label>
      <input id="name" name="name" autoFocus autoComplete="off" maxLength={MAX_NAME_LENGTH} defaultValue={defaultValue} />
    </>
  );
}

export const nameFrom = (form: FormData) => String(form.get("name") ?? "").trim();
