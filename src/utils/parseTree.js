/**
 * Converts a flat list of GitHub tree items into a nested node structure.
 * @param {Array<{path: string, type: 'blob'|'tree'}>} items
 * @returns {{name: string, path: string, type: 'tree'|'blob', children: Record<string, any>}}
 */
export function parseTree(items) {
  const root = {
    name: 'root',
    path: '',
    type: 'tree',
    children: {},
  };

  items.forEach((item) => {
    const parts = item.path.split('/');
    let current = root;

    parts.forEach((part, index) => {
      if (!current.children[part]) {
        current.children[part] = {
          name: part,
          path: parts.slice(0, index + 1).join('/'),
          type: index === parts.length - 1 ? item.type : 'tree',
          children: {},
        };
      }

      current = current.children[part];
    });
  });

  return root;
}
