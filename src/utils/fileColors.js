export const FILE_COLORS = {
  js: '#F59E0B',
  jsx: '#F59E0B',
  ts: '#3B82F6',
  tsx: '#3B82F6',
  css: '#06B6D4',
  scss: '#06B6D4',
  html: '#F97316',
  json: '#8B5CF6',
  md: '#10B981',
  folder: '#6B7280',
};

/**
 * Returns a color for a file or folder node.
 * @param {string} name
 * @param {'blob'|'tree'} type
 * @returns {string}
 */
export function getNodeColor(name, type) {
  if (type === 'tree') {
    return FILE_COLORS.folder;
  }

  const segments = name.split('.');
  if (segments.length < 2) {
    return '#9CA3AF';
  }

  const ext = segments.pop().toLowerCase();
  return FILE_COLORS[ext] || '#9CA3AF';
}
