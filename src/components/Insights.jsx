import { useMemo } from 'react';

const LANG_COLORS = {
  js:   '#F59E0B', jsx:  '#F59E0B', ts:   '#3B82F6', tsx:  '#3B82F6',
  css:  '#06B6D4', scss: '#06B6D4', html: '#F97316', json: '#8B5CF6',
  md:   '#10B981', py:   '#3B82F6', rs:   '#F97316', go:   '#06B6D4',
  rb:   '#EF4444', sh:   '#6B7280', yml:  '#34D399', yaml: '#34D399',
  sql:  '#60A5FA', java: '#F59E0B', cpp:  '#60A5FA', c:    '#60A5FA',
};

const ARCH_BADGES = {
  MVC:             { color: '#6366f1', bg: 'rgba(99,102,241,0.15)' },
  'REST API':      { color: '#3b82f6', bg: 'rgba(59,130,246,0.15)' },
  'Feature-Sliced':{ color: '#8b5cf6', bg: 'rgba(139,92,246,0.15)' },
  Monorepo:        { color: '#f59e0b', bg: 'rgba(245,158,11,0.15)' },
  'Component-Based':{ color:'#10b981', bg: 'rgba(16,185,129,0.15)' },
  Custom:          { color: '#94a3b8', bg: 'rgba(148,163,184,0.1)' },
};

/**
 * Counts top file extensions from blob items.
 * @param {Array<{path: string, type: 'blob'|'tree'}>} items
 * @returns {Array<[string, number]>}
 */
export function detectTopLanguages(items) {
  const counts = {};
  items
    .filter((item) => item.type === 'blob')
    .forEach((item) => {
      const segments  = item.path.split('.');
      const extension = segments.length > 1 ? segments.pop().toLowerCase() : 'unknown';
      counts[extension] = (counts[extension] || 0) + 1;
    });
  return Object.entries(counts).sort((a, b) => b[1] - a[1]).slice(0, 6);
}

/**
 * Infers architecture label from folder patterns.
 * @param {Array<{path: string, type: 'blob'|'tree'}>} items
 * @returns {string}
 */
export function detectArchitecture(items) {
  const folders = new Set(
    items
      .filter((item) => item.type === 'tree')
      .map((item) => item.path.split('/').pop()?.toLowerCase())
      .filter(Boolean)
  );
  const has = (name) => folders.has(name);
  const mvcMatches = Number(has('models')) + Number(has('views')) + Number(has('controllers'));
  if (mvcMatches >= 2) return 'MVC';
  if (has('routes') && (has('controllers') || has('middleware'))) return 'REST API';
  if (has('features') && (has('entities') || has('widgets'))) return 'Feature-Sliced';
  if (has('packages') || (has('apps') && has('libs'))) return 'Monorepo';
  if (has('components') && (has('pages') || has('hooks'))) return 'Component-Based';
  return 'Custom';
}

const STAT_CONFIGS = [
  { key: 'totalFiles',   label: 'Files',        icon: '📄', grad: 'linear-gradient(135deg,rgba(99,102,241,0.2),rgba(99,102,241,0.08))',   border: 'rgba(99,102,241,0.2)',  color: '#a5b4fc' },
  { key: 'totalFolders', label: 'Folders',       icon: '📁', grad: 'linear-gradient(135deg,rgba(139,92,246,0.2),rgba(139,92,246,0.08))',  border: 'rgba(139,92,246,0.2)', color: '#c4b5fd' },
  { key: 'totalKb',      label: 'Size (KB)',      icon: '⚖️', grad: 'linear-gradient(135deg,rgba(16,185,129,0.15),rgba(16,185,129,0.05))', border: 'rgba(16,185,129,0.2)', color: '#6ee7b7' },
  { key: 'architecture', label: 'Architecture',  icon: '🏗️', grad: 'linear-gradient(135deg,rgba(245,158,11,0.15),rgba(245,158,11,0.05))', border: 'rgba(245,158,11,0.2)', color: '#fcd34d' },
];

/**
 * Insights summary panel for the repository tree payload.
 * @param {{items: Array<{path: string, type: 'blob'|'tree', size?: number}>}} props
 * @returns {JSX.Element}
 */
export default function Insights({ items }) {
  const summary = useMemo(() => {
    const totalFiles    = items.filter((item) => item.type === 'blob').length;
    const totalFolders  = items.filter((item) => item.type === 'tree').length;
    const totalBytes    = items.reduce((sum, item) => sum + (item.size || 0), 0);
    const totalKb       = Math.round((totalBytes / 1024) * 100) / 100;
    const topLanguages  = detectTopLanguages(items);
    const architecture  = detectArchitecture(items);
    return { architecture, topLanguages, totalFiles, totalFolders, totalKb };
  }, [items]);

  const maxCount = summary.topLanguages[0]?.[1] ?? 1;
  const archStyle = ARCH_BADGES[summary.architecture] || ARCH_BADGES.Custom;

  return (
    <section style={{ fontFamily: "'Inter', ui-sans-serif, system-ui, sans-serif" }}>
      {/* Stat grid */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4,1fr)', gap: '10px', marginBottom: '20px' }}>
        {STAT_CONFIGS.map(({ key, label, icon, grad, border, color }) => (
          <div
            key={key}
            style={{
              background:   grad,
              border:       `1px solid ${border}`,
              borderRadius: '12px',
              padding:      '12px',
            }}
          >
            <p style={{ fontSize: '18px', marginBottom: '4px' }}>{icon}</p>
            <p style={{ fontSize: '18px', fontWeight: '700', color, lineHeight: '1.1', marginBottom: '2px' }}>
              {summary[key]}
            </p>
            <p style={{ fontSize: '10px', fontWeight: '500', color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.06em' }}>
              {label}
            </p>
          </div>
        ))}
      </div>

      {/* Architecture detail */}
      <div
        style={{
          display: 'flex', alignItems: 'center', gap: '10px',
          padding: '12px 14px', marginBottom: '20px',
          background: 'rgba(255,255,255,0.03)', borderRadius: '12px',
          border: '1px solid rgba(255,255,255,0.06)',
        }}
      >
        <span style={{ fontSize: '20px' }}>🏗️</span>
        <div>
          <p style={{ fontSize: '10px', color: '#475569', fontWeight: '500', textTransform: 'uppercase', letterSpacing: '0.06em' }}>Detected Architecture</p>
          <span
            style={{
              display: 'inline-block', marginTop: '3px',
              fontSize: '12px', fontWeight: '700',
              padding: '2px 10px', borderRadius: '999px',
              color: archStyle.color, background: archStyle.bg,
              border: `1px solid ${archStyle.color}40`,
            }}
          >
            {summary.architecture}
          </span>
        </div>
      </div>

      {/* Language breakdown */}
      <div
        style={{
          background: 'rgba(255,255,255,0.03)', borderRadius: '12px',
          border: '1px solid rgba(255,255,255,0.06)', padding: '14px',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '12px' }}>
          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#6366f1" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <polyline points="16 18 22 12 16 6"/><polyline points="8 6 2 12 8 18"/>
          </svg>
          <h4 style={{ fontSize: '11px', fontWeight: '600', color: '#cbd5e1', textTransform: 'uppercase', letterSpacing: '0.08em' }}>
            Top Languages
          </h4>
        </div>

        {summary.topLanguages.length === 0 ? (
          <p style={{ fontSize: '12px', color: '#475569' }}>No files found.</p>
        ) : (
          <ul style={{ listStyle: 'none', margin: 0, padding: 0, display: 'flex', flexDirection: 'column', gap: '8px' }}>
            {summary.topLanguages.map(([lang, count], idx) => {
              const pct   = Math.max(4, Math.round((count / maxCount) * 100));
              const color = LANG_COLORS[lang] || '#6b7280';
              const delay = `${idx * 0.08}s`;
              return (
                <li key={lang} style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                  {/* Dot */}
                  <span style={{
                    width: '8px', height: '8px', borderRadius: '50%',
                    background: color, flexShrink: 0,
                    boxShadow: `0 0 6px ${color}80`,
                  }} />
                  {/* Name */}
                  <span style={{
                    width: '38px', fontSize: '11px', fontWeight: '600',
                    color: '#e2e8f0', fontFamily: "'JetBrains Mono', monospace",
                    textTransform: 'uppercase', flexShrink: 0,
                  }}>
                    {lang}
                  </span>
                  {/* Bar */}
                  <div style={{
                    flex: 1, height: '5px', borderRadius: '999px',
                    background: 'rgba(255,255,255,0.06)',
                  }}>
                    <div
                      className="rl-bar"
                      style={{
                        '--rl-bar-width': `${pct}%`,
                        width: `${pct}%`,
                        background: `linear-gradient(90deg, ${color}cc, ${color})`,
                        animationDelay: delay,
                      }}
                    />
                  </div>
                  {/* Count */}
                  <span style={{
                    fontSize: '11px', color: '#64748b', flexShrink: 0,
                    width: '52px', textAlign: 'right', fontFamily: "'JetBrains Mono', monospace",
                  }}>
                    {count} file{count !== 1 ? 's' : ''}
                  </span>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </section>
  );
}
