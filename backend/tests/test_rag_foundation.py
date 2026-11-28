"""RAG foundation tests. Ollama/GPU are NOT required."""

import httpx
import pytest

from app import embedding, pdf_parser, vector_store
from app.chunking import split_text
from app.pdf_chunks import chunk_pdf_pages


def test_split_text_with_overlap_and_short_text():
    assert split_text("ABCDEFGHIJ", 4, 1) == ["ABCD", "DEFG", "GHIJ"]
    assert split_text("Hello", 10, 2) == ["Hello"]
    assert split_text("", 4, 1) == []
    assert split_text("ABCDE", 3, 0) == ["ABC", "DE"]


@pytest.mark.parametrize(
    ("chunk_size", "overlap"), [(0, 0), (3, -1), (3, 3), (3, 4)]
)
def test_split_text_rejects_invalid_settings(chunk_size, overlap):
    with pytest.raises(ValueError):
        split_text("abc", chunk_size, overlap)


def test_chunk_pdf_pages_preserves_original_page_numbers():
    pages = [
        {"page": 1, "text": "ABCDEFGHIJ"},
        {"page": 3, "text": "KLMNO"},
    ]
    assert chunk_pdf_pages(pages, 4, 1) == [
        {"page": 1, "chunk_index": 1, "text": "ABCD"},
        {"page": 1, "chunk_index": 2, "text": "DEFG"},
        {"page": 1, "chunk_index": 3, "text": "GHIJ"},
        {"page": 3, "chunk_index": 1, "text": "KLMN"},
        {"page": 3, "chunk_index": 2, "text": "NO"},
    ]
    assert chunk_pdf_pages([], 4, 1) == []


def test_pdf_extraction_skips_blank_pages(monkeypatch):
    class FakePage:
        def __init__(self, text):
            self.text = text

        def extract_text(self):
            return self.text

    class FakePdfReader:
        def __init__(self, _path):
            self.pages = [FakePage(" Page one "), FakePage(None), FakePage("Third")]

    monkeypatch.setattr(pdf_parser, "PdfReader", FakePdfReader)
    assert pdf_parser.extract_pdf_pages("dummy.pdf") == [
        {"page": 1, "text": "Page one"},
        {"page": 3, "text": "Third"},
    ]


def test_embed_texts_using_mock_http(monkeypatch):
    def fake_post(url, *, json, timeout):
        assert url.endswith("/api/embed")
        assert json["input"] == ["A", "B"]
        assert timeout > 0
        return httpx.Response(
            status_code=200,
            request=httpx.Request("POST", url),
            json={"embeddings": [[0.1, 0.2], [0.3, 0.4]]},
        )

    monkeypatch.setattr(embedding.httpx, "post", fake_post)
    assert embedding.embed_text(["A", "B"]) == [[0.1, 0.2], [0.3, 0.4]]


def test_embed_empty_does_not_call_http(monkeypatch):
    def unexpected(*args, **kwargs):
        raise AssertionError("HTTP should not be called for an empty list")

    monkeypatch.setattr(embedding.httpx, "post", unexpected)
    assert embedding.embed_text([]) == []


def test_save_chunks_with_mock_collection(monkeypatch):
    recorded = {}

    class FakeCollection:
        def upsert(self, **kwargs):
            recorded.update(kwargs)

    monkeypatch.setattr(vector_store, "get_collection", lambda: FakeCollection())
    monkeypatch.setattr(vector_store, "embed_text", lambda texts: [[1.0] for _ in texts])

    chunks = [
        {"page": 1, "chunk_index": 1, "text": "Alpha"},
        {"page": 3, "chunk_index": 1, "text": "Beta"},
    ]
    assert vector_store.save_chunks(chunks, "doc-one") == 2
    assert recorded["ids"] == ["doc-one-p1-c1", "doc-one-p3-c1"]
    assert recorded["documents"] == ["Alpha", "Beta"]
    assert recorded["embeddings"] == [[1.0], [1.0]]
    assert recorded["metadatas"][1] == {
        "document_id": "doc-one", "page": 3, "chunk_index": 1
    }


def test_save_empty_chunks_returns_zero(monkeypatch):
    def unexpected(*args, **kwargs):
        raise AssertionError("No database connection for empty input")

    monkeypatch.setattr(vector_store, "get_collection", unexpected)
    assert vector_store.save_chunks([], "doc-one") == 0
