# ConsultAI — Frontend MVP

ConsultAI のフロントエンド UI を React / TypeScript / Vite で刷新したプロトタイプです。
従来の `frontend/login.html` / `style.css` / `scripts.js` はフレームワークを使用していませんでした。
このディレクトリは **独立して動作する新しいフロントエンド**です。

## 起動 (PowerShell / macOS / Linux)

必要条件: Node.js 20.19+ または 22.12+ (`node -v` で確認)

```sh
cd consultai-frontend
npm install
npm run dev
```

ブラウザで **http://localhost:5173** を開きます。ログイン画面から「ログインせずに画面を見る」を選べば、バックエンドなしでチャット UI を確認できます。

## 既存 FastAPI ログイン API に接続

既存リポジトリ `backend/main.py` の FastAPI サーバーを `localhost:8000` で起動します（`email-validator` も必要）。

```sh
python -m pip install fastapi 'uvicorn[standard]' email-validator
python -m uvicorn main:app --app-dir backend --reload --port 8000
```

`POST /login` に `{ "email": "...", "password": "..." }` を送信します。Vite が `/api/*` を `http://127.0.0.1:8000/*` にプロキシします。

**重要:** 現行バックエンドは固定値で照合する開発用のログイン API で、セッション・Cookie・トークンの発行がありません。画面の遷移は認証やアクセス制御を意味しません。実サービス公開前に適切なユーザー管理とセッション認証、CSRF対策、レート制限などが必要です。実在パスワードを使って試さないでください。

## チャット API をつなぐ

現在、UI はデモモードです。入力すると、LLM が生成した回答ではなく、明示的なサンプル応答が表示されます。
実際に AI を接続するには、`cp .env.example .env`（PowerShell: `Copy-Item .env.example .env`）して、`.env` の `VITE_DEMO_MODE=false` に変更してください。

FastAPI 側に `POST /chat` を実装する必要があります。フロントエンドが想定する契約は以下です。

リクエスト:

```json
{"messages":[{"role":"user","content":"こんにちは"}]}
```

レスポンス:

```json
{"reply":"こんにちは。どのような相談でしょうか？"}
```

実装されるまでは接続エラーを明示します。

## 実装済み

- レスポンシブなログイン画面、入力バリデーション、パスワード表示切替
- 既存 FastAPI `/login` へのリクエスト（開発用）
- ゲストプレビュー、モバイル向けサイドバー
- 複数のチャット作成・切替・削除、提案プロンプト、送信 UI
- 明示的なデモ応答、将来の `/chat` API 連携
- 会話は画面メモリ上のみ（再読み込みで消去）

## 未実装

- 実認証、アカウント登録、パスワード再設定、OAuth
- DB による会話履歴の永続化、LLM バックエンド
- iOS ネイティブビルド (Capacitor の導入は別工程)

## 既存 GitHub リポジトリへの導入

`mathkumamoto/consultAI` の **`frontend/` を置き換える前にバックアップやブランチを作成してください**。既存の `backend/` はそのまま利用できます。新しいフロントエンドのディレクトリを `frontend/` に配置すれば動きます。

## セキュリティ上の境界

- ブラウザに API 秘密鍵を置かないこと。LLM API キーは FastAPI などサーバー側に保持すること。
- `VITE_*` の環境変数はブラウザに公開されるため、秘密鍵を格納しないこと。
- 会話は画面メモリ上のみで保持し、`localStorage` には保存しません。
- 現状の `/login` は本番に利用しないでください。
