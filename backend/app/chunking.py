"""Minimal fixed-character chunking for the first RAG baseline."""


def split_text(
    text: str, chunk_size: int = 500, overlap: int = 100
) -> list[str]:
    """Split text with overlap, avoiding a repeated tail or infinite loop."""
    if chunk_size < 1:
        raise ValueError("chunk_size must be >= 1")
    if not 0 <= overlap < chunk_size:
        raise ValueError("overlap must be >= 0 and < chunk_size")

    result: list[str] = []
    start = 0

    while start < len(text):
        end = min(start + chunk_size, len(text))
        result.append(text[start:end])

        if end == len(text):
            break

        start = end - overlap

    return result
