export interface RetrievedDocument {
  document_id: string;
  provider_id: string;
  similarity: number;
  text: string;
}

export interface RetrievalResponse {
  query: string;
  answer: string | null;
  references: RetrievedDocument[];
}

export interface RetrievalRequest {
  query: string;
  top_k: number;
  generate_answer: boolean;
}

export interface AttributionMatch {
  answer_window: string;
  similarity: number;
  source_document_id: string;
  provider_id: string;
  source_window_text: string;
  source_sentence_index: number;
}

export interface ProviderSummary {
  provider_id: string;
  mean_top_match_similarity: number;
  matched_windows: number;
}

export interface AttributionResponse {
  matches: AttributionMatch[];
  provider_summary: ProviderSummary[];
}

export interface WatermarkScore {
  provider_id: string;
  directional_score: number;
}

export interface WatermarkResponse {
  simhash_bucket: string;
  scores: WatermarkScore[];
  interpretation: string;
}

type ViteImportMeta = ImportMeta & {
  readonly env?: {
    readonly VITE_API_BASE_URL?: string;
  };
};

function getApiUrl(path: string): string {
  const configuredBase = (import.meta as ViteImportMeta).env?.VITE_API_BASE_URL?.trim();

  const apiBase = configuredBase ? configuredBase.replace(/\/+$/, "") : "http://127.0.0.1:8000";

  return `${apiBase}${path}`;
}

async function postJson(path: string, payload: object): Promise<unknown> {
  let response: Response;

  try {
    response = await fetch(getApiUrl(path), {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body: JSON.stringify(payload),
    });
  } catch {
    throw new Error(
      `Cannot reach FARAD backend at ${getApiUrl(path)}. Check that FastAPI is running.`,
    );
  }

  if (!response.ok) {
    let detail = `HTTP ${response.status}`;

    try {
      const errorBody: unknown = await response.json();

      if (isRecord(errorBody) && typeof errorBody["detail"] === "string") {
        detail = errorBody["detail"];
      }
    } catch {
      // Keep the HTTP status as the error detail.
    }

    throw new Error(`${path}: ${detail}`);
  }

  try {
    return await response.json();
  } catch {
    throw new Error(`The response from ${path} was not valid JSON.`);
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export async function retrieveDocuments(query: string, topK = 5): Promise<RetrievalResponse> {
  const payload = await postJson("/api/retrieve", {
    query,
    top_k: topK,
    generate_answer: true,
  });

  if (
    !isRecord(payload) ||
    typeof payload["query"] !== "string" ||
    !(typeof payload["answer"] === "string" || payload["answer"] === null) ||
    !Array.isArray(payload["references"])
  ) {
    throw new Error("Unexpected retrieval response format.");
  }

  const references: RetrievedDocument[] = payload["references"].map(
    (item: unknown, index: number) => {
      if (
        !isRecord(item) ||
        typeof item["document_id"] !== "string" ||
        typeof item["provider_id"] !== "string" ||
        typeof item["similarity"] !== "number" ||
        typeof item["text"] !== "string"
      ) {
        throw new Error(`Retrieved reference ${index + 1} has an invalid format.`);
      }

      return {
        document_id: item["document_id"],
        provider_id: item["provider_id"],
        similarity: item["similarity"],
        text: item["text"],
      };
    },
  );

  return {
    query: payload["query"],
    answer: payload["answer"],
    references,
  };
}

export async function attributeText(text: string, topK = 10): Promise<AttributionResponse> {
  const payload = await postJson("/api/attribute", {
    text,
    top_k: topK,
  });

  if (
    !isRecord(payload) ||
    !Array.isArray(payload["matches"]) ||
    !Array.isArray(payload["provider_summary"])
  ) {
    throw new Error("Unexpected attribution response format.");
  }

  const matches: AttributionMatch[] = payload["matches"].map((item: unknown, index: number) => {
    if (
      !isRecord(item) ||
      typeof item["answer_window"] !== "string" ||
      typeof item["similarity"] !== "number" ||
      typeof item["source_document_id"] !== "string" ||
      typeof item["provider_id"] !== "string" ||
      typeof item["source_window_text"] !== "string" ||
      typeof item["source_sentence_index"] !== "number"
    ) {
      throw new Error(`Attribution match ${index + 1} has an invalid format.`);
    }

    return {
      answer_window: item["answer_window"],
      similarity: item["similarity"],
      source_document_id: item["source_document_id"],
      provider_id: item["provider_id"],
      source_window_text: item["source_window_text"],
      source_sentence_index: item["source_sentence_index"],
    };
  });

  const provider_summary: ProviderSummary[] = payload["provider_summary"].map(
    (item: unknown, index: number) => {
      if (
        !isRecord(item) ||
        typeof item["provider_id"] !== "string" ||
        typeof item["mean_top_match_similarity"] !== "number" ||
        typeof item["matched_windows"] !== "number"
      ) {
        throw new Error(`Provider summary ${index + 1} has an invalid format.`);
      }

      return {
        provider_id: item["provider_id"],
        mean_top_match_similarity: item["mean_top_match_similarity"],
        matched_windows: item["matched_windows"],
      };
    },
  );

  return { matches, provider_summary };
}

export async function scoreWatermark(text: string, providerId = ""): Promise<WatermarkResponse> {
  const payload = await postJson("/api/watermark/score", {
    text,
    provider_id: providerId || null,
  });

  if (
    !isRecord(payload) ||
    typeof payload["simhash_bucket"] !== "string" ||
    typeof payload["interpretation"] !== "string" ||
    !Array.isArray(payload["scores"])
  ) {
    throw new Error("Unexpected watermark scoring response format.");
  }

  const scores: WatermarkScore[] = payload["scores"].map((item: unknown, index: number) => {
    if (
      !isRecord(item) ||
      typeof item["provider_id"] !== "string" ||
      typeof item["directional_score"] !== "number"
    ) {
      throw new Error(`Watermark score ${index + 1} has an invalid format.`);
    }

    return {
      provider_id: item["provider_id"],
      directional_score: item["directional_score"],
    };
  });

  return {
    simhash_bucket: payload["simhash_bucket"],
    scores,
    interpretation: payload["interpretation"],
  };
}
