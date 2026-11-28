"""Chroma persistence of page-numbered chunks.

Only single-user local development is supported. Document deletion, retrieval,
authentication and multi-tenant isolation are not implemented.
"""

from pathlib import Path

import chromadb

from app.embedding import embed_text

CHROMA_PATH = Path(__file__).resolve().parents[1] / "data" / "chroma"
COLLECTION_NAME = "consultai_chunks"


def get_collection():
    """Create/reuse the local vector collection with cosine distance."""
    client = chromadb.PersistentClient(path=str(CHROMA_PATH))
    return client.get_or_create_collection(
        name=COLLECTION_NAME,
        configuration={"hnsw": {"space": "cosine"}},
        embedding_function=None,
    )


def save_chunks(
    chunks: list[dict[str, int | str]], document_id: str
) -> int:
    """Upsert chunks; return the number of submitted records (not DB total)."""
    if not chunks:
        return 0
    if not document_id or not document_id.strip():
        raise ValueError("document_id must be non-empty")

    ids: list[str] = []
    documents: list[str] = []
    metadatas: list[dict[str, int | str]] = []

    for chunk in chunks:
        page = chunk["page"]
        chunk_index = chunk["chunk_index"]
        content = chunk["text"]
        if (
            not isinstance(page, int)
            or page < 1
            or not isinstance(chunk_index, int)
            or chunk_index < 1
            or not isinstance(content, str)
            or not content.strip()
        ):
            raise ValueError("Invalid chunk data")

        ids.append(f"{document_id}-p{page}-c{chunk_index}")
        documents.append(content)
        metadatas.append({
            "document_id": document_id,
            "page": page,
            "chunk_index": chunk_index,
        })

    if len(ids) != len(set(ids)):
        raise ValueError("Duplicate chunk identifiers in one batch")

    embeddings = embed_text(documents)
    if len(embeddings) != len(documents):
        raise ValueError("Number of embeddings does not match documents")

    collection = get_collection()
    collection.upsert(
        ids=ids,
        documents=documents,
        embeddings=embeddings,
        metadatas=metadatas,
    )
    return len(chunks)
