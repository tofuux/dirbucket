import hashlib
import hmac
import json
import re
import threading
from pathlib import Path

import faiss
import numpy as np
import pandas as pd
import requests
from sentence_transformers import SentenceTransformer

from . import config


class FaradEngine:
    """Local FARAD engine. Existing indexes and datasets are read-only."""

    def __init__(self):
        self._lock = threading.RLock()
        self._attribution_lock = threading.Lock()

        self.embedding_model = SentenceTransformer(
            config.EMBEDDING_MODEL,
            device="cpu",
            local_files_only=True,
        )

        self.retrieval_index = faiss.read_index(str(config.RETRIEVAL_INDEX_PATH))
        self.retrieval_chunks = pd.read_parquet(config.RETRIEVAL_CHUNKS_PATH)
        self.retrieval_corpus = pd.read_parquet(config.RETRIEVAL_CORPUS_PATH)

        # Small projection is mapped before validation; no large embedding
        # matrix is loaded into memory.
        self.simhash_projection = np.load(
            config.SIMHASH_PROJECTION_PATH,
            mmap_mode="r",
        )

        self._validate_retrieval_artifacts()

        # The large attribution index remains lazy-loaded on first use.
        with open(config.PROVIDER_KEYS_PATH, "r", encoding="utf-8") as f:
            key_data = json.load(f)

        if not isinstance(key_data, dict):
            raise ValueError("Provider key file must contain a JSON object.")

        self.provider_secret_keys = {
            provider: bytes.fromhex(value)
            for provider, value in key_data.items()
        }

        self.attribution_index = None
        self.attribution_windows = None

    def _validate_retrieval_artifacts(self):
        if self.retrieval_index.d != config.EMBEDDING_DIM:
            raise ValueError(
                f"Retrieval index dimension is {self.retrieval_index.d}, "
                f"expected {config.EMBEDDING_DIM}."
            )

        if self.retrieval_index.ntotal != len(self.retrieval_chunks):
            raise ValueError(
                "Retrieval FAISS row count does not match retrieval_chunks.parquet."
            )

        required_chunks = {"document_id", "provider_id"}
        required_corpus = {"document_id", "provider_id", "document_text"}

        if not required_chunks.issubset(self.retrieval_chunks.columns):
            raise ValueError("retrieval_chunks.parquet is missing required columns.")

        if not required_corpus.issubset(self.retrieval_corpus.columns):
            raise ValueError("retrieval_corpus.parquet is missing required columns.")

        if self.simhash_projection.shape != (
            config.EMBEDDING_DIM, 96
        ):
            raise ValueError(
                f"Unexpected SimHash projection shape: "
                f"{self.simhash_projection.shape}"
            )

    def _embed(self, texts):
        vectors = self.embedding_model.encode(
            texts,
            normalize_embeddings=True,
            convert_to_numpy=True,
            show_progress_bar=False,
        )
        vectors = np.asarray(vectors, dtype=np.float32)
        if vectors.ndim == 1:
            vectors = vectors.reshape(1, -1)
        if vectors.shape[1] != config.EMBEDDING_DIM:
            raise ValueError("Embedding model returned an unexpected dimension.")
        return np.ascontiguousarray(vectors)

    def retrieve_documents(self, query, top_k=5, candidate_k=None):
        top_k = max(1, min(int(top_k), 20))
        candidate_k = candidate_k or max(30, top_k * 6)
        candidate_k = min(
            int(candidate_k),
            self.retrieval_index.ntotal,
            config.MAX_REFERENCE_DOCUMENTS,
        )

        query_vector = self._embed([query])
        scores, indices = self.retrieval_index.search(query_vector, candidate_k)

        corpus_by_id = self.retrieval_corpus.drop_duplicates(
            "document_id"
        ).set_index("document_id", drop=False)

        candidates = []
        seen_docs = set()

        for score, idx in zip(scores[0], indices[0]):
            if idx < 0 or idx >= len(self.retrieval_chunks):
                continue

            chunk = self.retrieval_chunks.iloc[int(idx)]
            document_id = chunk["document_id"]

            if document_id in seen_docs or document_id not in corpus_by_id.index:
                continue

            seen_docs.add(document_id)
            document = corpus_by_id.loc[document_id]

            # Handle a possible duplicated index defensively.
            if isinstance(document, pd.DataFrame):
                document = document.iloc[0]

            candidates.append({
                "document_id": str(document_id),
                "provider_id": str(document["provider_id"]),
                "score": float(score),
                "text": str(document["document_text"]),
            })

        # Prefer provider diversity first, then fill remaining slots by score.
        selected = []
        selected_ids = set()
        selected_providers = set()

        for item in candidates:
            if item["provider_id"] not in selected_providers:
                selected.append(item)
                selected_ids.add(item["document_id"])
                selected_providers.add(item["provider_id"])
                if len(selected) >= top_k:
                    return selected

        for item in candidates:
            if item["document_id"] not in selected_ids:
                selected.append(item)
                selected_ids.add(item["document_id"])
                if len(selected) >= top_k:
                    break

        return selected

    def generate_rag_answer(self, query, documents):
        if not documents:
            return "No relevant reference documents were retrieved."

        context_parts = []
        for i, doc in enumerate(documents, start=1):
            context_parts.append(
                f"[Reference {i} | {doc['provider_id']} | {doc['document_id']}]\n"
                f"{doc['text'][:12000]}"
            )

        prompt = (
            "Answer the user's question using the reference material below. "
            "Do not invent facts that are not supported by the references. "
            "If the references are insufficient, say so. "
            "Cite supporting references using [Reference N].\n\n"
            f"REFERENCE MATERIAL:\n\n{chr(10).join(context_parts)}\n\n"
            f"USER QUESTION: {query}\n\n"
            "ANSWER:"
        )

        response = requests.post(
            f"{config.OLLAMA_URL}/api/generate",
            json={
                "model": config.OLLAMA_MODEL,
                "prompt": prompt,
                "stream": False,
            },
            timeout=600,
        )
        response.raise_for_status()
        payload = response.json()
        answer = payload.get("response", "").strip()
        if not answer:
            raise RuntimeError("Ollama returned an empty response.")
        return answer

    @staticmethod
    def _make_answer_windows(text):
        sentences = re.split(r"(?<=[.!?])\s+", text.strip())
        windows = []

        for sentence_index, sentence in enumerate(sentences):
            words = sentence.split()
            if not words:
                continue

            if len(words) <= config.ANSWER_WINDOW_SIZE:
                windows.append({
                    "sentence_index": sentence_index,
                    "start_word": 0,
                    "text": sentence,
                })
                continue

            start = 0
            while start < len(words):
                window_words = words[start:start + config.ANSWER_WINDOW_SIZE]
                if not window_words:
                    break
                windows.append({
                    "sentence_index": sentence_index,
                    "start_word": start,
                    "text": " ".join(window_words),
                })
                if start + config.ANSWER_WINDOW_SIZE >= len(words):
                    break
                start += config.ANSWER_WINDOW_STRIDE

        return windows

    def _load_attribution_artifacts(self):
        if self.attribution_index is not None:
            return

        with self._attribution_lock:
            if self.attribution_index is not None:
                return

            index = faiss.read_index(str(config.ATTRIBUTION_INDEX_PATH))
            windows = pd.read_parquet(config.ATTRIBUTION_WINDOWS_PATH)

            if index.d != config.EMBEDDING_DIM:
                raise ValueError("Attribution index has an unexpected dimension.")
            if index.ntotal != len(windows):
                raise ValueError(
                    "Attribution index row count does not match its parquet metadata."
                )

            self.attribution_index = index
            self.attribution_windows = windows

    def attribute_text(self, text, top_k=10):
        self._load_attribution_artifacts()
        windows = self._make_answer_windows(text)

        if not windows:
            return {"matches": [], "provider_summary": []}

        vectors = self._embed([w["text"] for w in windows])
        scores, indices = self.attribution_index.search(
            vectors,
            max(1, min(int(top_k), 20)),
        )

        matches = []
        provider_totals = {}

        for window_number, (window_scores, window_indices) in enumerate(
            zip(scores, indices)
        ):
            for score, idx in zip(window_scores, window_indices):
                if idx < 0 or idx >= len(self.attribution_windows):
                    continue

                source = self.attribution_windows.iloc[int(idx)]
                item = {
                    "answer_window": windows[window_number]["text"],
                    "similarity": float(score),
                    "source_document_id": str(source["document_id"]),
                    "provider_id": str(source["provider_id"]),
                    "source_window_text": str(source["window_text"]),
                    "source_sentence_index": int(source["sentence_index"]),
                }
                matches.append(item)

                provider = item["provider_id"]
                provider_totals.setdefault(provider, []).append(item["similarity"])

        summary = [
            {
                "provider_id": provider,
                "mean_top_match_similarity": float(np.mean(values)),
                "matched_windows": len(values),
            }
            for provider, values in provider_totals.items()
        ]
        summary.sort(
            key=lambda x: x["mean_top_match_similarity"],
            reverse=True,
        )

        return {"matches": matches, "provider_summary": summary}

    def _simhash_bucket(self, embedding):
        projection = np.asarray(self.simhash_projection)
        bits = embedding @ projection
        return "".join("1" if value >= 0 else "0" for value in bits)

    def _secret_direction(self, provider_id, bucket_code):
        if provider_id not in self.provider_secret_keys:
            raise ValueError(f"Unknown provider_id: {provider_id}")

        secret_key = self.provider_secret_keys[provider_id]
        digest = hmac.new(
            secret_key,
            bucket_code.encode("utf-8"),
            hashlib.sha256,
        ).digest()

        seed = int.from_bytes(digest[:16], byteorder="big")
        rng = np.random.default_rng(seed)
        direction = rng.normal(size=config.EMBEDDING_DIM).astype(np.float32)
        norm = np.linalg.norm(direction)

        if norm == 0:
            raise RuntimeError("Generated a zero-length watermark direction.")

        return direction / norm

    def score_watermark(self, text, provider_id=None):
        embedding = self._embed([text])[0]
        bucket = self._simhash_bucket(embedding)

        providers = (
            [provider_id]
            if provider_id
            else sorted(self.provider_secret_keys.keys())
        )

        scores = []
        for provider in providers:
            direction = self._secret_direction(provider, bucket)
            scores.append({
                "provider_id": provider,
                "directional_score": float(np.dot(embedding, direction)),
            })

        scores.sort(
            key=lambda item: item["directional_score"],
            reverse=True,
        )

        return {
            "simhash_bucket": bucket,
            "scores": scores,
            "interpretation": (
                "Uncalibrated directional scores only. No watermark-presence "
                "decision is made because a validated detection threshold has "
                "not been established."
            ),
        }
