import { useState, type FormEvent } from "react";
import { ArrowRight, ScanSearch } from "lucide-react";

import { attributeText, type AttributionResponse } from "@/lib/farad-api";

import {
  EmptyState,
  ErrorNotice,
  LoadingState,
  PanelCard,
  PanelHeading,
} from "./workflow-primitives";

export function AttributionPanel() {
  const [text, setText] = useState("");
  const [result, setResult] = useState<AttributionResponse | null>(null);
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
      setResult(await attributeText(trimmedText, 10));
    } catch (requestError) {
      setError(
        requestError instanceof Error
          ? requestError.message
          : "An unexpected attribution error occurred.",
      );
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <div className="grid gap-4 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]">
      <PanelCard>
        <PanelHeading
          eyebrow="01 / Analyze"
          title="Source Attribution"
          detail="POST /api/attribute"
        />

        <form onSubmit={handleSubmit}>
          <label
            htmlFor="attribution-text"
            className="mb-2 block text-xs font-medium text-secondary-foreground"
          >
            Document or passage
          </label>

          <textarea
            id="attribution-text"
            value={text}
            onChange={(event) => setText(event.target.value)}
            placeholder="Paste the text whose passages you want to compare against the indexed source windows"
            rows={9}
            className="min-h-48 w-full resize-y rounded-lg border border-input bg-card/75 px-3.5 py-3 text-sm leading-6 text-foreground outline-hidden transition-colors placeholder:text-muted-foreground/75 focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/40"
          />

          <p className="mt-2 text-[11px] leading-5 text-muted-foreground">
            Compares text windows against the indexed attribution reference collection and returns
            the closest source-window matches.
          </p>

          <button
            type="submit"
            disabled={!text.trim() || isLoading}
            className="mt-5 inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-lg bg-primary px-4 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-45"
          >
            {isLoading ? "Analyzing..." : "Analyze source matches"}
            {!isLoading ? <ArrowRight size={16} aria-hidden="true" /> : null}
          </button>
        </form>
      </PanelCard>

      <PanelCard>
        <PanelHeading eyebrow="02 / Results" title="Source-window matches" />

        <div aria-live="polite">
          {isLoading ? (
            <LoadingState label="Comparing text against the attribution index. Initial loading may take longer." />
          ) : null}

          {!isLoading && error ? <ErrorNotice message={error} /> : null}

          {!isLoading && !error && result === null ? (
            <EmptyState
              title="Ready to analyze"
              description="Submit text to inspect matching source windows and provider-level similarity summaries."
            />
          ) : null}

          {!isLoading && !error && result ? (
            <div className="space-y-5">
              <section>
                <h3 className="mb-3 text-sm font-semibold text-foreground">
                  Provider similarity summary
                </h3>

                {result.provider_summary.length === 0 ? (
                  <p className="text-sm text-muted-foreground">No provider summary was returned.</p>
                ) : (
                  <div className="space-y-2">
                    {result.provider_summary.map((item) => (
                      <div
                        key={item.provider_id}
                        className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border bg-card/65 p-3"
                      >
                        <div>
                          <p className="text-sm font-medium text-foreground">{item.provider_id}</p>
                          <p className="mt-1 text-[11px] text-muted-foreground">
                            {item.matched_windows} matched windows
                          </p>
                        </div>

                        <p className="font-mono text-sm text-foreground">
                          {item.mean_top_match_similarity.toFixed(6)}
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </section>

              <section>
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-sm font-semibold text-foreground">
                    Individual source matches
                  </h3>
                  <span className="font-mono text-[10px] text-muted-foreground">
                    {result.matches.length} total
                  </span>
                </div>

                {result.matches.length === 0 ? (
                  <p className="text-sm text-muted-foreground">
                    No source-window matches were returned.
                  </p>
                ) : (
                  <div className="space-y-3">
                    {result.matches.slice(0, 20).map((match, index) => (
                      <article
                        key={`${match.source_document_id}-${match.source_sentence_index}-${index}`}
                        className="rounded-lg border border-border bg-card/65 p-4"
                      >
                        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                          <p className="font-mono text-[10px] uppercase tracking-[0.13em] text-primary">
                            Match {String(index + 1).padStart(2, "0")}
                          </p>
                          <p className="font-mono text-[10px] text-muted-foreground">
                            Similarity{" "}
                            <span className="text-foreground">{match.similarity.toFixed(6)}</span>
                          </p>
                        </div>

                        <p className="mb-2 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                          Submitted text window
                        </p>
                        <p className="whitespace-pre-wrap break-words text-xs leading-5 text-foreground">
                          {match.answer_window}
                        </p>

                        <div className="my-3 border-t border-border/80" />

                        <p className="mb-2 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                          Matched source window
                        </p>
                        <p className="whitespace-pre-wrap break-words text-xs leading-5 text-secondary-foreground">
                          {match.source_window_text}
                        </p>

                        <dl className="mt-3 grid gap-2 border-t border-border/80 pt-3 text-xs sm:grid-cols-2">
                          <div>
                            <dt className="text-muted-foreground">Provider label</dt>
                            <dd className="mt-1 font-medium text-foreground">
                              {match.provider_id}
                            </dd>
                          </div>
                          <div>
                            <dt className="text-muted-foreground">Source document</dt>
                            <dd className="mt-1 break-all font-mono text-[10px] text-foreground">
                              {match.source_document_id}
                            </dd>
                          </div>
                          <div>
                            <dt className="text-muted-foreground">Source sentence index</dt>
                            <dd className="mt-1 font-mono text-foreground">
                              {match.source_sentence_index}
                            </dd>
                          </div>
                        </dl>
                      </article>
                    ))}

                    {result.matches.length > 20 ? (
                      <p className="text-center text-xs text-muted-foreground">
                        Showing the first 20 of {result.matches.length} matches.
                      </p>
                    ) : null}
                  </div>
                )}
              </section>

              <div className="rounded-lg border border-border bg-background/55 p-4">
                <p className="text-xs leading-6 text-muted-foreground">
                  These are semantic source-window matches, not verified document provenance or
                  proof of provider identity.
                </p>
              </div>
            </div>
          ) : null}
        </div>
      </PanelCard>
    </div>
  );
}
