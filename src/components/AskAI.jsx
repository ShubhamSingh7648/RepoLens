import { useCallback, useEffect, useRef, useState } from 'react';
import { askGemini } from '../api/gemini';
import { buildContext } from '../utils/contextBuilder';

/**
 * AI chat panel for repository Q&A.
 * @param {{owner: string, repo: string, tree: any, rawItems: any[], token: string, geminiKey: string}} props
 * @returns {JSX.Element}
 */
export default function AskAI({ owner, repo, tree, rawItems, token, geminiKey }) {
  const [messages, setMessages]         = useState([]);
  const [input, setInput]               = useState('');
  const [loading, setLoading]           = useState(false);
  const [error, setError]               = useState('');
  const [contextReady, setContextReady] = useState(false);
  const inputRef  = useRef(null);
  const bottomRef = useRef(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, loading]);

  useEffect(() => {
    if (!tree || contextReady) return;
    const init = async () => {
      try {
        await buildContext(owner, repo, tree, rawItems, 'readme architecture overview entry point', token || null);
      } catch {
        // Keep chat usable even if context prebuild fails.
      } finally {
        setContextReady(true);
        setMessages([{
          role: 'model',
          text: `I've read **${owner}/${repo}**. Ask me about architecture, files, data flows, or implementation details.`,
        }]);
      }
    };
    init();
  }, [contextReady, owner, rawItems, repo, token, tree]);

  const sendMessage = useCallback(async () => {
    const text = input.trim();
    if (!text || loading) return;

    const userMsg        = { role: 'user', text };
    const historyWithUser = [...messages, userMsg];

    setInput('');
    setError('');
    setLoading(true);
    setMessages(historyWithUser);

    try {
      const freshContext = await buildContext(owner, repo, tree, rawItems, text, token || null);
      const reply        = await askGemini(
        geminiKey,
        freshContext,
        historyWithUser.filter((m) => m.role === 'user' || m.role === 'model'),
        text
      );
      setMessages((prev) => [...prev, { role: 'model', text: reply }]);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong.');
    } finally {
      setLoading(false);
      inputRef.current?.focus();
    }
  }, [geminiKey, input, loading, messages, owner, rawItems, repo, token, tree]);

  const handleKeyDown = useCallback(
    (event) => {
      if (event.key === 'Enter' && !event.shiftKey) { event.preventDefault(); sendMessage(); }
    },
    [sendMessage]
  );

  /* ── No key state ── */
  if (!geminiKey) {
    return (
      <div style={{
        height: '300px', display: 'flex', flexDirection: 'column',
        alignItems: 'center', justifyContent: 'center', gap: '12px',
        textAlign: 'center', padding: '24px',
      }}>
        <div style={{
          width: '52px', height: '52px', borderRadius: '16px',
          background: 'linear-gradient(135deg,rgba(99,102,241,0.2),rgba(139,92,246,0.15))',
          border: '1px solid rgba(99,102,241,0.25)',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
        }}>
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#818cf8" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
            <path d="M12 2a7 7 0 0 1 7 7c0 3.87-3.13 7-7 7s-7-3.13-7-7a7 7 0 0 1 7-7z"/><path d="M12 16v2M8 21h8"/>
          </svg>
        </div>
        <div>
          <h3 style={{ fontSize: '13px', fontWeight: '700', color: '#e2e8f0', marginBottom: '6px' }}>AI Chat Not Configured</h3>
          <p style={{ fontSize: '11px', color: '#64748b', lineHeight: '1.5', maxWidth: '240px' }}>
            Add a Gemini API key in RepoLens settings to unlock AI-powered code Q&A.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div style={{
      display:       'flex',
      flexDirection: 'column',
      height:        '62vh',
      borderRadius:  '16px',
      border:        '1px solid rgba(255,255,255,0.07)',
      overflow:      'hidden',
      background:    'rgba(255,255,255,0.02)',
    }}>
      {/* Header */}
      <div style={{
        display:        'flex',
        alignItems:     'center',
        justifyContent: 'space-between',
        padding:        '10px 14px',
        borderBottom:   '1px solid rgba(255,255,255,0.06)',
        background:     'linear-gradient(135deg,rgba(99,102,241,0.12),rgba(139,92,246,0.08))',
        flexShrink:     0,
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <div style={{
            width: '28px', height: '28px', borderRadius: '8px',
            background: 'linear-gradient(135deg,#6366f1,#8b5cf6)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
          }}>
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M12 2a7 7 0 0 1 7 7c0 3.87-3.13 7-7 7s-7-3.13-7-7a7 7 0 0 1 7-7z"/><path d="M12 16v2M8 21h8"/>
            </svg>
          </div>
          <div>
            <p style={{ fontSize: '12px', fontWeight: '700', color: '#f1f5f9', lineHeight: '1.2' }}>Ask AI</p>
            <p style={{ fontSize: '10px', fontFamily: "'JetBrains Mono', monospace", color: '#64748b', lineHeight: '1.2' }}>
              Gemini 1.5 Flash
            </p>
          </div>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
          {contextReady ? (
            <span style={{
              fontSize: '10px', fontWeight: '500',
              padding: '2px 8px', borderRadius: '999px',
              background: 'rgba(16,185,129,0.12)', color: '#34d399',
              border: '1px solid rgba(16,185,129,0.2)',
            }}>
              ● Ready
            </span>
          ) : (
            <span style={{
              fontSize: '10px', fontWeight: '500',
              padding: '2px 8px', borderRadius: '999px',
              background: 'rgba(245,158,11,0.1)', color: '#fcd34d',
              border: '1px solid rgba(245,158,11,0.2)',
              animation: 'rl-pulse-ring 2s ease infinite',
            }}>
              ◌ Reading…
            </span>
          )}
        </div>
      </div>

      {/* Messages */}
      <div style={{ flex: 1, overflowY: 'auto', padding: '14px', display: 'flex', flexDirection: 'column', gap: '10px' }}>
        {messages.map((msg, index) => (
          <MessageBubble key={`${msg.role}-${index}`} msg={msg} />
        ))}

        {loading && (
          <div style={{ display: 'flex', justifyContent: 'flex-start' }}>
            <div style={{
              padding: '10px 14px', borderRadius: '14px', borderBottomLeftRadius: '4px',
              background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.07)',
              display: 'flex', alignItems: 'center', gap: '4px',
            }}>
              <span className="rl-dot" />
              <span className="rl-dot" />
              <span className="rl-dot" />
            </div>
          </div>
        )}

        {error && (
          <div style={{
            padding: '10px 12px', borderRadius: '10px',
            background: 'rgba(244,63,94,0.08)', border: '1px solid rgba(244,63,94,0.2)',
            fontSize: '12px', color: '#fca5a5',
          }}>
            {error}
          </div>
        )}

        <div ref={bottomRef} />
      </div>

      {/* Input */}
      <div style={{
        display: 'flex', alignItems: 'flex-end', gap: '8px',
        padding: '10px 12px',
        borderTop: '1px solid rgba(255,255,255,0.06)',
        background: 'rgba(0,0,0,0.15)',
        flexShrink: 0,
      }}>
        <textarea
          ref={inputRef}
          aria-label="Ask a question about this repository"
          disabled={!contextReady || loading}
          onChange={(event) => setInput(event.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="Ask about architecture, files, or code patterns… (Enter to send)"
          rows={2}
          value={input}
          style={{
            flex:         1,
            resize:       'none',
            borderRadius: '12px',
            border:       '1px solid rgba(255,255,255,0.08)',
            background:   'rgba(255,255,255,0.04)',
            color:        '#f1f5f9',
            fontSize:     '12px',
            padding:      '8px 12px',
            outline:      'none',
            fontFamily:   "'Inter', ui-sans-serif, system-ui, sans-serif",
            lineHeight:   '1.5',
            transition:   'border-color 0.15s, box-shadow 0.15s',
            opacity:      (!contextReady || loading) ? 0.5 : 1,
          }}
          onFocus={(e) => {
            e.target.style.borderColor = 'rgba(99,102,241,0.5)';
            e.target.style.boxShadow   = '0 0 0 3px rgba(99,102,241,0.1)';
          }}
          onBlur={(e) => {
            e.target.style.borderColor = 'rgba(255,255,255,0.08)';
            e.target.style.boxShadow   = 'none';
          }}
        />
        <button
          aria-label="Send message"
          disabled={!contextReady || loading || !input.trim()}
          onClick={sendMessage}
          type="button"
          style={{
            flexShrink:    0,
            padding:       '9px 14px',
            borderRadius:  '12px',
            border:        'none',
            cursor:        (!contextReady || loading || !input.trim()) ? 'not-allowed' : 'pointer',
            background:    (!contextReady || loading || !input.trim())
              ? 'rgba(99,102,241,0.2)'
              : 'linear-gradient(135deg,#6366f1,#8b5cf6)',
            color:         'white',
            fontSize:      '12px',
            fontWeight:    '600',
            display:       'flex',
            alignItems:    'center',
            gap:           '5px',
            opacity:       (!contextReady || loading || !input.trim()) ? 0.5 : 1,
            transition:    'all 0.15s',
          }}
        >
          {loading ? (
            <span className="rl-spinner" style={{ width: '14px', height: '14px' }} />
          ) : (
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <line x1="22" y1="2" x2="11" y2="13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/>
            </svg>
          )}
          Send
        </button>
      </div>
    </div>
  );
}

/**
 * Renders one chat message with markdown support.
 * @param {{msg: {role: string, text: string}}} props
 */
function MessageBubble({ msg }) {
  const isUser = msg.role === 'user';

  function renderText(text) {
    const lines  = text.split('\n');
    const output = [];
    let inCode   = false;
    let codeLines = [];

    lines.forEach((line, index) => {
      if (line.startsWith('```')) {
        if (!inCode) {
          inCode = true; codeLines = [];
        } else {
          output.push(
            <pre
              key={`code-${index}`}
              style={{
                margin: '6px 0', overflowX: 'auto', whiteSpace: 'pre-wrap',
                borderRadius: '8px', padding: '10px 12px',
                background: 'rgba(0,0,0,0.35)', border: '1px solid rgba(255,255,255,0.07)',
                fontFamily: "'JetBrains Mono', monospace", fontSize: '11px', color: '#86efac',
              }}
            >
              <code>{codeLines.join('\n')}</code>
            </pre>
          );
          inCode = false; codeLines = [];
        }
        return;
      }
      if (inCode) { codeLines.push(line); return; }

      const parts = line.split(/(`[^`]+`|\*\*[^*]+\*\*)/g);
      const formatted = parts.map((part, partIndex) => {
        if (part.startsWith('`') && part.endsWith('`'))
          return (
            <code key={partIndex} style={{
              borderRadius: '4px', padding: '1px 5px',
              background: 'rgba(0,0,0,0.25)', fontFamily: "'JetBrains Mono', monospace", fontSize: '11px',
              color: isUser ? '#c4b5fd' : '#93c5fd',
            }}>
              {part.slice(1, -1)}
            </code>
          );
        if (part.startsWith('**') && part.endsWith('**'))
          return <strong key={partIndex} style={{ color: isUser ? '#e9d5ff' : '#e2e8f0' }}>{part.slice(2, -2)}</strong>;
        return part;
      });

      output.push(<span key={`line-${index}`}>{formatted}</span>);
      if (index < lines.length - 1) output.push(<br key={`br-${index}`} />);
    });

    return output;
  }

  return (
    <div style={{ display: 'flex', justifyContent: isUser ? 'flex-end' : 'flex-start' }}>
      <div
        style={{
          maxWidth:     '86%',
          padding:      '9px 13px',
          borderRadius: '14px',
          fontSize:     '12px',
          lineHeight:   '1.6',
          ...(isUser
            ? {
                background:          'linear-gradient(135deg,#6366f1,#8b5cf6)',
                color:               '#f1f5f9',
                borderBottomRightRadius: '4px',
              }
            : {
                background:          'rgba(255,255,255,0.04)',
                border:              '1px solid rgba(255,255,255,0.07)',
                color:               '#cbd5e1',
                borderBottomLeftRadius: '4px',
              }
          ),
        }}
      >
        {renderText(msg.text)}
      </div>
    </div>
  );
}
