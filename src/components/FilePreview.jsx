import { useEffect, useMemo, useState } from 'react';
import { Prism as SyntaxHighlighter } from 'react-syntax-highlighter';
import { vscDarkPlus } from 'react-syntax-highlighter/dist/esm/styles/prism';
import { fetchFileContent } from '../api/github';

const EXTENSION_LANGUAGE_MAP = {
  c: 'c', cpp: 'cpp', css: 'css', go: 'go', h: 'c',
  html: 'html', java: 'java', js: 'javascript', json: 'json',
  jsx: 'jsx', md: 'markdown', py: 'python', rb: 'ruby',
  rs: 'rust', scss: 'scss', sh: 'bash', sql: 'sql',
  ts: 'typescript', tsx: 'tsx', xml: 'xml', yml: 'yaml', yaml: 'yaml',
};

const LANG_BADGE_COLORS = {
  javascript: '#F59E0B', jsx: '#F59E0B', typescript: '#3B82F6', tsx: '#3B82F6',
  css: '#06B6D4', scss: '#06B6D4', html: '#F97316', json: '#8B5CF6',
  markdown: '#10B981', python: '#3B82F6', rust: '#F97316', go: '#06B6D4',
  ruby: '#EF4444', bash: '#6B7280', yaml: '#34D399', sql: '#60A5FA',
  java: '#F59E0B', cpp: '#60A5FA', c: '#60A5FA',
};

function getLanguageFromPath(filePath) {
  const extension = filePath.split('.').pop()?.toLowerCase();
  if (!extension) return 'text';
  return EXTENSION_LANGUAGE_MAP[extension] || 'text';
}

/**
 * File preview panel, slides in from the right.
 * @param {{owner: string, repo: string, filePath: string, token?: string, onClose: () => void}} props
 * @returns {JSX.Element}
 */
export default function FilePreview({ owner, repo, filePath, token = '', onClose }) {
  const [content, setContent] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError]     = useState(null);
  const [copied, setCopied]   = useState(false);

  const language   = useMemo(() => getLanguageFromPath(filePath), [filePath]);
  const badgeColor = LANG_BADGE_COLORS[language] || '#6b7280';
  const fileName   = filePath.split('/').pop();

  useEffect(() => {
    let active = true;
    const loadFile = async () => {
      setLoading(true);
      setError(null);
      try {
        const fileText = await fetchFileContent(owner, repo, filePath, token || null);
        if (active) setContent(fileText);
      } catch (loadError) {
        if (active) {
          setError(loadError instanceof Error ? loadError.message : 'Failed to fetch file preview.');
          setContent('');
        }
      } finally {
        if (active) setLoading(false);
      }
    };
    loadFile();
    return () => { active = false; };
  }, [owner, repo, filePath, token]);

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(content);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // ignore clipboard errors
    }
  }

  return (
    <aside
      className="rl-slide-right"
      style={{
        position:      'fixed',
        right:         0,
        top:           0,
        zIndex:        1000000,
        height:        '100vh',
        width:         'min(100vw, 50rem)',
        background:    'linear-gradient(160deg, #090a14 0%, #0d0e1c 100%)',
        borderLeft:    '1px solid rgba(99,102,241,0.2)',
        boxShadow:     '-8px 0 32px rgba(0,0,0,0.5)',
        display:       'flex',
        flexDirection: 'column',
        fontFamily:    "'Inter', ui-sans-serif, system-ui, sans-serif",
      }}
    >
      {/* Top gradient accent */}
      <div style={{
        position:   'absolute',
        inset:      '0 0 auto 0',
        height:     '1px',
        background: 'linear-gradient(90deg, transparent, #6366f1, #8b5cf6, transparent)',
      }} />

      {/* Header */}
      <div style={{
        display:        'flex',
        alignItems:     'center',
        justifyContent: 'space-between',
        padding:        '12px 16px',
        borderBottom:   '1px solid rgba(255,255,255,0.06)',
        background:     'linear-gradient(135deg,rgba(99,102,241,0.1),rgba(139,92,246,0.06))',
        flexShrink:     0,
        gap:            '10px',
      }}>
        <div style={{ minWidth: 0, flex: 1 }}>
          {/* File name + lang badge */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
            <p style={{
              fontSize: '13px', fontWeight: '600', color: '#f1f5f9',
              whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis',
              maxWidth: '26ch',
            }} title={fileName}>
              {fileName}
            </p>
            {language !== 'text' && (
              <span style={{
                fontSize: '10px', fontWeight: '700', padding: '1px 8px',
                borderRadius: '999px', textTransform: 'uppercase', letterSpacing: '0.06em',
                color: badgeColor,
                background: `${badgeColor}20`,
                border: `1px solid ${badgeColor}40`,
                fontFamily: "'JetBrains Mono', monospace",
                flexShrink: 0,
              }}>
                {language}
              </span>
            )}
          </div>
          {/* Full path */}
          <p style={{
            fontSize: '10px', color: '#475569', marginTop: '2px',
            fontFamily: "'JetBrains Mono', monospace",
            whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis',
          }} title={`${owner}/${repo}/${filePath}`}>
            {owner}/{repo}/{filePath}
          </p>
        </div>

        {/* Actions */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexShrink: 0 }}>
          {/* Copy button */}
          {!loading && !error && (
            <button
              onClick={handleCopy}
              type="button"
              title="Copy file contents"
              style={{
                display:       'flex',
                alignItems:    'center',
                gap:           '5px',
                padding:       '6px 12px',
                borderRadius:  '8px',
                border:        '1px solid rgba(255,255,255,0.08)',
                background:    copied ? 'rgba(16,185,129,0.12)' : 'rgba(255,255,255,0.04)',
                color:         copied ? '#34d399' : '#94a3b8',
                fontSize:      '11px',
                fontWeight:    '500',
                cursor:        'pointer',
                transition:    'all 0.15s',
              }}
            >
              {copied ? (
                <>
                  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                    <polyline points="20 6 9 17 4 12"/>
                  </svg>
                  Copied!
                </>
              ) : (
                <>
                  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <rect x="9" y="9" width="13" height="13" rx="2" ry="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>
                  </svg>
                  Copy
                </>
              )}
            </button>
          )}

          {/* Close button */}
          <button
            aria-label="Close file preview"
            onClick={onClose}
            type="button"
            style={{
              display:       'flex',
              alignItems:    'center',
              justifyContent: 'center',
              width:         '32px',
              height:        '32px',
              borderRadius:  '8px',
              border:        '1px solid rgba(255,255,255,0.08)',
              background:    'rgba(255,255,255,0.04)',
              color:         '#64748b',
              cursor:        'pointer',
              transition:    'all 0.15s',
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.background = 'rgba(244,63,94,0.12)';
              e.currentTarget.style.color      = '#f87171';
              e.currentTarget.style.borderColor = 'rgba(244,63,94,0.2)';
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.background  = 'rgba(255,255,255,0.04)';
              e.currentTarget.style.color       = '#64748b';
              e.currentTarget.style.borderColor = 'rgba(255,255,255,0.08)';
            }}
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
              <path d="M18 6L6 18M6 6l12 12"/>
            </svg>
          </button>
        </div>
      </div>

      {/* Content */}
      <div style={{ flex: 1, overflowY: 'auto' }}>
        {loading && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', padding: '20px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', color: '#64748b' }}>
              <span className="rl-spinner" />
              <span style={{ fontSize: '13px' }}>Loading file…</span>
            </div>
            {[100, 80, 90, 75, 85, 70, 95, 60].map((w, i) => (
              <div key={i} className="rl-skeleton" style={{ height: '14px', width: `${w}%` }} />
            ))}
          </div>
        )}

        {!loading && error && (
          <div style={{
            margin: '20px', padding: '14px',
            borderRadius: '12px',
            background: 'rgba(244,63,94,0.08)', border: '1px solid rgba(244,63,94,0.2)',
            color: '#fca5a5', fontSize: '13px',
          }}>
            {error}
          </div>
        )}

        {!loading && !error && (
          <SyntaxHighlighter
            customStyle={{ margin: 0, minHeight: '100%', background: 'transparent', fontSize: '12px' }}
            language={language}
            showLineNumbers
            style={vscDarkPlus}
            wrapLongLines
          >
            {content}
          </SyntaxHighlighter>
        )}
      </div>
    </aside>
  );
}
