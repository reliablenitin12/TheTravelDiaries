import type { ReactNode } from "react";

export function SiteField({
  label,
  required,
  hint,
  children,
}: {
  label: string;
  required?: boolean;
  hint?: string;
  children: ReactNode;
}) {
  return (
    <label className="site-field">
      <span className="site-field-label">
        {label}
        {required ? (
          <span className="site-required" title="Required" aria-label="Required">
            *
          </span>
        ) : null}
      </span>
      {children}
      {hint ? <span className="site-field-hint">{hint}</span> : null}
    </label>
  );
}
