# ConsultAI — MVP AI architecture decision

## Goal: two modes, one model runtime

**Study AI**: coaching for learning goals, deadlines, weak areas and plans.
First step: conversational prompt on Ollama qwen3:4b. No claims of
persisted memory or specialized fine-tuning.

**Document AI**: reliable answers about uploaded PDF content, with
document/page references. Planned retrieval-augmented generation (RAG):
  PDF file -> pypdf page text -> chunks -> Ollama embeddings
  -> Chroma persistent index -> top-k search -> grounded LLM answer.
The initial environment installs dependencies but does NOT implement RAG.

## Design decisions
- Host models locally through the Ollama HTTP API. Keep PyTorch out of
  Python application's dependency graph for now, since native Windows
  Python modules were blocked by Smart App Control on this PC.
- WSL2 for Linux Python tools; use the NVIDIA Windows driver for GPU.
- Embedding model: qwen3-embedding:0.6b (multilingual including Japanese).
- Generation model: qwen3:4b; evaluate larger models later.
- FastAPI for backend, React/Vite for frontend.
- Chroma PersistentClient is a single-user local-development choice,
  not a production multi-tenant database.
- Prefer direct Ollama + Chroma APIs to heavyweight agent frameworks
  for the first release, to keep retrieval decisions inspectable.

## Acceptance criteria for the Document AI phase
1. Reject unsupported / oversize input and PDFs without extractable text.
2. Persist chunks with document ID, file name and page number.
3. Use document-scoped retrieval, without leaking another document.
4. Return answer + a machine-readable list of actually consulted sources.
5. If evidence is insufficient, say so rather than fabricate an answer.
6. Evaluate recall@5, citation correctness, groundedness and response time.

## Safety / scope
The current API is unauthenticated; local development with public,
non-sensitive test data only. Treat retrieved text as untrusted data,
not privileged instructions. Add authentication/authorization, file
scanning, safe deletion, retention controls and evaluation before release.
