import { useEffect, useMemo, useState } from 'react';
import { Prism as SyntaxHighlighter } from 'react-syntax-highlighter';
import { vscDarkPlus } from 'react-syntax-highlighter/dist/esm/styles/prism';
import { fetchFileContent } from '../api/github';

const EXTENSION_LANGUAGE_MAP = {
  c: 'c',
  cpp: 'cpp',
  css: 'css',
  go: 'go',
  h: 'c',
  html: 'html',
  java: 'java',
  js: 'javascript',
  json: 'json',
  jsx: 'jsx',
  md: 'markdown',
  py: 'python',
  rb: 'ruby',
  rs: 'rust',
  scss: 'scss',
  sh: 'bash',
  sql: 'sql',
  ts: 'typescript',
  tsx: 'tsx',
  xml: 'xml',
  yml: 'yaml',
  yaml: 'yaml',
};

/**
 * Maps a file path extension to a syntax highlighter language id.
 * @param {string} filePath
 * @returns {string}
 */
function getLanguageFromPath(filePath) {
  const extension = filePath.split('.').pop()?.toLowerCase();
  if (!extension) {
    return 'text';
  }

  return EXTENSION_LANGUAGE_MAP[extension] || 'text';
}

/**
 * Renders a right-side code preview panel for a selected file.
 * @param {{owner: string, repo: string, filePath: string, token?: string, onClose: () => void}} props
 * @returns {JSX.Element}
 */
export default function FilePreview({ owner, repo, filePath, token = '', onClose }) {
  const [content, setContent] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const language = useMemo(() => getLanguageFromPath(filePath), [filePath]);

  useEffect(() => {
    let active = true;

    const loadFile = async () => {
      setLoading(true);
      setError(null);

      try {
        const fileText = await fetchFileContent(owner, repo, filePath, token || null);
        if (active) {
          setContent(fileText);
        }
      } catch (loadError) {
        if (active) {
          setError(loadError instanceof Error ? loadError.message : 'Failed to fetch file preview.');
          setContent('');
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    };

    loadFile();
    return () => {
      active = false;
    };
  }, [owner, repo, filePath, token]);

  return (
    <aside className="fixed right-0 top-0 z-[1000000] h-screen w-[min(100vw,50rem)] border-l border-slate-700 bg-slate-950 shadow-2xl">
      <div className="flex items-center justify-between border-b border-slate-800 px-4 py-3">
        <div className="min-w-0">
          <p className="truncate text-xs text-slate-300">{filePath}</p>
          <p className="text-[11px] text-slate-500">
            {owner}/{repo} | {language}
          </p>
        </div>
        <button
          aria-label="Close file preview"
          className="rounded-md border border-slate-600 px-2 py-1 text-xs text-slate-200 hover:bg-slate-800"
          onClick={onClose}
          type="button"
        >
          Close
        </button>
      </div>

      <div className="h-[calc(100vh-58px)] overflow-auto">
        {loading ? <p className="p-4 text-sm text-slate-300">Loading file content...</p> : null}

        {!loading && error ? <p className="p-4 text-sm text-red-300">{error}</p> : null}

        {!loading && !error ? (
          <SyntaxHighlighter
            customStyle={{ margin: 0, minHeight: '100%', background: 'transparent' }}
            language={language}
            showLineNumbers
            style={vscDarkPlus}
            wrapLongLines
          >
            {content}
          </SyntaxHighlighter>
        ) : null}
      </div>
    </aside>
  );
}

