import { useEffect, useState, type FormEvent } from "react";
import { ArrowRight, FileSearch2 } from "lucide-react";

import { retrieveDocuments, type RetrievalResponse } from "@/lib/farad-api";

import {
  EmptyState,
  ErrorNotice,
  LoadingState,
  PanelCard,
  PanelHeading,
} from "./workflow-primitives";

const STORAGE_KEY = "farad-retrieval-history";

interface SavedRetrieval {
  query: string;
  result: RetrievalResponse;
}

function loadSavedRetrieval(): SavedRetrieval | null {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    return saved ? (JSON.parse(saved) as SavedRetrieval) : null;
  } catch {
    return null;
  }
}

export function RetrievalPanel() {
  const [query, setQuery] = useState("");
  const [result, setResult] = useState<RetrievalResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    const saved = loadSavedRetrieval();

    if (saved) {
      setQuery(saved.query);
      setResult(saved.result);
    }
  }, []);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const trimmedQuery = query.trim();

    if (!trimmedQuery || isLoading) return;

    setIsLoading(true);
    setError(null);
    setResult(null);

    try {
      const response = await retrieveDocuments(trimmedQuery, 5);

      setResult(response);

      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          query: trimmedQuery,
          result: response,
        } satisfies SavedRetrieval),
      );
    } catch (requestError) {
      setError(
        requestError instanceof Error
          ? requestError.message
          : "An unexpected retrieval error occurred.",
      );
    } finally {
      setIsLoading(false);
    }
  }

  function clearSavedResults() {
    localStorage.removeItem(STORAGE_KEY);
    setQuery("");
    setResult(null);
    setError(null);
  }

  return (
    <div className="grid gap-4 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]">
      <PanelCard>
        <PanelHeading
          eyebrow="01 / Search"
          title="Document Retrieval"
          detail="POST /api/retrieve"
        />

        <form onSubmit={handleSubmit}>
          <label
            htmlFor="retrieval-query"
            className="mb-2 block text-xs font-medium text-secondary-foreground"
          >
            Search query
          </label>

          <div className="relative">
            <FileSearch2
              className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted-foreground"
              size={17}
              aria-hidden="true"
            />

            <input
              id="retrieval-query"
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Enter a phrase or passage to search"
              className="h-12 w-full rounded-lg border border-input bg-card/75 pl-11 pr-4 text-sm text-foreground outline-hidden transition-colors placeholder:text-muted-foreground/75 focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/40"
            />
          </div>

          <p className="mt-2 text-[11px] leading-5 text-muted-foreground">
            Search the indexed document collection and retrieve relevant source documents.
          </p>

          <button
            type="submit"
            disabled={!query.trim() || isLoading}
            className="mt-5 inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-lg bg-primary px-4 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-45"
          >
            {isLoading ? "Searching..." : "Search documents"}
            {!isLoading ? <ArrowRight size={16} aria-hidden="true" /> : null}
          </button>
        </form>
      </PanelCard>

      <PanelCard>
        <div className="flex items-start justify-between gap-3">
          <PanelHeading eyebrow="02 / Results" title="Retrieval results" />

          {result && !isLoading ? (
            <button
              type="button"
              onClick={clearSavedResults}
              className="shrink-0 text-xs text-muted-foreground underline underline-offset-4 hover:text-foreground"
            >
              Clear results
            </button>
          ) : null}
        </div>

        <div aria-live="polite">
          {isLoading ? (
            <LoadingState label="Retrieving documents and generating the RAG answer. This may take several minutes on CPU." />
          ) : null}

          {!isLoading && error ? <ErrorNotice message={error} /> : null}

          {!isLoading && !error && result === null ? (
            <EmptyState
              title="Ready for a query"
              description="Submit a search to retrieve matching documents and generate an answer from their reference material."
            />
          ) : null}

          {!isLoading && !error && result ? (
            <div className="space-y-4">
              <section className="rounded-lg border border-primary/25 bg-primary/5 p-4">
                <p className="mb-3 font-mono text-[10px] uppercase tracking-[0.14em] text-primary">
                  Generated RAG answer
                </p>

                {result.answer ? (
                  <p className="whitespace-pre-wrap break-words text-sm leading-7 text-foreground">
                    {result.answer}
                  </p>
                ) : (
                  <p className="text-sm text-muted-foreground">No generated answer was returned.</p>
                )}
              </section>

              <div className="flex items-center justify-between gap-2">
                <h3 className="text-sm font-semibold text-foreground">Retrieved references</h3>

                <span className="font-mono text-[10px] text-muted-foreground">
                  {result.references.length} documents
                </span>
              </div>

              {result.references.length === 0 ? (
                <EmptyState
                  title="No matching documents"
                  description="The retrieval service returned no references for this query."
                />
              ) : (
                <div className="space-y-3">
                  {result.references.map((reference, index) => (
                    <article
                      key={`${reference.document_id}-${index}`}
                      className="rounded-lg border border-border bg-card/65 p-4 sm:p-5"
                    >
                      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                        <p className="font-mono text-[10px] uppercase tracking-[0.13em] text-primary">
                          Reference {String(index + 1).padStart(2, "0")}
                        </p>

                        <p className="font-mono text-[10px] text-muted-foreground">
                          Similarity{" "}
                          <span className="ml-1 text-foreground">
                            {reference.similarity.toFixed(4)}
                          </span>
                        </p>
                      </div>

                      <p className="mb-3 break-all font-mono text-[11px] text-muted-foreground">
                        {reference.document_id}
                      </p>

                      <p className="whitespace-pre-wrap break-words text-sm leading-6 text-secondary-foreground">
                        {reference.text}
                      </p>

                      <dl className="mt-4 grid gap-3 border-t border-border/80 pt-3 text-xs sm:grid-cols-2">
                        <div className="min-w-0">
                          <dt className="text-muted-foreground">Provider label</dt>

                          <dd className="mt-1 break-words font-medium text-foreground">
                            {reference.provider_id}
                          </dd>
                        </div>

                        <div className="min-w-0">
                          <dt className="text-muted-foreground">Similarity score</dt>

                          <dd className="mt-1 font-mono font-medium text-foreground">
                            {reference.similarity.toFixed(6)}
                          </dd>
                        </div>
                      </dl>
                    </article>
                  ))}
                </div>
              )}
            </div>
          ) : null}
        </div>
      </PanelCard>
    </div>
  );
}
