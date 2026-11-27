import { useState, useRef, useEffect } from 'react';
import api from '../api/axios';
import { useAuth } from '../context/AuthContext';
import './ChatWidget.css';

const MAX_HISTORY = 20; // must match the backend limit
const SUGGESTIONS = [
  'Which upcoming event fits my skills?',
  'How do I find teammates for a hackathon?',
  'What skills should I learn for the AI Hackathon?',
  'How does skill matching on Explore work?'
];

const ChatWidget = () => {
  const { user } = useAuth();
  if (!user || user.role !== 'student') return null;
  // Keyed on the user so all chat state is discarded when a different user logs in.
  return <ChatPanel key={user.id || user._id || user.email} user={user} />;
};

const ChatPanel = ({ user }) => {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');
  const endRef = useRef(null);
  // Bumped on reset/unmount so a reply that arrives late is ignored.
  const conversationRef = useRef(0);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, sending, open]);

  useEffect(() => () => { conversationRef.current += 1; }, []);

  const resetChat = () => {
    conversationRef.current += 1;
    setMessages([]);
    setError('');
    setSending(false);
  };

  const send = async (text) => {
    const content = text.trim();
    if (!content || sending) return;
    const conversation = conversationRef.current;
    const next = [...messages, { role: 'user', content }];
    setMessages(next);
    setInput('');
    setError('');
    setSending(true);
    try {
      // Keep the most recent turns, starting on a user message as the API requires.
      let history = next.slice(-MAX_HISTORY);
      if (history[0].role !== 'user') history = history.slice(1);
      const { data } = await api.post('/chat', { messages: history });
      if (conversation !== conversationRef.current) return;
      setMessages([...next, { role: 'assistant', content: data.reply }]);
    } catch (err) {
      if (conversation !== conversationRef.current) return;
      setError(err.response?.data?.message || 'Something went wrong. Please try again.');
      setMessages(messages); // roll back so the conversation stays valid
      setInput(content);
    } finally {
      if (conversation === conversationRef.current) setSending(false);
    }
  };

  const onSubmit = (e) => {
    e.preventDefault();
    send(input);
  };

  const onKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      send(input);
    }
  };

  return (
    <>
      {open && (
        <div className="chat-panel" role="dialog" aria-label="CampusBuddy Assistant">
          <div className="chat-header">
            <div>
              <div className="chat-title">🤖 Jackie</div>
              <div className="chat-subtitle">Ask about events, teams, skills or the app</div>
            </div>
            <div className="chat-header-actions">
              {messages.length > 0 && (
                <button className="chat-icon-btn" onClick={resetChat} title="New chat">↺</button>
              )}
              <button className="chat-icon-btn" onClick={() => setOpen(false)} aria-label="Close chat">×</button>
            </div>
          </div>

          <div className="chat-body">
            {messages.length === 0 && (
              <div className="chat-welcome">
                <p>Hi {user.name.split(' ')[0]}! 👋 How can I help?</p>
                <div className="chat-suggestions">
                  {SUGGESTIONS.map((s) => (
                    <button key={s} onClick={() => send(s)}>{s}</button>
                  ))}
                </div>
              </div>
            )}
            {messages.map((m, i) => (
              <div key={i} className={`chat-msg ${m.role}`}>{m.content}</div>
            ))}
            {sending && (
              <div className="chat-msg assistant typing" aria-label="Assistant is typing">
                <span /><span /><span />
              </div>
            )}
            {error && <div className="chat-error">{error}</div>}
            <div ref={endRef} />
          </div>

          <form className="chat-input" onSubmit={onSubmit}>
            <textarea
              rows={1}
              value={input}
              maxLength={2000}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={onKeyDown}
              placeholder="Type your question…"
              aria-label="Message"
            />
            <button type="submit" className="btn btn-primary btn-sm" disabled={sending || !input.trim()}>Send</button>
          </form>
        </div>
      )}

      <button
        className={`chat-fab ${open ? 'open' : ''}`}
        onClick={() => setOpen(!open)}
        aria-label={open ? 'Close assistant' : 'Open assistant'}
        id="chat-fab"
      >
        {open ? '×' : '💬'}
      </button>
    </>
  );
};

export default ChatWidget;
