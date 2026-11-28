"""Ollama embedding client used by local RAG development.

Requires a running Ollama server and the configured embedding model.
The tests mock HTTP so the laptop does not need a local LLM.
"""

import httpx

from app.main import get_settings


def embed_text(texts: list[str]) -> list[list[float]]:
    """Return one embedding per input text, in the same order."""
    if not texts:
        return []
    if any(not isinstance(text, str) or not text.strip() for text in texts):
        raise ValueError("texts must contain non-blank strings")

    settings = get_settings()
    response = httpx.post(
        f"{settings.ollama_base_url.rstrip('/')}/api/embed",
        json={
            "model": settings.ollama_embed_model,
            "input": texts,
        },
        timeout=120.0,
    )
    response.raise_for_status()

    data = response.json()
    embeddings = data.get("embeddings") if isinstance(data, dict) else None
    if not isinstance(embeddings, list) or len(embeddings) != len(texts):
        raise ValueError("Invalid Ollama embeddings response")

    if any(not isinstance(vector, list) or not vector for vector in embeddings):
        raise ValueError("Ollama returned an empty or malformed vector")

    return embeddings
