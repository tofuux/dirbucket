import { useState, type FormEvent } from "react";
import { ArrowRight, Fingerprint } from "lucide-react";

import { scoreWatermark, type WatermarkResponse } from "@/lib/farad-api";

import {
  EmptyState,
  ErrorNotice,
  LoadingState,
  PanelCard,
  PanelHeading,
} from "./workflow-primitives";

export function VerificationPanel() {
  const [text, setText] = useState("");
  const [result, setResult] = useState<WatermarkResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const trimmedText = text.trim();

    if (!trimmedText || isLoading) return;

    setIsLoading(true);
    setError(null);
    setResult(null);

    try {
      setResult(await scoreWatermark(trimmedText));
    } catch (requestError) {
      setError(
        requestError instanceof Error
          ? requestError.message
          : "An unexpected watermark scoring error occurred.",
      );
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <div className="grid gap-4 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]">
      <PanelCard>
        <PanelHeading
          eyebrow="01 / Inspect"
          title="Watermark Scoring"
          detail="POST /api/watermark/score"
        />

        <form onSubmit={handleSubmit}>
          <label
            htmlFor="verification-text"
            className="mb-2 block text-xs font-medium text-secondary-foreground"
          >
            Document or passage
          </label>

          <textarea
            id="verification-text"
            value={text}
            onChange={(event) => setText(event.target.value)}
            placeholder="Paste the document or passage to score"
            rows={7}
            className="min-h-40 w-full resize-y rounded-lg border border-input bg-card/75 px-3.5 py-3 text-sm leading-6 text-foreground outline-hidden transition-colors placeholder:text-muted-foreground/75 focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/40"
          />

          <p className="mt-2 text-[11px] leading-5 text-muted-foreground">
            Computes experimental directional scores for the configured provider keys.
          </p>

          <button
            type="submit"
            disabled={!text.trim() || isLoading}
            className="mt-5 inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-lg bg-primary px-4 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-45"
          >
            {isLoading ? "Scoring..." : "Calculate directional scores"}
            {!isLoading ? <ArrowRight size={16} aria-hidden="true" /> : null}
          </button>
        </form>
      </PanelCard>

      <PanelCard>
        <PanelHeading eyebrow="02 / Results" title="Experimental watermark scores" />

        <div aria-live="polite">
          {isLoading ? <LoadingState label="Calculating watermark directional scores..." /> : null}

          {!isLoading && error ? <ErrorNotice message={error} /> : null}

          {!isLoading && !error && result === null ? (
            <EmptyState
              title="Ready to inspect"
              description="Submit a passage to calculate its SimHash bucket and experimental provider directional scores."
            />
          ) : null}

          {!isLoading && !error && result ? (
            <div className="space-y-4">
              <div className="flex size-11 items-center justify-center rounded-xl border border-primary/25 bg-primary/10 text-primary">
                <Fingerprint size={21} aria-hidden="true" />
              </div>

              <section className="rounded-lg border border-border bg-card/65 p-4">
                <p className="text-xs text-muted-foreground">SimHash bucket</p>
                <p className="mt-2 break-all font-mono text-sm text-foreground">
                  {result.simhash_bucket}
                </p>
              </section>

              <section>
                <h3 className="mb-3 text-sm font-semibold text-foreground">
                  Provider directional scores
                </h3>

                {result.scores.length === 0 ? (
                  <p className="text-sm text-muted-foreground">No provider scores were returned.</p>
                ) : (
                  <div className="space-y-2">
                    {result.scores.map((score) => (
                      <div
                        key={score.provider_id}
                        className="flex items-center justify-between gap-3 rounded-lg border border-border bg-card/65 p-3"
                      >
                        <span className="text-sm font-medium text-foreground">
                          {score.provider_id}
                        </span>
                        <span className="font-mono text-sm text-foreground">
                          {score.directional_score.toFixed(8)}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </section>

              <div className="rounded-lg border border-border bg-background/55 p-4">
                <p className="mb-2 text-xs font-semibold text-foreground">
                  Interpretation and limitation
                </p>
                <p className="text-xs leading-6 text-muted-foreground">{result.interpretation}</p>
                <p className="mt-3 text-xs leading-6 text-muted-foreground">
                  These values are uncalibrated directional scores. The highest score is not proof
                  of provider identity or watermark presence. No validated detection threshold has
                  been established.
                </p>
              </div>
            </div>
          ) : null}
        </div>
      </PanelCard>
    </div>
  );
}
