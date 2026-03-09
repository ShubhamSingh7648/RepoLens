import { useEffect, useMemo, useState } from 'react';
import { fetchRepoTreeDetailed, getRepoFromURL } from '../api/github';
import FilePreview from '../components/FilePreview';
import Insights from '../components/Insights';
import TreeView from '../components/TreeView';
import Workspace from '../components/Workspace';
import { parseTree } from '../utils/parseTree';
import { loadGithubToken } from '../utils/storage';

/**
 * Root overlay component for the RepoLens interface shell.
 * @returns {JSX.Element}
 */
export default function RepoLens() {
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [tree, setTree] = useState(null);
  const [rawItems, setRawItems] = useState([]);
  const [selectedFile, setSelectedFile] = useState(null);
  const [activeTab, setActiveTab] = useState('tree');
  const [githubToken, setGithubToken] = useState('');
  const [lazyModeMessage, setLazyModeMessage] = useState('');

  const repoInfo = useMemo(() => getRepoFromURL(), []);
  const buttonLabel = useMemo(() => (open ? 'Close RepoLens' : 'Open RepoLens'), [open]);
  const repoName = repoInfo ? `${repoInfo.owner}/${repoInfo.repo}` : 'Unknown repository';

  useEffect(() => {
    let active = true;
    const loadToken = async () => {
      try {
        const token = await loadGithubToken();
        if (active) {
          setGithubToken(token);
        }
      } catch {
        if (active) {
          setGithubToken('');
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

  return (
    <div className="fixed bottom-6 right-6 z-[999999] font-sans">
      <button
        className="rounded-full bg-slate-900 px-4 py-2 text-sm font-semibold text-white shadow-lg hover:bg-slate-700"
        onClick={() => setOpen((prev) => !prev)}
        type="button"
      >
        {buttonLabel}
      </button>

      {open ? (
        <aside className="fixed right-6 top-20 z-[999999] w-[min(92vw,1120px)] rounded-xl border border-slate-200 bg-white p-4 shadow-2xl">
          <div className="mb-3 flex items-center justify-between">
            <div>
              <h2 className="text-lg font-bold text-slate-900">RepoLens</h2>
              <p className="mt-1 text-xs text-slate-500">{repoName}</p>
            </div>
            <button
              className="rounded-md border border-slate-300 px-2 py-1 text-xs text-slate-700 hover:bg-slate-50"
              onClick={() => setOpen(false)}
              type="button"
            >
              Close
            </button>
          </div>

          <div className="mb-3 flex gap-2 text-xs text-slate-600">
            <span className="rounded-md bg-slate-100 px-2 py-1">Items: {rawItems.length}</span>
            <span className="rounded-md bg-slate-100 px-2 py-1">
              Root nodes: {Object.keys(tree?.children ?? {}).length}
            </span>
            {selectedFile ? (
              <span className="max-w-[48ch] truncate rounded-md bg-amber-100 px-2 py-1 text-amber-900">
                Selected: {selectedFile}
              </span>
            ) : null}
          </div>

          <div className="mb-3 flex gap-2">
            <button
              className={`rounded-md px-3 py-1.5 text-xs font-medium ${
                activeTab === 'tree' ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
              onClick={() => setActiveTab('tree')}
              type="button"
            >
              Tree
            </button>
            <button
              className={`rounded-md px-3 py-1.5 text-xs font-medium ${
                activeTab === 'insights'
                  ? 'bg-slate-900 text-white'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
              onClick={() => setActiveTab('insights')}
              type="button"
            >
              Insights
            </button>
            <button
              className={`rounded-md px-3 py-1.5 text-xs font-medium ${
                activeTab === 'workspace'
                  ? 'bg-slate-900 text-white'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
              onClick={() => setActiveTab('workspace')}
              type="button"
            >
              Workspace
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
