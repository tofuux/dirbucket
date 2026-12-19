from functools import lru_cache
from pathlib import Path

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware

from . import config
from .engine import FaradEngine
from .schemas import (
    AttributionRequest,
    RetrievalRequest,
    WatermarkScoreRequest,
)

app = FastAPI(
    title="DirBucket / FARAD API",
    description=(
        "Local retrieval, RAG, source-window attribution, and experimental "
        "watermark directional scoring."
    ),
    version="1.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173",
        "http://localhost:3000",
        "http://127.0.0.1:3000",
        "http://localhost:8081",
        "http://127.0.0.1:8081",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

_engine = None


def get_engine():
    global _engine
    if _engine is None:
        _engine = FaradEngine()
    return _engine


@app.get("/")
def root():
    return {
        "name": "DirBucket / FARAD API",
        "docs": "/docs",
        "health": "/health",
    }


@app.get("/health")
def health():
    required = [
        config.RETRIEVAL_INDEX_PATH,
        config.RETRIEVAL_CHUNKS_PATH,
        config.RETRIEVAL_CORPUS_PATH,
        config.ATTRIBUTION_INDEX_PATH,
        config.ATTRIBUTION_WINDOWS_PATH,
        config.SIMHASH_PROJECTION_PATH,
        config.PROVIDER_KEYS_PATH,
    ]
    missing = [str(path.name) for path in required if not path.exists()]

    return {
        "status": "ok" if not missing else "missing_artifacts",
        "missing_artifacts": missing,
        "engine_loaded": _engine is not None,
        "retrieval_loaded": (
            _engine is not None and _engine.retrieval_index is not None
        ),
        "attribution_loaded": (
            _engine is not None and _engine.attribution_index is not None
        ),
        "ollama_url": config.OLLAMA_URL,
        "ollama_model": config.OLLAMA_MODEL,
    }


@app.post("/api/retrieve")
def retrieve(request: RetrievalRequest):
    try:
        engine = get_engine()
        documents = engine.retrieve_documents(
            request.query,
            top_k=request.top_k,
        )
        answer = None
        if request.generate_answer:
            answer = engine.generate_rag_answer(request.query, documents)

        return {
            "query": request.query,
            "answer": answer,
            "references": [
                {
                    "document_id": doc["document_id"],
                    "provider_id": doc["provider_id"],
                    "similarity": doc["score"],
                    "text": doc["text"][:12000],
                }
                for doc in documents
            ],
        }
    except Exception as exc:
        raise HTTPException(status_code=500, detail=str(exc)) from exc


@app.post("/api/attribute")
def attribute(request: AttributionRequest):
    try:
        return get_engine().attribute_text(
            request.text,
            top_k=request.top_k,
        )
    except Exception as exc:
        raise HTTPException(status_code=500, detail=str(exc)) from exc


@app.post("/api/watermark/score")
def watermark_score(request: WatermarkScoreRequest):
    try:
        return get_engine().score_watermark(
            request.text,
            provider_id=request.provider_id,
        )
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
    except Exception as exc:
        raise HTTPException(status_code=500, detail=str(exc)) from exc
