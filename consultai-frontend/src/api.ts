export type ApiMessage = { role: 'user' | 'assistant'; content: string };

const API_BASE = (import.meta.env.VITE_API_BASE ?? '/api').replace(/\/$/, '');

async function readError(response: Response): Promise<string> {
  try {
    const json: unknown = await response.json();
    if (typeof json === 'object' && json !== null && 'detail' in json) {
      const detail = (json as { detail: unknown }).detail;
      if (typeof detail === 'string') return detail;
    }
  } catch {
    // Invalid JSON in an error response: use a generic message instead.
  }
  return `サーバーエラー（HTTP ${response.status}）`;
}

export async function login(email: string, password: string): Promise<void> {
  const response = await fetch(`${API_BASE}/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password }),
  });
  if (!response.ok) throw new Error(await readError(response));
  // 現行 FastAPI は message のみを返し、認証セッションは発行しません。
  // ここでトークンを保存したり認証状態を保証したりしないこと。
}

export async function askAssistant(messages: ApiMessage[]): Promise<string> {
  const response = await fetch(`${API_BASE}/chat`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ messages }),
  });
  if (!response.ok) throw new Error(await readError(response));

  const payload: unknown = await response.json();
  if (
    typeof payload !== 'object' ||
    payload === null ||
    !('reply' in payload) ||
    typeof (payload as { reply: unknown }).reply !== 'string'
  ) {
    throw new Error('チャットAPIのレスポンスに reply がありません。');
  }
  return (payload as { reply: string }).reply;
}
