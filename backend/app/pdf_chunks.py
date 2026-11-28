"""Apply the character chunker page by page without losing PDF citations."""

from app.chunking import split_text


def chunk_pdf_pages(
    pages: list[dict[str, int | str]],
    chunk_size: int = 500,
    overlap: int = 100,
) -> list[dict[str, int | str]]:
    """Return one-based page/chunk indices with each chunk's original text."""
    result: list[dict[str, int | str]] = []

    for page in pages:
        page_number = page["page"]
        content = page["text"]
        if not isinstance(page_number, int) or not isinstance(content, str):
            raise ValueError("Each page must contain an integer page and string text")

        for i, chunk in enumerate(
            split_text(content, chunk_size=chunk_size, overlap=overlap),
            start=1,
        ):
            result.append({
                "page": page_number,
                "chunk_index": i,
                "text": chunk,
            })

    return result
