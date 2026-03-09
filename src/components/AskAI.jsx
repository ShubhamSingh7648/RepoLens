import { useCallback, useEffect, useRef, useState } from 'react';
import { askGemini } from '../api/gemini';
import { buildContext } from '../utils/contextBuilder';

/**
 * AI chat panel for repository Q&A.
 * @param {{owner: string, repo: string, tree: any, rawItems: any[], token: string, geminiKey: string}} props
 * @returns {JSX.Element}
 */
export default function AskAI({ owner, repo, tree, rawItems, token, geminiKey }) {
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [contextReady, setContextReady] = useState(false);
  const inputRef = useRef(null);
  const bottomRef = useRef(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, loading]);

  useEffect(() => {
    if (!tree || contextReady) {
      return;
    }

    const init = async () => {
      try {
        await buildContext(
          owner,
          repo,
          tree,
          rawItems,
          'readme architecture overview entry point',
          token || null
        );
      } catch {
        // Keep chat usable even if context prebuild fails.
      } finally {
        setContextReady(true);
        setMessages([
          {
            role: 'model',
            text: `I have read **${owner}/${repo}**. Ask me about architecture, files, flows, or implementation details.`,
          },
        ]);
      }
    };

    init();
  }, [contextReady, owner, rawItems, repo, token, tree]);

  const sendMessage = useCallback(async () => {
    const text = input.trim();
    if (!text || loading) {
      return;
    }

    const userMsg = { role: 'user', text };
    const historyWithUser = [...messages, userMsg];

    setInput('');
    setError('');
    setLoading(true);
    setMessages(historyWithUser);

    try {
      const freshContext = await buildContext(owner, repo, tree, rawItems, text, token || null);
      const reply = await askGemini(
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
      if (event.key === 'Enter' && !event.shiftKey) {
        event.preventDefault();
        sendMessage();
      }
    },
    [sendMessage]
  );

  if (!geminiKey) {
    return (
      <div className="flex h-64 flex-col items-center justify-center gap-3 px-6 text-center">
        <h3 className="text-sm font-semibold text-slate-900">AI Chat is not set up</h3>
        <p className="max-w-xs text-xs text-slate-500">
          Add a Gemini API key in RepoLens settings, then return to this tab.
        </p>
      </div>
    );
  }

  return (
    <div className="flex h-[65vh] flex-col overflow-hidden rounded-lg border border-slate-200 bg-white">
      <div className="flex items-center justify-between border-b border-slate-100 bg-slate-50 px-4 py-2.5">
        <div className="flex items-center gap-2">
          <span className="text-xs font-semibold text-slate-800">Ask AI about this repo</span>
          {contextReady ? (
            <span className="text-[10px] text-emerald-600">Ready</span>
          ) : (
            <span className="animate-pulse text-[10px] text-amber-600">Reading repo...</span>
          )}
        </div>
        <span className="font-mono text-[10px] text-slate-400">Gemini 1.5 Flash</span>
      </div>

      <div className="flex-1 space-y-3 overflow-y-auto px-4 py-3">
        {messages.map((msg, index) => (
          <MessageBubble key={`${msg.role}-${index}`} msg={msg} />
        ))}

        {loading ? <p className="text-xs text-slate-400">Thinking...</p> : null}

        {error ? (
          <div className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">{error}</div>
        ) : null}

        <div ref={bottomRef} />
      </div>

      <div className="flex items-end gap-2 border-t border-slate-100 px-3 py-2.5">
        <textarea
          ref={inputRef}
          aria-label="Ask a question about this repository"
          className="flex-1 resize-none rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-800 outline-none transition-colors placeholder:text-slate-400 focus:border-slate-400 focus:bg-white disabled:opacity-50"
          disabled={!contextReady || loading}
          onChange={(event) => setInput(event.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="Ask about this codebase... (Enter to send, Shift+Enter for newline)"
          rows={2}
          value={input}
        />
        <button
          aria-label="Send message"
          className="rounded-lg bg-slate-900 px-3 py-2 text-xs font-semibold text-white transition-all hover:bg-slate-700 disabled:cursor-not-allowed disabled:opacity-40"
          disabled={!contextReady || loading || !input.trim()}
          onClick={sendMessage}
          type="button"
        >
          Send
        </button>
      </div>
    </div>
  );
}

/**
 * Renders one chat message with minimal markdown support.
 * @param {{msg: {role: string, text: string}}} props
 * @returns {JSX.Element}
 */
function MessageBubble({ msg }) {
  const isUser = msg.role === 'user';

  function renderText(text) {
    const lines = text.split('\n');
    const output = [];
    let inCode = false;
    let codeLines = [];

    lines.forEach((line, index) => {
      if (line.startsWith('```')) {
        if (!inCode) {
          inCode = true;
          codeLines = [];
        } else {
          output.push(
            <pre
              key={`code-${index}`}
              className="my-1 overflow-x-auto whitespace-pre-wrap rounded-md bg-slate-900 px-3 py-2 font-mono text-[11px] text-emerald-300"
            >
              <code>{codeLines.join('\n')}</code>
            </pre>
          );
          inCode = false;
          codeLines = [];
        }
        return;
      }

      if (inCode) {
        codeLines.push(line);
        return;
      }

      const parts = line.split(/(`[^`]+`|\*\*[^*]+\*\*)/g);
      const formatted = parts.map((part, partIndex) => {
        if (part.startsWith('`') && part.endsWith('`')) {
          return (
            <code key={partIndex} className="rounded bg-slate-100 px-1 font-mono text-[11px] text-slate-800">
              {part.slice(1, -1)}
            </code>
          );
        }
        if (part.startsWith('**') && part.endsWith('**')) {
          return <strong key={partIndex}>{part.slice(2, -2)}</strong>;
        }
        return part;
      });

      output.push(<span key={`line-${index}`}>{formatted}</span>);
      if (index < lines.length - 1) {
        output.push(<br key={`br-${index}`} />);
      }
    });

    return output;
  }

  return (
    <div className={`flex ${isUser ? 'justify-end' : 'justify-start'}`}>
      <div
        className={`max-w-[85%] rounded-xl px-3 py-2 text-xs leading-relaxed ${
          isUser ? 'rounded-br-sm bg-slate-900 text-white' : 'rounded-bl-sm border border-slate-200 bg-slate-50 text-slate-800'
        }`}
      >
        {renderText(msg.text)}
      </div>
    </div>
  );
}
