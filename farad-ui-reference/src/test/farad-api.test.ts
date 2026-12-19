import { afterEach, describe, expect, it, vi } from "vitest";

import { retrieveDocuments, attributeText, scoreWatermark } from "@/lib/farad-api";

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("FARAD API client", () => {
  it("sends the correct retrieval request and parses the backend response", async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({
          query: "test query",
          answer: "Generated answer",
          references: [
            {
              document_id: "doc-001",
              provider_id: "Provider_1",
              similarity: 0.82,
              text: "Retrieved passage",
            },
          ],
        }),
        {
          status: 200,
          headers: { "Content-Type": "application/json" },
        },
      ),
    );

    vi.stubGlobal("fetch", fetchMock);

    await expect(retrieveDocuments("test query", 5)).resolves.toEqual({
      query: "test query",
      answer: "Generated answer",
      references: [
        {
          document_id: "doc-001",
          provider_id: "Provider_1",
          similarity: 0.82,
          text: "Retrieved passage",
        },
      ],
    });

    expect(fetchMock).toHaveBeenCalledWith(
      "http://127.0.0.1:8000/api/retrieve",
      expect.objectContaining({
        method: "POST",
        body: JSON.stringify({
          query: "test query",
          top_k: 5,
          generate_answer: true,
        }),
      }),
    );
  });

  it("parses source attribution matches and provider summaries", async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({
          matches: [
            {
              answer_window: "Submitted passage",
              similarity: 0.91,
              source_document_id: "doc-002",
              provider_id: "Provider_2",
              source_window_text: "Matched source passage",
              source_sentence_index: 3,
            },
          ],
          provider_summary: [
            {
              provider_id: "Provider_2",
              mean_top_match_similarity: 0.91,
              matched_windows: 1,
            },
          ],
        }),
        {
          status: 200,
          headers: { "Content-Type": "application/json" },
        },
      ),
    );

    vi.stubGlobal("fetch", fetchMock);

    await expect(attributeText("Submitted passage", 10)).resolves.toEqual({
      matches: [
        {
          answer_window: "Submitted passage",
          similarity: 0.91,
          source_document_id: "doc-002",
          provider_id: "Provider_2",
          source_window_text: "Matched source passage",
          source_sentence_index: 3,
        },
      ],
      provider_summary: [
        {
          provider_id: "Provider_2",
          mean_top_match_similarity: 0.91,
          matched_windows: 1,
        },
      ],
    });

    expect(fetchMock).toHaveBeenCalledWith(
      "http://127.0.0.1:8000/api/attribute",
      expect.objectContaining({
        method: "POST",
        body: JSON.stringify({
          text: "Submitted passage",
          top_k: 10,
        }),
      }),
    );
  });

  it("parses raw watermark directional scores", async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({
          simhash_bucket: "101010",
          scores: [
            {
              provider_id: "Provider_1",
              directional_score: 0.025,
            },
            {
              provider_id: "Provider_2",
              directional_score: -0.014,
            },
          ],
          interpretation: "Uncalibrated directional scores only.",
        }),
        {
          status: 200,
          headers: { "Content-Type": "application/json" },
        },
      ),
    );

    vi.stubGlobal("fetch", fetchMock);

    await expect(scoreWatermark("Test passage")).resolves.toEqual({
      simhash_bucket: "101010",
      scores: [
        {
          provider_id: "Provider_1",
          directional_score: 0.025,
        },
        {
          provider_id: "Provider_2",
          directional_score: -0.014,
        },
      ],
      interpretation: "Uncalibrated directional scores only.",
    });

    expect(fetchMock).toHaveBeenCalledWith(
      "http://127.0.0.1:8000/api/watermark/score",
      expect.objectContaining({
        method: "POST",
        body: JSON.stringify({
          text: "Test passage",
          provider_id: null,
        }),
      }),
    );
  });

  it("does not fabricate results when the backend returns an error", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        new Response(JSON.stringify({ detail: "Backend unavailable" }), {
          status: 500,
          headers: { "Content-Type": "application/json" },
        }),
      ),
    );

    await expect(retrieveDocuments("test query")).rejects.toThrow(
      "/api/retrieve: Backend unavailable",
    );
  });

  it("rejects malformed attribution responses", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        new Response(
          JSON.stringify({
            matches: [{ invalid: true }],
            provider_summary: [],
          }),
          {
            status: 200,
            headers: { "Content-Type": "application/json" },
          },
        ),
      ),
    );

    await expect(attributeText("test passage")).rejects.toThrow(
      "Attribution match 1 has an invalid format.",
    );
  });
});
