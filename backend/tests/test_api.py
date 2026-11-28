"""Tests requiring no GPU or running Ollama server."""
from fastapi.testclient import TestClient

from app import main as backend


client = TestClient(backend.app)


def test_health() -> None:
    assert client.get("/health").json() == {"status": "ok"}


def test_document_mode_explicitly_not_available() -> None:
    response = client.post(
        "/chat",
        json={
            "mode": "document",
            "messages": [{"role": "user", "content": "資料について質問"}],
        },
    )
    assert response.status_code == 501


def test_last_message_must_be_user() -> None:
    response = client.post(
        "/chat",
        json={"messages": [{"role": "assistant", "content": "回答"}]},
    )
    assert response.status_code == 422


def test_study_chat_contract(monkeypatch) -> None:
    async def fake_ollama(messages: list[dict[str, str]]) -> str:
        assert messages[0]["role"] == "system"
        assert messages[-1] == {"role": "user", "content": "勉強計画を作って"}
        return "まず目標と期限を確認しましょう。"

    monkeypatch.setattr(backend, "request_ollama", fake_ollama)
    response = client.post(
        "/chat",
        json={"messages": [{"role": "user", "content": "勉強計画を作って"}]},
    )
    assert response.status_code == 200
    assert response.json() == {"reply": "まず目標と期限を確認しましょう。"}
