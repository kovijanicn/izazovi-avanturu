"use client";

import { useId } from "react";

export const inputCls =
  "w-full rounded-[var(--radius-inner)] bg-fill px-4 text-t4 text-ink placeholder:text-ink-2 focus:shadow-[inset_0_0_0_2px_var(--ink)] focus:outline-none light:bg-bg aria-invalid:shadow-[inset_0_0_0_2px_var(--danger)]";

/** Polje forme: labela iznad, greška ispod (u ravni sa poljem). */
export function Field({
  label,
  error,
  children,
}: {
  label: string;
  error?: string;
  children: (props: { id: string; "aria-invalid": boolean; "aria-describedby"?: string }) => React.ReactNode;
}) {
  const id = useId();
  return (
    <div>
      <label htmlFor={id} className="mb-2 block text-t5 text-ink-2">
        {label}
      </label>
      {children({ id, "aria-invalid": Boolean(error), "aria-describedby": error ? `${id}-err` : undefined })}
      {error && (
        <p id={`${id}-err`} role="alert" className="mt-2 text-t5 text-danger">
          {error}
        </p>
      )}
    </div>
  );
}

export function AdminPanel({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="panel p-6 md:p-8">
      <h2 className="mb-6 text-t3 font-semibold">{title}</h2>
      <div className="space-y-4">{children}</div>
    </section>
  );
}
