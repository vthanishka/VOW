"use client";

import { useId, useState } from "react";
import { Eye, EyeOff } from "lucide-react";

/** A password box with a button to check what you typed. */
export function PasswordField({ label, name = "password", autoComplete, help, error }: {
  label: string; name?: string; autoComplete: "current-password" | "new-password"; help?: string; error?: string;
}) {
  const [shown, setShown] = useState(false);
  const id = useId();
  return (
    <div className="password-field">
      <label htmlFor={id}>{label}</label>
      <div>
        <input id={id} name={name} type={shown ? "text" : "password"} autoComplete={autoComplete} autoCapitalize="none" spellCheck={false} required
          aria-invalid={error ? true : undefined} aria-describedby={error ? `${id}-error` : help ? `${id}-help` : undefined} />
        <button type="button" aria-label={`Show ${label.toLowerCase()}`} title={shown ? "Hide" : "Show"} aria-pressed={shown} onClick={() => setShown(!shown)}>
          {shown ? <EyeOff size={18} aria-hidden /> : <Eye size={18} aria-hidden />}
        </button>
      </div>
      {error ? <p id={`${id}-error`} className="field-error">{error}</p> : help && <p id={`${id}-help`} className="muted">{help}</p>}
    </div>
  );
}
