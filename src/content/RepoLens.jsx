import { useEffect, useMemo, useRef, useState } from 'react';
import { fetchRepoTreeDetailed, getRepoFromURL } from '../api/github';
import AskAI from '../components/AskAI';
import FilePreview from '../components/FilePreview';
import Insights from '../components/Insights';
import TreeView from '../components/TreeView';
import Workspace from '../components/Workspace';
import { parseTree } from '../utils/parseTree';
import { loadGeminiKey, loadGithubToken } from '../utils/storage';

/**
 * Root overlay component for the RepoLens interface shell.
 * @returns {JSX.Element}
 */
export default function RepoLens() {
  const MIN_PANEL_WIDTH = 520;
  const MIN_PANEL_HEIGHT = 360;
  const EDGE_GAP = 12;

  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [tree, setTree] = useState(null);
  const [rawItems, setRawItems] = useState([]);
  const [selectedFile, setSelectedFile] = useState(null);
  const [activeTab, setActiveTab] = useState('tree');
  const [githubToken, setGithubToken] = useState('');
  const [geminiKey, setGeminiKey] = useState('');
  const [lazyModeMessage, setLazyModeMessage] = useState('');
  const [panelRect, setPanelRect] = useState({
    x: window.innerWidth - 1120 - 24,
    y: 80,
    width: Math.min(1120, window.innerWidth - 48),
    height: Math.min(780, window.innerHeight - 120),
  });
  const dragStateRef = useRef(null);

  const repoInfo = useMemo(() => getRepoFromURL(), []);
  const buttonLabel = useMemo(() => (open ? 'Close RepoLens' : 'Open RepoLens'), [open]);
  const repoName = repoInfo ? `${repoInfo.owner}/${repoInfo.repo}` : 'Unknown repository';

  function clampPanelRect(nextRect) {
    const maxWidth = Math.max(MIN_PANEL_WIDTH, window.innerWidth - EDGE_GAP * 2);
    const maxHeight = Math.max(MIN_PANEL_HEIGHT, window.innerHeight - EDGE_GAP * 2);
    const width = Math.min(Math.max(nextRect.width, MIN_PANEL_WIDTH), maxWidth);
    const height = Math.min(Math.max(nextRect.height, MIN_PANEL_HEIGHT), maxHeight);
    const x = Math.min(
      Math.max(nextRect.x, EDGE_GAP),
      Math.max(EDGE_GAP, window.innerWidth - width - EDGE_GAP)
    );
    const y = Math.min(
      Math.max(nextRect.y, EDGE_GAP),
      Math.max(EDGE_GAP, window.innerHeight - height - EDGE_GAP)
    );
    return { x, y, width, height };
  }

  function startDrag(event) {
    if (event.button !== 0) {
      return;
    }
    if (event.target.closest('button')) {
      return;
    }
    dragStateRef.current = {
      mode: 'move',
      pointerX: event.clientX,
      pointerY: event.clientY,
      startRect: panelRect,
    };
    event.preventDefault();
  }

  function startResize(event) {
    if (event.button !== 0) {
      return;
    }
    dragStateRef.current = {
      mode: 'resize',
      pointerX: event.clientX,
      pointerY: event.clientY,
      startRect: panelRect,
    };
    event.preventDefault();
  }

  useEffect(() => {
    let active = true;
    const loadToken = async () => {
      try {
        const token = await loadGithubToken();
        const gemini = await loadGeminiKey();
        if (active) {
          setGithubToken(token);
          setGeminiKey(gemini);
        }
      } catch {
        if (active) {
          setGithubToken('');
          setGeminiKey('');
        }
      }
    };

    loadToken();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!open || tree || !repoInfo) {
      return;
    }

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

  useEffect(() => {
    const handleMove = (event) => {
      const drag = dragStateRef.current;
      if (!drag) {
        return;
      }

      const dx = event.clientX - drag.pointerX;
      const dy = event.clientY - drag.pointerY;

      if (drag.mode === 'move') {
        setPanelRect((prev) =>
          clampPanelRect({
            ...prev,
            x: drag.startRect.x + dx,
            y: drag.startRect.y + dy,
            width: drag.startRect.width,
            height: drag.startRect.height,
          })
        );
        return;
      }

      setPanelRect((prev) =>
        clampPanelRect({
          ...prev,
          x: drag.startRect.x,
          y: drag.startRect.y,
          width: drag.startRect.width + dx,
          height: drag.startRect.height + dy,
        })
      );
    };

    const handleUp = () => {
      dragStateRef.current = null;
    };

    const handleResize = () => {
      setPanelRect((prev) => clampPanelRect(prev));
    };

    window.addEventListener('mousemove', handleMove);
    window.addEventListener('mouseup', handleUp);
    window.addEventListener('resize', handleResize);

    return () => {
      window.removeEventListener('mousemove', handleMove);
      window.removeEventListener('mouseup', handleUp);
      window.removeEventListener('resize', handleResize);
    };
  }, []);

  return (
    <div className="fixed bottom-6 right-6 z-[999999] font-sans">
      <button
        aria-expanded={open}
        aria-label={open ? 'Close RepoLens panel' : 'Open RepoLens panel'}
        className="rounded-full border border-slate-700 bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white shadow-xl transition-all hover:bg-slate-700 active:scale-95"
        onClick={() => setOpen((prev) => !prev)}
        type="button"
      >
        {buttonLabel}
      </button>

      {open ? (
        <aside
          className="fixed z-[999999] flex flex-col rounded-xl border border-slate-200 bg-white p-4 shadow-2xl"
          style={{
            left: panelRect.x,
            top: panelRect.y,
            width: panelRect.width,
            height: panelRect.height,
          }}
        >
          <div
            className="mb-4 flex cursor-move items-center justify-between border-b border-slate-100 pb-3"
            onMouseDown={startDrag}
          >
            <div className="flex items-center gap-3">
              <div className="flex h-8 w-8 select-none items-center justify-center rounded-lg bg-slate-900 text-xs font-bold text-white">
                RL
              </div>
              <div>
                <h2 className="leading-tight text-base font-bold text-slate-900">RepoLens</h2>
                <p className="font-mono text-[11px] text-slate-400">{repoName}</p>
              </div>
            </div>
            <button
              className="rounded-md border border-slate-200 px-3 py-1 text-xs text-slate-600 transition-colors hover:bg-slate-50"
              onClick={() => setOpen(false)}
              type="button"
            >
              Close
            </button>
          </div>

          <div className="flex-1 overflow-auto pr-1">
            <div className="mb-3 flex flex-wrap gap-2 text-[11px]">
              <span className="rounded-full bg-slate-900 px-2.5 py-0.5 font-mono text-white">{rawItems.length} items</span>
              <span className="rounded-full bg-slate-100 px-2.5 py-0.5 font-mono text-slate-600">
                {Object.keys(tree?.children ?? {}).length} root nodes
              </span>
              {selectedFile ? (
                <span className="max-w-[48ch] truncate rounded-full bg-amber-100 px-2.5 py-0.5 font-mono text-amber-800">
                  {selectedFile}
                </span>
              ) : null}
            </div>

            <div className="mb-4 flex gap-1 rounded-lg bg-slate-100 p-1">
              <button
                className={`flex-1 rounded-md px-3 py-1.5 text-xs font-medium transition-all ${
                  activeTab === 'tree' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-700'
                }`}
                onClick={() => setActiveTab('tree')}
                type="button"
              >
                Tree
              </button>
              <button
                className={`flex-1 rounded-md px-3 py-1.5 text-xs font-medium transition-all ${
                  activeTab === 'insights' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-700'
                }`}
                onClick={() => setActiveTab('insights')}
                type="button"
              >
                Insights
              </button>
              <button
                className={`flex-1 rounded-md px-3 py-1.5 text-xs font-medium transition-all ${
                  activeTab === 'workspace' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-700'
                }`}
                onClick={() => setActiveTab('workspace')}
                type="button"
              >
                Workspace
              </button>
              <button
                className={`flex-1 rounded-md px-3 py-1.5 text-xs font-medium transition-all ${
                  activeTab === 'ai' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-700'
                }`}
                onClick={() => setActiveTab('ai')}
                type="button"
              >
                Ask AI
              </button>
            </div>

            {loading ? <p className="text-sm text-slate-600">Loading repository tree...</p> : null}

            {error ? <p className="rounded-md bg-red-50 p-2 text-sm text-red-700">{error}</p> : null}
            {!error && lazyModeMessage ? <p className="rounded-md bg-amber-50 p-2 text-sm text-amber-700">{lazyModeMessage}</p> : null}

            {!loading && !error && tree && activeTab === 'tree' ? (
              <div className="rounded-md bg-slate-50 p-2">
                <TreeView
                  onFileClick={(path) => {
                    setSelectedFile(path);
                  }}
                  tree={tree}
                />
              </div>
            ) : null}

            {!loading && !error && activeTab === 'insights' ? <Insights items={rawItems} /> : null}

            {!loading && !error && activeTab === 'workspace' && repoInfo ? (
              <Workspace repoKey={`${repoInfo.owner}/${repoInfo.repo}`} />
            ) : null}

            {!loading && !error && activeTab === 'ai' && repoInfo ? (
              <AskAI
                geminiKey={geminiKey}
                owner={repoInfo.owner}
                rawItems={rawItems}
                repo={repoInfo.repo}
                token={githubToken}
                tree={tree}
              />
            ) : null}
          </div>

          <div
            aria-label="Resize RepoLens panel"
            className="absolute bottom-0 right-0 h-4 w-4 cursor-se-resize"
            onMouseDown={startResize}
            role="presentation"
          />
        </aside>
      ) : null}

      {open && selectedFile && repoInfo ? (
        <FilePreview
          filePath={selectedFile}
          onClose={() => setSelectedFile(null)}
          owner={repoInfo.owner}
          repo={repoInfo.repo}
          token={githubToken}
        />
      ) : null}
    </div>
  );
}
