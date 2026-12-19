import os
from pathlib import Path

BACKEND_DIR = Path(__file__).resolve().parents[1]
OUTPUTS_DIR = BACKEND_DIR / "outputs"

OLLAMA_URL = os.getenv("OLLAMA_URL", "http://localhost:11434").rstrip("/")
OLLAMA_MODEL = os.getenv("OLLAMA_MODEL", "llama3.2:latest")

EMBEDDING_MODEL = os.getenv(
    "EMBEDDING_MODEL",
    "sentence-transformers/all-mpnet-base-v2"
)
EMBEDDING_DIM = 768
ANSWER_WINDOW_SIZE = 28
ANSWER_WINDOW_STRIDE = 14
DEFAULT_ATTRIBUTION_TOP_K = 10
MAX_REFERENCE_DOCUMENTS = 120

RETRIEVAL_INDEX_PATH = OUTPUTS_DIR / "retrieval_index.faiss"
RETRIEVAL_CHUNKS_PATH = OUTPUTS_DIR / "retrieval_chunks_clean.parquet"
RETRIEVAL_CORPUS_PATH = OUTPUTS_DIR / "retrieval_corpus.parquet"

ATTRIBUTION_INDEX_PATH = OUTPUTS_DIR / "attribution_index.faiss"
ATTRIBUTION_WINDOWS_PATH = OUTPUTS_DIR / "attribution_windows.parquet"

SIMHASH_PROJECTION_PATH = OUTPUTS_DIR / "simhash_projection.npy"
PROVIDER_KEYS_PATH = OUTPUTS_DIR / "provider_secret_keys.json"
