# ConsultAI RAG progress — 2026-11-28

This draft PR contains the RAG foundation reconstructed from the learning
conversation and reviewed examples. **It does not read or commit the actual
files in the user's desktop WSL filesystem.** Verify differences before merge.

## Completed at the code level
1. `app/pdf_parser.py`: extract text per PDF page; skip empty pages;
   retain original page numbers
2. `app/chunking.py`: fixed-length character chunks with overlap
3. `app/pdf_chunks.py`: preserve page and per-page chunk indices
4. `app/embedding.py`: embed an ordered list of strings via Ollama
5. `app/vector_store.py`: save chunks, embeddings and citations into Chroma
6. `tests/test_rag_foundation.py`: offline tests with mocked PDF/HTTP/Chroma

## Not yet done
- Chroma similarity search (`search_chunks`)
- PDF upload API, citations in generation response, RAG answer generation
- Real-pdf integration tests, end-to-end tests, evaluation
- Per-user authorization, secure file handling, document replacement/deletion
- Production-scale batching and robustness

## Continuing on a lower-memory laptop (no local LLM needed)

```bash
git clone https://github.com/mathkumamoto2/ConsultAI.git
cd ConsultAI
git switch feat/rag-preprocessing-20261128
cd backend
uv python install 3.12
uv sync
uv run pytest
```

Tests do not invoke Ollama, so a local model is not needed.
They still need Python dependencies to install. For running the
actual `embed_text()` function, a reachable Ollama instance is required.
Do not commit `.env`, local PDF documents, virtual environments or the
`data/chroma` directory.

## PR order
This feature branch is based on
`chore/ai-backend-setup-20261128` (draft PR #22).
Merge that branch into main first or rebase this PR after #22 is merged.
No code was changed on main and neither PR is merged.
