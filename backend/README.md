# ConsultAI AI backend — local development

The current frontend is React + TypeScript + Vite in ../consultai-frontend.
This directory adds a local, *unauthenticated* FastAPI development server.
Only Study AI chat and health checks are implemented. PDF RAG is the next step.

## Chosen components
- Windows 11 + WSL2 / Ubuntu, Python 3.12 and uv
- FastAPI, httpx and pydantic-settings
- Ollama qwen3:4b for generation
- Ollama qwen3-embedding:0.6b for multilingual document embeddings
- pypdf + Chroma (installed now; ingestion/search not yet implemented)
- pytest and ruff for verification

No PyTorch or Transformers Python installation is required to use Ollama.

## 1. First-time setup (Windows PowerShell as administrator)
- Run: wsl --list --verbose
- If Ubuntu is not installed, run: wsl --install -d Ubuntu-24.04
- Reboot if asked and complete Ubuntu username setup.
- Install VS Code WSL extension (ms-vscode-remote.remote-wsl).
- Update Windows NVIDIA driver if GPU is not visible inside WSL.
Do NOT install an NVIDIA Linux display driver inside WSL.

## 2. WSL Ubuntu terminal
Confirm GPU access: nvidia-smi
Install essential tools:
  sudo apt update
  sudo apt install -y git curl ca-certificates

Install uv (official Astral installer):
  curl -LsSf https://astral.sh/uv/install.sh | sh
  export PATH="$HOME/.local/bin:$PATH"

Install Ollama (official Linux installer):
  curl -fsSL https://ollama.com/install.sh | sh

Ensure Ollama is running. If 'curl http://localhost:11434/api/tags'
fails, use 'ollama serve' in a separate Ubuntu terminal. If the
systemd service is enabled, 'sudo systemctl start ollama' also works.

Download two free local models:
  ollama pull qwen3:4b
  ollama pull qwen3-embedding:0.6b

Clone repository (or use your local checkout) and check out the setup branch:
  mkdir -p ~/projects && cd ~/projects
  git clone https://github.com/mathkumamoto2/ConsultAI.git
  cd ConsultAI
  git switch chore/ai-backend-setup-20261128

Backend install & run:
  cd backend
  uv python install 3.12
  uv sync
  cp .env.example .env
  uv run python -m scripts.check_env
  uv run pytest
  uv run uvicorn app.main:app --host 127.0.0.1 --port 8000 --reload

Open http://localhost:8000/docs and http://localhost:8000/health
in the Windows browser. For VS Code: open the repository with 'code .'
in WSL and select backend/.venv/bin/python.

## 3. Frontend (Windows PowerShell)
The already installed Windows Node.js can be used; there is no need to
install Node twice just to run the UI.

  cd "$HOME\Desktop\ConsultAI-MVP\consultai-frontend"
  Copy-Item .env.example .env
  # Edit .env and set VITE_DEMO_MODE=false
  npm.cmd install
  npm.cmd run dev

In the UI choose "ログインせずに画面を見る"; use Study AI.
The Vite proxy routes /api/chat to http://127.0.0.1:8000/chat.
WSL2 normally forwards services to Windows localhost; if it does not,
verify the WSL networking mode and Windows firewall first.

## Security / development boundaries
- Bind Ollama and FastAPI to 127.0.0.1; do not expose them publicly.
- The existing login is an untrusted prototype, not real authentication.
- Avoid real student records, personal data or confidential PDFs until
  user isolation, access controls, deletion and retention are implemented.
- Never commit .env, uploaded PDFs, vector indexes, API keys or datasets.
- Study chat uses no persistent memory. Document upload/search endpoints
  are NOT implemented: dependencies are installed for the next stage.
- 'uv sync' resolves dependencies locally. After validating the environment,
  commit the generated uv.lock to pin all transitive versions.

## Future API plan
- POST /documents/upload: validate PDF, extract text + page references,
  chunk and embed in Chroma, return opaque document_id.
- POST /chat {mode:"document",document_id,messages}: retrieve scoped
  chunks, generate grounded answer, return citations.
- POST /chat {mode:"study",messages}: already implemented.
- Add proper authentication before multi-user use.

References:
- https://docs.ollama.com/linux
- https://docs.ollama.com/api/chat
- https://docs.ollama.com/api/embed
- https://code.visualstudio.com/docs/remote/wsl
- https://docs.nvidia.com/cuda/wsl-user-guide/index.html
