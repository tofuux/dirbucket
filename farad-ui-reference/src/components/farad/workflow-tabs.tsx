import { FileSearch2, Fingerprint, ScanSearch } from "lucide-react";

export type Workflow = "retrieval" | "attribution" | "verification";

interface WorkflowTabsProps {
  activeWorkflow: Workflow;
  onChange: (workflow: Workflow) => void;
}

const workflows = [
  {
    id: "retrieval",
    label: "Retrieval",
    Icon: FileSearch2,
  },
  {
    id: "attribution",
    label: "Attribution",
    Icon: ScanSearch,
  },
  {
    id: "verification",
    label: "Watermark Scoring",
    Icon: Fingerprint,
  },
] as const;

export function WorkflowTabs({ activeWorkflow, onChange }: WorkflowTabsProps) {
  return (
    <div className="grid w-full grid-cols-3 gap-2" role="tablist" aria-label="FARAD workflows">
      {workflows.map(({ id, label, Icon }) => {
        const selected = activeWorkflow === id;

        return (
          <button
            key={id}
            type="button"
            role="tab"
            aria-selected={selected}
            onClick={() => onChange(id)}
            className={`inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border px-2 py-2 text-xs font-medium transition-colors sm:px-4 sm:text-sm ${
              selected
                ? "border-primary/40 bg-primary/10 text-foreground shadow-sm shadow-primary/5"
                : "border-transparent text-muted-foreground hover:border-border hover:bg-accent/70 hover:text-foreground"
            }`}
          >
            <Icon
              size={16}
              className={selected ? "text-primary" : "text-muted-foreground"}
              aria-hidden="true"
            />
            <span>{label}</span>
          </button>
        );
      })}
    </div>
  );
}
