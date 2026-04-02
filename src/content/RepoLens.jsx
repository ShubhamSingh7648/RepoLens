import { useEffect, useMemo, useRef, useState } from 'react';
import { fetchRepoTreeDetailed, getRepoFromURL } from '../api/github';
import AskAI from '../components/AskAI';
import FilePreview from '../components/FilePreview';
import Insights from '../components/Insights';
import TreeView from '../components/TreeView';
import Workspace from '../components/Workspace';
import { parseTree } from '../utils/parseTree';
import { loadGeminiKey, loadGithubToken } from '../utils/storage';

const TAB_ICONS = {
  tree:      <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M3 3h6v6H3zM15 3h6v6h-6zM9 21H3v-6h6zM21 15h-6v6h6"/><path d="M9 6h6M6 9v6M18 9v6M12 15v6"/></svg>,
  insights:  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M3 3v18h18"/><path d="M18 17V9M13 17V5M8 17v-3"/></svg>,
  workspace: <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="2" y="3" width="20" height="14" rx="2"/><path d="M8 21h8M12 17v4"/></svg>,
  ai:        <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 2a7 7 0 0 1 7 7c0 3.87-3.13 7-7 7s-7-3.13-7-7a7 7 0 0 1 7-7z"/><path d="M12 16v2M8 21h8"/><circle cx="9" cy="9" r="1" fill="currentColor"/><circle cx="15" cy="9" r="1" fill="currentColor"/><path d="M9 13a2.5 2.5 0 0 0 6 0"/></svg>,
};

const TABS = [
  { id: 'tree',      label: 'Tree' },
  { id: 'insights',  label: 'Insights' },
  { id: 'workspace', label: 'Workspace' },
  { id: 'ai',        label: 'Ask AI' },
];

/**
 * Root overlay component for the RepoLens interface shell.
 * @returns {JSX.Element}
 */
export default function RepoLens() {
  const MIN_PANEL_WIDTH  = 520;
  const MIN_PANEL_HEIGHT = 360;
  const EDGE_GAP         = 12;

  const [open, setOpen]                   = useState(false);
  const [loading, setLoading]             = useState(false);
  const [error, setError]                 = useState(null);
  const [tree, setTree]                   = useState(null);
  const [rawItems, setRawItems]           = useState([]);
  const [selectedFile, setSelectedFile]   = useState(null);
  const [activeTab, setActiveTab]         = useState('tree');
  const [githubToken, setGithubToken]     = useState('');
  const [geminiKey, setGeminiKey]         = useState('');
  const [lazyModeMessage, setLazyModeMessage] = useState('');
  const [panelRect, setPanelRect]         = useState({
    x:      window.innerWidth - 1120 - 24,
    y:      80,
    width:  Math.min(1120, window.innerWidth - 48),
    height: Math.min(780, window.innerHeight - 120),
  });
  const dragStateRef = useRef(null);

  const repoInfo   = useMemo(() => getRepoFromURL(), []);
  const repoName   = repoInfo ? `${repoInfo.owner}/${repoInfo.repo}` : 'Unknown repository';

  /* ── clamp helper ── */
  function clampPanelRect(nextRect) {
    const maxWidth  = Math.max(MIN_PANEL_WIDTH,  window.innerWidth  - EDGE_GAP * 2);
    const maxHeight = Math.max(MIN_PANEL_HEIGHT, window.innerHeight - EDGE_GAP * 2);
    const width  = Math.min(Math.max(nextRect.width,  MIN_PANEL_WIDTH),  maxWidth);
    const height = Math.min(Math.max(nextRect.height, MIN_PANEL_HEIGHT), maxHeight);
    const x = Math.min(Math.max(nextRect.x, EDGE_GAP), Math.max(EDGE_GAP, window.innerWidth  - width  - EDGE_GAP));
    const y = Math.min(Math.max(nextRect.y, EDGE_GAP), Math.max(EDGE_GAP, window.innerHeight - height - EDGE_GAP));
    return { x, y, width, height };
  }

  /* ── drag / resize handlers ── */
  function startDrag(event) {
    if (event.button !== 0) return;
    if (event.target.closest('button')) return;
    dragStateRef.current = { mode: 'move', pointerX: event.clientX, pointerY: event.clientY, startRect: panelRect };
    event.preventDefault();
  }

  function startResize(event) {
    if (event.button !== 0) return;
    dragStateRef.current = { mode: 'resize', pointerX: event.clientX, pointerY: event.clientY, startRect: panelRect };
    event.preventDefault();
  }

  /* ── load tokens ── */
  useEffect(() => {
    let active = true;
    const loadToken = async () => {
      try {
        const token  = await loadGithubToken();
        const gemini = await loadGeminiKey();
        if (active) { setGithubToken(token); setGeminiKey(gemini); }
      } catch {
        if (active) { setGithubToken(''); setGeminiKey(''); }
      }
    };
    loadToken();
    return () => { active = false; };
  }, []);

  /* ── load tree ── */
  useEffect(() => {
    if (!open || tree || !repoInfo) return;
    const loadTree = async () => {
      setLoading(true);
      setError(null);
      try {
        const result = await fetchRepoTreeDetailed(repoInfo.owner, repoInfo.repo, githubToken || null);
        setRawItems(result.items);
        setTree(parseTree(result.items));
        setLazyModeMessage(result.message || '');
      } catch (loadError) {
        setError(loadError instanceof Error ? loadError.message : 'Failed to load repository tree.');
      } finally {
        setLoading(false);
      }
    };
    loadTree();
  }, [open, tree, repoInfo, githubToken]);

  /* ── mouse move/up/resize listeners ── */
  useEffect(() => {
    const handleMove = (event) => {
      const drag = dragStateRef.current;
      if (!drag) return;
      const dx = event.clientX - drag.pointerX;
      const dy = event.clientY - drag.pointerY;
      if (drag.mode === 'move') {
        setPanelRect(() => clampPanelRect({ ...drag.startRect, x: drag.startRect.x + dx, y: drag.startRect.y + dy }));
      } else {
        setPanelRect(() => clampPanelRect({ ...drag.startRect, width: drag.startRect.width + dx, height: drag.startRect.height + dy }));
      }
    };
    const handleUp     = () => { dragStateRef.current = null; };
    const handleResize = () => { setPanelRect((prev) => clampPanelRect(prev)); };
    window.addEventListener('mousemove', handleMove);
    window.addEventListener('mouseup',   handleUp);
    window.addEventListener('resize',    handleResize);
    return () => {
      window.removeEventListener('mousemove', handleMove);
      window.removeEventListener('mouseup',   handleUp);
      window.removeEventListener('resize',    handleResize);
    };
  }, []);

  return (
    <div
      className="fixed bottom-6 right-6 z-[999999] font-sans"
      style={{ fontFamily: "'Inter', ui-sans-serif, system-ui, sans-serif" }}
    >
      {/* ── Floating Action Button ── */}
      <button
        aria-expanded={open}
        aria-label={open ? 'Close RepoLens panel' : 'Open RepoLens panel'}
        className={`
          rl-fab-pulse group relative flex items-center gap-2.5
          rounded-full px-5 py-2.5 text-sm font-semibold text-white
          shadow-xl shadow-indigo-900/40
          transition-all duration-200 active:scale-95
          ${open
            ? 'bg-gradient-to-br from-indigo-700 to-violet-700'
            : 'bg-gradient-to-br from-indigo-600 to-violet-600 hover:from-indigo-500 hover:to-violet-500'
          }
        `}
        onClick={() => setOpen((prev) => !prev)}
        type="button"
      >
        {/* Lens icon */}
        <svg className="shrink-0" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="11" cy="11" r="8"/>
          <path d="m21 21-4.35-4.35"/>
        </svg>
        {open ? 'Close' : 'RepoLens'}
        {/* glow ring */}
        <span className="pointer-events-none absolute inset-0 rounded-full ring-2 ring-indigo-400/30 transition-all duration-300 group-hover:ring-indigo-400/60" />
      </button>

      {/* ── Main Panel ── */}
      {open && (
        <aside
          className="rl-panel-enter fixed z-[999999] flex flex-col overflow-hidden rounded-2xl shadow-2xl shadow-black/60"
          style={{
            left:            panelRect.x,
            top:             panelRect.y,
            width:           panelRect.width,
            height:          panelRect.height,
            background:      'var(--rl-bg-panel)',
            border:          '1px solid rgba(99,102,241,0.2)',
            backdropFilter:  'blur(24px)',
            fontFamily:      "'Inter', ui-sans-serif, system-ui, sans-serif",
          }}
        >
          {/* gradient top border accent */}
          <div
            className="absolute inset-x-0 top-0 h-[1px]"
            style={{ background: 'linear-gradient(90deg, transparent, #6366f1, #8b5cf6, transparent)' }}
          />

          {/* ── Header ── */}
          <div
            className="flex shrink-0 cursor-move items-center justify-between px-5 py-3.5"
            onMouseDown={startDrag}
            style={{ borderBottom: '1px solid var(--rl-border)' }}
          >
            <div className="flex items-center gap-3 select-none">
              {/* Logo badge */}
              <div
                className="flex h-9 w-9 items-center justify-center rounded-xl text-xs font-bold text-white shadow-inner"
                style={{ background: 'linear-gradient(135deg, #6366f1, #8b5cf6)' }}
              >
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                  <circle cx="11" cy="11" r="8"/>
                  <path d="m21 21-4.35-4.35"/>
                </svg>
              </div>
              <div>
                <h2 className="text-sm font-bold leading-tight" style={{ color: 'var(--rl-text-primary)' }}>RepoLens</h2>
                <p className="text-[11px] leading-tight" style={{ color: 'var(--rl-text-muted)', fontFamily: 'var(--rl-mono)' }}>
                  {repoName}
                </p>
              </div>
            </div>

            {/* Stat chips */}
            <div className="flex items-center gap-2">
              {rawItems.length > 0 && (
                <span
                  className="rounded-full px-2.5 py-0.5 text-[11px] font-medium"
                  style={{ background: 'rgba(99,102,241,0.18)', color: '#a5b4fc', fontFamily: 'var(--rl-mono)' }}
                >
                  {rawItems.length} items
                </span>
              )}
              {tree && (
                <span
                  className="rounded-full px-2.5 py-0.5 text-[11px] font-medium"
                  style={{ background: 'rgba(139,92,246,0.15)', color: '#c4b5fd', fontFamily: 'var(--rl-mono)' }}
                >
                  {Object.keys(tree?.children ?? {}).length} root nodes
                </span>
              )}
              {selectedFile && (
                <span
                  className="max-w-[28ch] truncate rounded-full px-2.5 py-0.5 text-[11px]"
                  style={{ background: 'rgba(245,158,11,0.13)', color: '#fcd34d', fontFamily: 'var(--rl-mono)' }}
                  title={selectedFile}
                >
                  {selectedFile.split('/').pop()}
                </span>
              )}

              {/* Close button */}
              <button
                className="ml-1 flex h-7 w-7 items-center justify-center rounded-lg transition-colors"
                style={{ color: 'var(--rl-text-muted)', background: 'var(--rl-bg-card)' }}
                onMouseEnter={(e) => { e.currentTarget.style.background = 'rgba(244,63,94,0.12)'; e.currentTarget.style.color = '#f87171'; }}
                onMouseLeave={(e) => { e.currentTarget.style.background = 'var(--rl-bg-card)'; e.currentTarget.style.color = 'var(--rl-text-muted)'; }}
                onClick={() => setOpen(false)}
                type="button"
                aria-label="Close RepoLens panel"
              >
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
                  <path d="M18 6L6 18M6 6l12 12"/>
                </svg>
              </button>
            </div>
          </div>

          {/* ── Tab Bar ── */}
          <div
            className="flex shrink-0 items-center gap-1 px-4 py-2"
            style={{ borderBottom: '1px solid var(--rl-border)' }}
          >
            {TABS.map((tab) => {
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  className="flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-all duration-150"
                  style={
                    isActive
                      ? {
                          background: 'linear-gradient(135deg, rgba(99,102,241,0.25), rgba(139,92,246,0.2))',
                          color:       '#a5b4fc',
                          border:      '1px solid rgba(99,102,241,0.3)',
                        }
                      : {
                          color:       'var(--rl-text-muted)',
                          border:      '1px solid transparent',
                          background:  'transparent',
                        }
                  }
                  onMouseEnter={(e) => {
                    if (!isActive) {
                      e.currentTarget.style.background = 'var(--rl-bg-card)';
                      e.currentTarget.style.color      = 'var(--rl-text-secondary)';
                    }
                  }}
                  onMouseLeave={(e) => {
                    if (!isActive) {
                      e.currentTarget.style.background = 'transparent';
                      e.currentTarget.style.color      = 'var(--rl-text-muted)';
                    }
                  }}
                  onClick={() => setActiveTab(tab.id)}
                  type="button"
                >
                  <span style={{ opacity: isActive ? 1 : 0.6 }}>{TAB_ICONS[tab.id]}</span>
                  {tab.label}
                </button>
              );
            })}
          </div>

          {/* ── Body ── */}
          <div className="flex-1 overflow-auto px-4 py-4">
            {/* Loading state */}
            {loading && (
              <div className="flex flex-col gap-3 pt-4">
                <div className="flex items-center gap-3" style={{ color: 'var(--rl-text-secondary)' }}>
                  <span className="rl-spinner" />
                  <span className="text-sm">Loading repository tree…</span>
                </div>
                <div className="space-y-2 pt-2">
                  {[100, 80, 90, 70, 85].map((w, i) => (
                    <div key={i} className="rl-skeleton h-5" style={{ width: `${w}%` }} />
                  ))}
                </div>
              </div>
            )}

            {/* Error state */}
            {error && (
              <div
                className="flex items-start gap-3 rounded-xl p-4 text-sm"
                style={{ background: 'rgba(244,63,94,0.08)', border: '1px solid rgba(244,63,94,0.2)', color: '#fca5a5' }}
              >
                <svg className="mt-0.5 shrink-0" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                  <circle cx="12" cy="12" r="10"/><path d="M12 8v4M12 16h.01"/>
                </svg>
                {error}
              </div>
            )}

            {/* Lazy mode warning */}
            {!error && lazyModeMessage && (
              <div
                className="mb-3 flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs"
                style={{ background: 'rgba(245,158,11,0.08)', border: '1px solid rgba(245,158,11,0.2)', color: '#fcd34d' }}
              >
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                  <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><path d="M12 9v4M12 17h.01"/>
                </svg>
                {lazyModeMessage}
              </div>
            )}

            {/* Tab content */}
            {!loading && !error && (
              <div className="rl-tab-content" key={activeTab}>
                {activeTab === 'tree' && tree && (
                  <TreeView
                    tree={tree}
                    onFileClick={(path) => setSelectedFile(path)}
                  />
                )}
                {activeTab === 'insights' && <Insights items={rawItems} />}
                {activeTab === 'workspace' && repoInfo && (
                  <Workspace repoKey={`${repoInfo.owner}/${repoInfo.repo}`} />
                )}
                {activeTab === 'ai' && repoInfo && (
                  <AskAI
                    geminiKey={geminiKey}
                    owner={repoInfo.owner}
                    rawItems={rawItems}
                    repo={repoInfo.repo}
                    token={githubToken}
                    tree={tree}
                  />
                )}
              </div>
            )}
          </div>

          {/* ── Resize handle ── */}
          <div
            aria-label="Resize RepoLens panel"
            className="absolute bottom-0 right-0 flex h-5 w-5 cursor-se-resize items-center justify-center"
            onMouseDown={startResize}
            role="presentation"
          >
            <svg width="10" height="10" viewBox="0 0 10 10" fill="rgba(99,102,241,0.4)">
              <path d="M10 10H6L10 6v4zM10 5H8L10 3v2zM5 10H3L10 3v2L5 10z"/>
            </svg>
          </div>
        </aside>
      )}

      {/* ── File Preview ── */}
      {open && selectedFile && repoInfo && (
        <FilePreview
          filePath={selectedFile}
          onClose={() => setSelectedFile(null)}
          owner={repoInfo.owner}
          repo={repoInfo.repo}
          token={githubToken}
        />
      )}
    </div>
  );
}
