"""Check that the local Ollama server and required models are available.

Run from backend/: uv run python -m scripts.check_env
This does NOT verify that inference is running on the GPU.
"""
import sys

import httpx

from app.main import get_settings


def main() -> int:
    settings = get_settings()
    url = f"{settings.ollama_base_url.rstrip('/')}/api/tags"
    print(f"Python: {sys.version.split()[0]}")
    print(f"Ollama: {url}")
    try:
        response = httpx.get(url, timeout=10.0)
        response.raise_for_status()
        names = {
            item.get("name")
            for item in response.json().get("models", [])
            if isinstance(item, dict)
        }
    except (httpx.HTTPError, ValueError) as exc:
        print(f"ERROR: Ollama connection failed ({type(exc).__name__})")
        return 1

    ok = True
    for label, model in (
        ("chat", settings.ollama_chat_model),
        ("embedding", settings.ollama_embed_model),
    ):
        available = model in names
        print(f"{label}: {model} -> {'ready' if available else 'NOT downloaded'}")
        ok &= available
    print("Use 'ollama ps' during a request to confirm GPU use.")
    return 0 if ok else 1


if __name__ == "__main__":
    raise SystemExit(main())
