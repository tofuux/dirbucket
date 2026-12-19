import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";

import { AppHeader } from "@/components/farad/app-header";
import { AttributionPanel } from "@/components/farad/attribution-panel";
import { RetrievalPanel } from "@/components/farad/retrieval-panel";
import { VerificationPanel } from "@/components/farad/verification-panel";
import { WorkflowTabs, type Workflow } from "@/components/farad/workflow-tabs";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "FARAD — AI Document Attribution & Retrieval" },
      {
        name: "description",
        content:
          "Retrieve documents, inspect source-window matches, and calculate experimental watermark scores with FARAD.",
      },
      {
        property: "og:title",
        content: "FARAD — AI Document Attribution & Retrieval",
      },
      {
        property: "og:description",
        content:
          "A research interface for document retrieval, source attribution, and experimental watermark scoring.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

function Index() {
  const [activeWorkflow, setActiveWorkflow] = useState<Workflow>("retrieval");

  return (
    <main className="farad-shell relative min-h-screen overflow-hidden bg-background text-foreground">
      <div className="farad-grid pointer-events-none absolute inset-0" aria-hidden="true" />
      <div className="farad-glow pointer-events-none absolute inset-x-0 top-0" aria-hidden="true" />

      <div className="relative mx-auto w-full max-w-6xl px-5 pb-12 pt-6 sm:px-8 sm:pt-8 lg:px-10">
        <AppHeader />

        <section className="max-w-3xl pb-9 pt-12 sm:pb-11 sm:pt-16">
          <p className="mb-4 font-mono text-[11px] font-medium uppercase tracking-[0.2em] text-primary">
            Fingerprint-based document intelligence
          </p>

          <h1 className="max-w-2xl text-balance text-3xl font-semibold leading-tight tracking-[-0.04em] text-foreground sm:text-5xl">
            Trace the origins of AI-generated text.
          </h1>

          <p className="mt-5 max-w-2xl text-sm leading-7 text-muted-foreground sm:text-base">
            Retrieve related documents, compare submitted text against indexed source windows, and
            inspect experimental watermark directional scores. FARAD reports results returned by its
            local research backend.
          </p>
        </section>

        <section
          aria-label="FARAD workflows"
          className="rounded-2xl border border-border/80 bg-card/75 p-3 shadow-2xl shadow-background/30 backdrop-blur-sm sm:p-5"
        >
          <div className="flex flex-col gap-4 border-b border-border/80 pb-4 sm:flex-row sm:items-center sm:justify-between sm:gap-6 sm:px-1">
            <WorkflowTabs activeWorkflow={activeWorkflow} onChange={setActiveWorkflow} />

            <p className="px-1 text-xs leading-5 text-muted-foreground sm:max-w-xs sm:text-right">
              Connected to the local FARAD FastAPI service.
            </p>
          </div>

          <div className="pt-5 sm:pt-6">
            {activeWorkflow === "retrieval" ? <RetrievalPanel /> : null}

            {activeWorkflow === "attribution" ? <AttributionPanel /> : null}

            {activeWorkflow === "verification" ? <VerificationPanel /> : null}
          </div>
        </section>

        <footer className="flex flex-col gap-2 px-1 pt-5 text-[11px] leading-5 text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
          <span>API base URL: VITE_API_BASE_URL (defaults to localhost:8000).</span>
          <span className="font-mono uppercase tracking-[0.14em]">Research interface · v1</span>
        </footer>
      </div>
    </main>
  );
}
