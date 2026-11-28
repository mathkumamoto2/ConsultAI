"""Extract page-numbered text from a selectable-text PDF."""

from pypdf import PdfReader


def extract_pdf_pages(pdf_path: str) -> list[dict[str, int | str]]:
    """Return non-blank pages, preserving the original one-based page numbers."""
    reader = PdfReader(pdf_path)
    result: list[dict[str, int | str]] = []

    for index, page in enumerate(reader.pages, start=1):
        text = page.extract_text()
        if not text or not text.strip():
            continue
        result.append({"page": index, "text": text.strip()})

    return result
