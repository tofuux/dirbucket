import { ArrowUpRight } from "lucide-react";

export function AppHeader() {
  return (
    <header className="flex items-center justify-between gap-4 border-b border-border/80 pb-5">
      <div className="min-w-0">
        <p className="font-mono text-lg font-bold tracking-[0.22em] text-foreground">FARAD</p>
        <p className="mt-1 text-xs text-muted-foreground sm:text-sm">
          AI Document Attribution &amp; Retrieval
        </p>
      </div>
      <div className="hidden items-center gap-2 rounded-full border border-border bg-card/70 px-3 py-2 font-mono text-[10px] uppercase tracking-[0.14em] text-muted-foreground sm:flex">
        <span className="size-1.5 rounded-full bg-primary" aria-hidden="true" />
        Research workspace
        <ArrowUpRight size={12} aria-hidden="true" />
      </div>
    </header>
  );
}
