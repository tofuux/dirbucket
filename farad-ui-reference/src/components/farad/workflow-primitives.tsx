import type { ReactNode } from "react";
import { AlertCircle, LoaderCircle, SearchX } from "lucide-react";

interface PanelCardProps {
  children: ReactNode;
  className?: string;
}

export function PanelCard({ children, className = "" }: PanelCardProps) {
  return (
    <section
      className={`min-w-0 rounded-xl border border-border/90 bg-background/45 p-4 sm:p-5 ${className}`}
    >
      {children}
    </section>
  );
}

interface PanelHeadingProps {
  eyebrow: string;
  title: string;
  detail?: string;
}

export function PanelHeading({ eyebrow, title, detail }: PanelHeadingProps) {
  return (
    <div className="mb-5">
      <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-primary">{eyebrow}</p>
      <div className="mt-2 flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
        <h2 className="text-base font-semibold tracking-tight text-foreground">{title}</h2>
        {detail ? (
          <span className="font-mono text-[10px] text-muted-foreground">{detail}</span>
        ) : null}
      </div>
    </div>
  );
}

interface EmptyStateProps {
  title: string;
  description: string;
}

export function EmptyState({ title, description }: EmptyStateProps) {
  return (
    <div className="flex min-h-56 flex-col items-center justify-center rounded-lg border border-dashed border-border/90 px-5 py-9 text-center">
      <div className="mb-4 flex size-10 items-center justify-center rounded-xl border border-border bg-card text-muted-foreground">
        <SearchX size={18} aria-hidden="true" />
      </div>
      <p className="text-sm font-medium text-foreground">{title}</p>
      <p className="mt-2 max-w-xs text-xs leading-5 text-muted-foreground">{description}</p>
    </div>
  );
}

export function LoadingState({ label }: { label: string }) {
  return (
    <div
      className="flex min-h-56 flex-col items-center justify-center rounded-lg border border-border bg-card/45 px-5 py-9 text-center"
      role="status"
      aria-live="polite"
    >
      <LoaderCircle className="farad-spinner mb-4 text-primary" size={22} aria-hidden="true" />
      <p className="text-sm font-medium text-foreground">{label}</p>
      <p className="mt-2 text-xs text-muted-foreground">
        Waiting for the configured FARAD service.
      </p>
    </div>
  );
}

export function ErrorNotice({ message }: { message: string }) {
  return (
    <div
      className="flex gap-3 rounded-lg border border-destructive/35 bg-destructive/10 p-4 text-sm text-foreground"
      role="alert"
    >
      <AlertCircle size={17} className="mt-0.5 shrink-0 text-destructive" aria-hidden="true" />
      <div className="min-w-0">
        <p className="font-medium">The request could not be completed.</p>
        <p className="mt-1 break-words text-xs leading-5 text-muted-foreground">{message}</p>
      </div>
    </div>
  );
}
