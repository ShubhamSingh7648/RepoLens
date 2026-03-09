import { useMemo } from 'react';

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
      const segments = item.path.split('.');
      const extension = segments.length > 1 ? segments.pop().toLowerCase() : 'unknown';
      counts[extension] = (counts[extension] || 0) + 1;
    });

  return Object.entries(counts)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5);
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
  if (mvcMatches >= 2) {
    return 'MVC';
  }

  if (has('routes') && (has('controllers') || has('middleware'))) {
    return 'REST API';
  }

  if (has('features') && (has('entities') || has('widgets'))) {
    return 'Feature-Sliced';
  }

  if (has('packages') || (has('apps') && has('libs'))) {
    return 'Monorepo';
  }

  if (has('components') && (has('pages') || has('hooks'))) {
    return 'Component-Based';
  }

  return 'Custom';
}

/**
 * Insights summary panel for the repository tree payload.
 * @param {{items: Array<{path: string, type: 'blob'|'tree', size?: number}>}} props
 * @returns {JSX.Element}
 */
export default function Insights({ items }) {
  const summary = useMemo(() => {
    const totalFiles = items.filter((item) => item.type === 'blob').length;
    const totalFolders = items.filter((item) => item.type === 'tree').length;
    const totalBytes = items.reduce((sum, item) => sum + (item.size || 0), 0);
    const totalKb = Math.round((totalBytes / 1024) * 100) / 100;
    const topLanguages = detectTopLanguages(items);
    const architecture = detectArchitecture(items);

    return { architecture, topLanguages, totalFiles, totalFolders, totalKb };
  }, [items]);

  return (
    <section className="rounded-md border border-slate-200 bg-white p-4">
      <h3 className="text-base font-semibold text-slate-900">Repository Insights</h3>

      <div className="mt-3 grid grid-cols-4 gap-3 text-sm">
        <StatCard label="Files" value={summary.totalFiles} />
        <StatCard label="Folders" value={summary.totalFolders} />
        <StatCard label="Size (KB)" value={summary.totalKb} />
        <StatCard label="Architecture" value={summary.architecture} />
      </div>

      <div className="mt-4">
        <h4 className="text-sm font-medium text-slate-800">Top Languages</h4>
        {summary.topLanguages.length === 0 ? (
          <p className="mt-2 text-sm text-slate-500">No files found.</p>
        ) : (
          <ul className="mt-2 space-y-1 text-sm text-slate-700">
            {summary.topLanguages.map(([language, count]) => (
              <li
                className="flex items-center justify-between rounded-lg border border-slate-100 bg-slate-50 px-3 py-2 text-sm"
                key={language}
              >
                <span className="rounded bg-slate-200 px-2 py-0.5 text-[11px] font-mono font-semibold uppercase text-slate-700">
                  {language}
                </span>
                <span className="font-semibold text-slate-500">{count} files</span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}

/**
 * Shared stat tile used by the insights summary.
 * @param {{label: string, value: string | number}} props
 * @returns {JSX.Element}
 */
function StatCard({ label, value }) {
  return (
    <div className="rounded-lg border border-slate-200 bg-gradient-to-br from-slate-50 to-slate-100 px-4 py-3">
      <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-400">{label}</p>
      <p className="mt-1 text-lg font-bold text-slate-900">{value}</p>
    </div>
  );
}
