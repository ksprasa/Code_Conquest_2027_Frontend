// Small reusable UI pieces shared across pages.
import type { ReactNode } from "react";

export function PageHeader({ title, subtitle, actions }: { title: string; subtitle?: ReactNode; actions?: ReactNode }) {
  return (
    <div className="page-header">
      <div>
        <h1>{title}</h1>
        {subtitle && <p className="muted">{subtitle}</p>}
      </div>
      {actions && <div className="page-actions">{actions}</div>}
    </div>
  );
}

export function Card({ title, children, className = "" }: { title?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section className={`card ${className}`}>
      {title && <h2 className="card-title">{title}</h2>}
      {children}
    </section>
  );
}

export function Field({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return (
    <label className="field">
      <span className="field-label">{label}</span>
      {children}
      {hint && <span className="field-hint">{hint}</span>}
    </label>
  );
}

const badgeTone: Record<string, string> = {
  ready: "green", finished: "slate", running: "blue", queued: "amber",
  compiling: "amber", scheduled: "amber", failed: "red",
  prelims: "blue", finals: "violet",
};

export function Badge({ children }: { children: string }) {
  return <span className={`badge badge-${badgeTone[children] ?? "slate"}`}>{children}</span>;
}

export function Loading() {
  return <div className="loading" role="status"><span className="spinner" /> Loading…</div>;
}

export function ErrorNote({ message }: { message: string }) {
  return <div className="alert alert-error">{message}</div>;
}

export function Notice({ children, tone = "info" }: { children: ReactNode; tone?: "info" | "success" | "error" }) {
  return <div className={`alert alert-${tone}`}>{children}</div>;
}

export function Stat({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div className="stat">
      <div className="stat-value">{value}</div>
      <div className="stat-label">{label}</div>
    </div>
  );
}
