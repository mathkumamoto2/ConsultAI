import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent, type ReactNode, type SVGProps } from 'react';
import { askAssistant, login, type ApiMessage } from './api';

type View = 'login' | 'chat';
type Role = 'user' | 'assistant';
type Message = { id: string; role: Role; content: string; demo?: boolean; failed?: boolean };
type Conversation = { id: string; title: string; messages: Message[] };
type IconName = 'arrow' | 'spark' | 'eye' | 'eyeOff' | 'plus' | 'send' | 'menu' | 'close' | 'logout' | 'chevron' | 'message' | 'lock' | 'trash';

const DEMO_MODE = import.meta.env.VITE_DEMO_MODE !== 'false';
const prompts = [
  { symbol: '✦', title: '考えを整理したい', hint: 'まとまらないアイデアを言語化する' },
  { symbol: '◎', title: '勉強について相談', hint: '学習計画や苦手分野を相談する' },
  { symbol: '↗', title: '次の一歩を考える', hint: '目標までの道筋を整理する' },
  { symbol: '◈', title: '選択肢を比較したい', hint: 'メリット・デメリットを整理する' },
];

function Icon({ name, ...props }: SVGProps<SVGSVGElement> & { name: IconName }) {
  const shared = { width: 20, height: 20, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 1.8, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const };
  const paths: Record<IconName, ReactNode> = {
    arrow: <><path d="M5 12h14M13 6l6 6-6 6" /></>,
    spark: <><path d="m12 2 1.8 6.2L20 10l-6.2 1.8L12 18l-1.8-6.2L4 10l6.2-1.8L12 2Z" /><path d="m19 16 .8 2.2L22 19l-2.2.8L19 22l-.8-2.2L16 19l2.2-.8L19 16Z" /></>,
    eye: <><path d="M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6-10-6-10-6Z" /><circle cx="12" cy="12" r="3" /></>,
    eyeOff: <><path d="M3 3l18 18M10.6 6.1A10.4 10.4 0 0 1 12 6c6.5 0 10 6 10 6a15.3 15.3 0 0 1-3.2 3.7M6.2 6.2C3.5 8.1 2 12 2 12s3.5 6 10 6c1.2 0 2.4-.2 3.4-.6" /><path d="M10 10a3 3 0 0 0 4 4" /></>,
    plus: <path d="M12 5v14M5 12h14" />,
    send: <><path d="m21 3-7.5 18-3-7.5L3 10.5 21 3Z" /><path d="m10.5 13.5 5-5" /></>,
    menu: <path d="M4 7h16M4 12h16M4 17h16" />,
    close: <path d="M5 5l14 14M19 5 5 19" />,
    logout: <><path d="M10 17l5-5-5-5M15 12H3" /><path d="M12 3h6a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-6" /></>,
    chevron: <path d="m9 6 6 6-6 6" />,
    message: <path d="M20 11.5a7.5 7.5 0 0 1-7.5 7.5H5l1.4-3.3A7.5 7.5 0 1 1 20 11.5Z" />,
    lock: <><rect x="5" y="10" width="14" height="11" rx="2" /><path d="M8 10V7a4 4 0 0 1 8 0v3" /></>,
    trash: <><path d="M4 7h16M9 7V4h6v3M7 7l1 13h8l1-13" /><path d="M10 11v6M14 11v6" /></>,
  };
  return <svg {...shared} aria-hidden="true" {...props}>{paths[name]}</svg>;
}

function Brand({ compact = false }: { compact?: boolean }) {
  return <div className={`brand ${compact ? 'brand--compact' : ''}`}>
    <span className="brand-mark"><Icon name="spark" width={22} height={22} strokeWidth={1.9} /></span>
    <span className="brand-name">Consult<span>AI</span></span>
  </div>;
}

function Login({ onPreview, onLogin }: { onPreview: () => void; onLogin: () => void }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [pending, setPending] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    setError('');
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError('有効なメールアドレスを入力してください。');
      return;
    }
    if (!password) {
      setError('パスワードを入力してください。');
      return;
    }
    setPending(true);
    try {
      await login(email.trim(), password);
      onLogin();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'ログインAPIに接続できませんでした。');
    } finally {
      setPending(false);
    }
  }

  return <main className="auth-shell">
    <div className="auth-noise" aria-hidden="true" />
    <nav className="auth-topbar"><Brand /><div className="auth-topbar-right"><span className="status-dot" /> UIプロトタイプ <span className="version">v0.1</span></div></nav>
    <div className="auth-content">
      <section className="auth-story" aria-labelledby="hero-title">
        <div className="eyebrow"><span className="eyebrow-dot">✦</span> YOUR THINKING PARTNER</div>
        <h1 id="hero-title">その悩みに、<br /><span>新しい視点を。</span></h1>
        <p className="auth-description">考えがまとまらないときも、何から始めればいいかわからないときも。ConsultAIと一緒に、次の一歩を見つけよう。</p>
        <div className="story-card"><div className="story-avatar"><Icon name="spark" width={18} /></div><div><span className="story-kicker">相談のきっかけ</span><p>「やりたいことはあるのに、<br />どこから始めればいいんだろう？」</p></div></div>
        <div className="story-caption"><span className="story-caption-line" /> あなたのペースで、あなたらしく。</div>
      </section>
      <section className="login-panel" aria-label="ログインフォーム">
        <div className="login-panel-inner">
          <span className="panel-kicker">WELCOME BACK</span>
          <h2>おかえりなさい <span className="wave">✳</span></h2>
          <p className="panel-subtitle">続きから、あなたの未来を考えよう。</p>
          <form onSubmit={handleSubmit} noValidate>
            <label className="field-label" htmlFor="login-email">メールアドレス</label>
            <div className="field-wrap"><input id="login-email" autoComplete="email" type="email" placeholder="name@example.com" value={email} onChange={event => setEmail(event.target.value)} required /></div>
            <div className="field-label-row"><label className="field-label" htmlFor="login-password">パスワード</label><span className="muted-feature">再設定は準備中</span></div>
            <div className="field-wrap"><input id="login-password" type={showPassword ? 'text' : 'password'} autoComplete="current-password" placeholder="パスワードを入力" value={password} onChange={event => setPassword(event.target.value)} required /><button className="eye-btn" type="button" onClick={() => setShowPassword(s => !s)} aria-label={showPassword ? 'パスワードを隠す' : 'パスワードを表示する'}><Icon name={showPassword ? 'eyeOff' : 'eye'} width={19} height={19} /></button></div>
            <div className="form-info"><Icon name="lock" width={14} height={14} /> 現在のログインAPIは開発用です</div>
            {error && <div className="form-error" role="alert">{error}</div>}
            <button className="primary-btn" type="submit" disabled={pending}><span>{pending ? '確認しています…' : 'ログインする'}</span><Icon name="arrow" /></button>
          </form>
          <div className="login-divider"><span>または</span></div>
          <button type="button" className="preview-btn" onClick={onPreview}><Icon name="spark" width={18} /> ログインせずに画面を見る <Icon name="arrow" width={17} /></button>
          <p className="no-account">アカウント作成・Google/GitHubログインは今後実装予定です。</p>
        </div>
        <div className="login-bottom"><span className="tiny-dot" /> Designed for clarity, built for possibility.</div>
      </section>
    </div>
    <footer className="auth-footer"><span>© 2026 ConsultAI</span><span>ひとりで抱え込まない、相談の新しいかたち。</span></footer>
  </main>;
}

function Chat({ onLogout }: { onLogout: () => void }) {
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [input, setInput] = useState('');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [pending, setPending] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);
  const composerRef = useRef<HTMLTextAreaElement>(null);
  const conversation = conversations.find(item => item.id === activeId) ?? null;
  const messages = conversation?.messages ?? [];
  useEffect(() => { bottomRef.current?.scrollIntoView({ behavior: 'smooth' }); }, [messages.length, pending]);

  function newChat() {
    setActiveId(null);
    setInput('');
    setSidebarOpen(false);
    composerRef.current?.focus();
  }

  function updateConversation(id: string, addMessage: Message) {
    setConversations(prev => prev.map(item => item.id === id ? { ...item, messages: [...item.messages, addMessage] } : item));
  }

  async function submitMessage(content: string) {
    const trimmed = content.trim();
    if (!trimmed || pending) return;
    const userMessage: Message = { id: crypto.randomUUID(), role: 'user', content: trimmed };
    const conversationId = activeId ?? crypto.randomUUID();
    const nextMessages = [...messages, userMessage];
    if (!activeId) {
      setConversations(prev => [{ id: conversationId, title: trimmed.slice(0, 32), messages: nextMessages }, ...prev]);
      setActiveId(conversationId);
    } else {
      updateConversation(conversationId, userMessage);
    }
    setInput('');
    setPending(true);

    try {
      if (DEMO_MODE) {
        // UI検証用の表示例。LLMが生成した回答ではないことを明示します。
        updateConversation(conversationId, {
          id: crypto.randomUUID(), role: 'assistant', demo: true,
          content: 'これは画面確認のためのサンプル応答です。実際のAIモデルにはまだ接続されていません。\n\nFastAPIに POST /chat を実装し、VITE_DEMO_MODE=false にすると、ここに実際の回答を表示できます。',
        });
      } else {
        const apiMessages: ApiMessage[] = nextMessages.map(({ role, content }) => ({ role, content }));
        const reply = await askAssistant(apiMessages);
        updateConversation(conversationId, { id: crypto.randomUUID(), role: 'assistant', content: reply });
      }
    } catch (cause) {
      updateConversation(conversationId, { id: crypto.randomUUID(), role: 'assistant', failed: true, content: cause instanceof Error ? `チャットAPIに接続できませんでした：${cause.message}` : 'チャットAPIで予期しないエラーが発生しました。' });
    } finally {
      setPending(false);
      composerRef.current?.focus();
    }
  }

  function handleSend(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void submitMessage(input);
  }

  function handleKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) {
      event.preventDefault();
      void submitMessage(input);
    }
  }

  function removeConversation(id: string) {
    setConversations(prev => prev.filter(item => item.id !== id));
    if (activeId === id) setActiveId(null);
  }

  return <div className="chat-shell">
    {sidebarOpen && <button className="sidebar-backdrop" aria-label="メニューを閉じる" onClick={() => setSidebarOpen(false)} />}
    <aside className={`sidebar ${sidebarOpen ? 'sidebar--open' : ''}`}>
      <div className="sidebar-brand"><Brand compact /><button type="button" className="sidebar-close icon-btn" onClick={() => setSidebarOpen(false)} aria-label="サイドバーを閉じる"><Icon name="close" /></button></div>
      <button className="new-chat" type="button" onClick={newChat}><Icon name="plus" width={18} /> 新しい相談を始める <Icon name="arrow" width={17} /></button>
      <div className="sidebar-section"><span className="sidebar-label">会話履歴</span><span className="history-counter">{conversations.length}</span></div>
      <div className="conversation-list">
        {conversations.length === 0 && <p className="history-empty">まだ会話はありません。<br />最初の相談を始めましょう。</p>}
        {conversations.map(item => <div className={`conversation-row ${activeId === item.id ? 'conversation-row--active' : ''}`} key={item.id}>
          <button type="button" className="conversation-select" onClick={() => { setActiveId(item.id); setSidebarOpen(false); }} title={item.title}><Icon name="message" width={16} /><span>{item.title}</span></button>
          <button type="button" className="conversation-delete icon-btn" aria-label={`${item.title}を削除`} onClick={() => removeConversation(item.id)}><Icon name="trash" width={15} /></button>
        </div>)}
      </div>
      <div className="sidebar-foot"><div className="privacy-note"><Icon name="lock" width={17} /><span>会話はこのタブ内のみで保持され、再読み込みで消えます。</span></div><button type="button" className="exit-btn" onClick={onLogout}><Icon name="logout" width={18} /> ログイン画面に戻る</button></div>
    </aside>
    <section className="main-chat" aria-label="ConsultAIチャット">
      <header className="chat-topbar"><div className="chat-top-left"><button type="button" className="mobile-menu icon-btn" onClick={() => setSidebarOpen(true)} aria-label="サイドバーを開く"><Icon name="menu" /></button><div><strong>ConsultAI</strong><span>あなたの思考パートナー</span></div></div><div className="mode-pill"><span className="mode-dot" /> {DEMO_MODE ? 'UIデモモード' : 'API接続モード'}</div></header>
      <div className={`chat-scroller ${messages.length === 0 ? 'chat-scroller--empty' : ''}`}>
        {messages.length === 0 ? <div className="welcome-content"><span className="welcome-mark"><Icon name="spark" width={31} height={31} /></span><span className="welcome-eyebrow">A SPACE TO THINK</span><h1>今日は、何から<br /><span>話してみますか？</span></h1><p>まだ言葉になっていなくても大丈夫。<br />小さな疑問から、大きな目標まで。</p><div className="prompt-grid">{prompts.map(item => <button type="button" key={item.title} className="prompt-card" onClick={() => { setInput(`${item.title}。${item.hint}のを手伝ってください。`); composerRef.current?.focus(); }}><span className="prompt-symbol">{item.symbol}</span><strong>{item.title}</strong><small>{item.hint}</small><Icon name="chevron" width={15} height={15} /></button>)}</div></div> : <div className="message-list" aria-live="polite">{messages.map(message => <div key={message.id} className={`message message--${message.role}`}><div className="message-avatar">{message.role === 'assistant' ? <Icon name="spark" width={18} /> : 'YOU'}</div><div className="message-content"><div className="message-meta">{message.role === 'assistant' ? 'ConsultAI' : 'あなた'} {message.demo && <span className="demo-label">サンプル応答</span>} {message.failed && <span className="error-label">接続エラー</span>}</div><div className="message-body">{message.content}</div></div></div>)}{pending && <p className="pending-label" role="status">応答を準備しています…</p>}<div ref={bottomRef} /></div>}
      </div>
      <div className="composer-area"><form className="composer" onSubmit={handleSend}><label htmlFor="chat-input" className="sr-only">相談内容を入力</label><textarea id="chat-input" ref={composerRef} value={input} onChange={e => setInput(e.target.value)} onKeyDown={handleKeyDown} placeholder="相談したいことを入力してください…" rows={2} maxLength={6000} /><div className="composer-bottom"><span><kbd>Enter</kbd> 送信 · <kbd>Shift</kbd> + <kbd>Enter</kbd> 改行</span><button type="submit" className="send-btn" disabled={!input.trim() || pending} aria-label="メッセージを送信"><Icon name="send" width={19} height={19} /></button></div></form><p className="composer-disclaimer">{DEMO_MODE ? 'UI確認用のデモです。入力した内容はAIに送信されません。' : 'AIの回答には誤りが含まれる場合があります。重要な内容は確認してください。'}</p></div>
    </section>
  </div>;
}

export default function App() {
  const [view, setView] = useState<View>('login');
  return view === 'login' ? <Login onPreview={() => setView('chat')} onLogin={() => setView('chat')} /> : <Chat onLogout={() => setView('login')} />;
}
