'use client';
import { useEffect, useRef, useState } from 'react';
import { ArrowUp } from 'lucide-react';
import { useApp } from '@/context/AppContext';
import { providers } from '@/lib/aiProviders';
import { api } from '@/lib/api';

export default function Assistant({ ideas }) {
  const { user, serverAi } = useApp();
  const [messages, setMessages] = useState([]);
  const [draft, setDraft] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const log = useRef(null);

  useEffect(() => { log.current?.scrollTo({ top: log.current.scrollHeight }); }, [messages, busy]);

  const send = async (text) => {
    const content = text.trim();
    if (!content || busy) return;
    const next = [...messages, { role: 'user', content }];
    setMessages(next);
    setDraft('');
    setError('');
    setBusy(true);
    try {
      const { reply } = await api('/api/assistant', { body: { messages: next } });
      setMessages([...next, { role: 'assistant', content: reply }]);
    } catch (err) {
      setMessages(messages);
      setDraft(content);
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <aside className="card ask" aria-label="Assistant">
      <div className="ask-log" ref={log} role="log">
        {!messages.length && (
          <div className="ask-empty">
            <h2>How can I help you, <span>{user.name.split(' ')[0]}?</span></h2>
            <p className="muted">{user.accountType === 'trainer' ? 'Ask about your tests or how to teach a topic.' : 'Ask about your gaps, your courses or a statistics topic.'}</p>
            {serverAi && <div className="ask-ideas">{ideas.map((q) => <button key={q} type="button" disabled={busy} onClick={() => send(q)}>{q}</button>)}</div>}
          </div>
        )}
        {messages.map((m, i) => <p key={i} className={`ask-${m.role}`}>{m.content}</p>)}
        {busy && <p className="ask-assistant muted">Writing an answer…</p>}
      </div>
      {error && <p className="notice" role="alert">{error}</p>}
      {serverAi ? (
        <form onSubmit={(e) => { e.preventDefault(); send(draft); }}>
          <label className="sr-only" htmlFor="ask-input">Your question</label>
          <textarea
            id="ask-input" rows={2} maxLength={1500} value={draft} placeholder="Type your question"
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); send(draft); } }}
          />
          <button type="submit" className="ask-send" disabled={busy || !draft.trim()} aria-label="Send"><ArrowUp size={18} /></button>
        </form>
      ) : <p className="hint">The assistant starts working once the site has an AI key.</p>}
      {serverAi && <p className="hint">AI can be wrong. Your question{user.accountType === 'trainer' ? ' and test names go' : ', role and scores go'} to {providers[serverAi].sentTo}, without your name.</p>}
    </aside>
  );
}
