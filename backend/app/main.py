"""ConsultAI local API bootstrap.

Only the study chat path is implemented. Document RAG is not implemented yet.
Do not expose this unauthenticated development API on a public network.
"""
from functools import lru_cache
from pathlib import Path
from typing import Literal

import httpx
from fastapi import FastAPI, HTTPException
from pydantic import BaseModel, Field
from pydantic_settings import BaseSettings, SettingsConfigDict

BACKEND_DIR = Path(__file__).resolve().parents[1]


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=BACKEND_DIR / ".env",
        extra="ignore",
    )
    ollama_base_url: str = "http://127.0.0.1:11434"
    ollama_chat_model: str = "qwen3:4b"
    ollama_embed_model: str = "qwen3-embedding:0.6b"


@lru_cache
def get_settings() -> Settings:
    return Settings()


class ChatMessage(BaseModel):
    role: Literal["user", "assistant"]
    content: str = Field(min_length=1, max_length=8000)


class ChatRequest(BaseModel):
    messages: list[ChatMessage] = Field(min_length=1, max_length=24)
    mode: Literal["study", "document"] = "study"


class ChatResponse(BaseModel):
    reply: str


STUDY_SYSTEM_PROMPT = (
    "あなたは学習相談に特化したConsultAIです。回答は日本語で、具体的かつ簡潔にしてください。"
    "ユーザーの現在の実力・目標・期限が足りなければ、必要なことだけ質問してください。"
    "提案では実行可能な次の行動を示してください。知らない事実や最新情報は推測で断定せず、"
    "資料を確認できていない場合はその旨を明示してください。"
)

app = FastAPI(
    title="ConsultAI Backend (local development)",
    version="0.1.0",
)


@app.get("/health")
def health() -> dict[str, str]:
    """Process readiness only; Ollama model readiness is checked separately."""
    return {"status": "ok"}


@app.get("/health/ollama")
async def ollama_health() -> dict[str, object]:
    settings = get_settings()
    try:
        async with httpx.AsyncClient(timeout=10.0) as client:
            response = await client.get(
                f"{settings.ollama_base_url.rstrip('/')}/api/tags"
            )
            response.raise_for_status()
            tags = response.json()
    except (httpx.HTTPError, ValueError) as exc:
        raise HTTPException(
            status_code=503,
            detail="Ollamaが応答しません。サービスとURLを確認してください。",
        ) from exc

    names = {
        item.get("name")
        for item in tags.get("models", [])
        if isinstance(item, dict)
    }
    return {
        "status": "ok",
        "chat_model": settings.ollama_chat_model,
        "chat_model_downloaded": settings.ollama_chat_model in names,
        "embedding_model": settings.ollama_embed_model,
        "embedding_model_downloaded": settings.ollama_embed_model in names,
    }


async def request_ollama(messages: list[dict[str, str]]) -> str:
    settings = get_settings()
    payload = {
        "model": settings.ollama_chat_model,
        "messages": messages,
        "stream": False,
        "think": False,
        "options": {"temperature": 0.35, "num_predict": 650},
    }
    try:
        async with httpx.AsyncClient(
            timeout=httpx.Timeout(120.0, connect=8.0)
        ) as client:
            response = await client.post(
                f"{settings.ollama_base_url.rstrip('/')}/api/chat",
                json=payload,
            )
            response.raise_for_status()
            data = response.json()
    except (httpx.HTTPError, ValueError) as exc:
        raise HTTPException(
            status_code=503,
            detail="Ollamaに接続できません。サービス起動とモデルの取得を確認してください。",
        ) from exc

    content = data.get("message", {}).get("content")
    if not isinstance(content, str) or not content.strip():
        raise HTTPException(
            status_code=502,
            detail="Ollamaから有効な回答が返されませんでした。",
        )
    return content


@app.post("/chat", response_model=ChatResponse)
async def chat(request: ChatRequest) -> ChatResponse:
    """Matches the existing frontend contract: POST /chat -> {"reply": "..."}."""
    if request.mode == "document":
        raise HTTPException(
            status_code=501,
            detail="資料RAGはまだ未実装です。次の開発工程で追加します。",
        )
    if request.messages[-1].role != "user":
        raise HTTPException(
            status_code=422,
            detail="最後のメッセージはuserである必要があります。",
        )

    history = [message.model_dump() for message in request.messages]
    reply = await request_ollama(
        [{"role": "system", "content": STUDY_SYSTEM_PROMPT}, *history]
    )
    return ChatResponse(reply=reply)
