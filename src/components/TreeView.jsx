import { useEffect, useMemo, useState } from 'react';
import ReactFlow, { Background, Controls, MiniMap } from 'reactflow';
import 'reactflow/dist/style.css';
import { getNodeColor } from '../utils/fileColors';

/**
 * Converts a nested tree structure into React Flow nodes and edges.
 * @param {{name: string, path: string, type: 'tree'|'blob', children: Record<string, any>}} tree
 * @param {Set<string>} expandedFolders
 * @returns {{nodes: Array<any>, edges: Array<any>}}
 */
export function treeToFlow(tree, expandedFolders) {
  const MAX_VISIBLE_NODES = 1200;
  const nodes = [];
  const edges = [];
  let row = 0;

  /**
   * Walks the tree depth-first and assigns deterministic positions.
   * @param {{name: string, path: string, type: 'tree'|'blob', children: Record<string, any>}} node
   * @param {string | null} parentId
   * @param {number} depth
   */
  function walk(node, parentId, depth) {
    if (nodes.length >= MAX_VISIBLE_NODES) {
      return;
    }

    const id = node.path || 'root';
    const isFolder = node.type === 'tree';
    const color = getNodeColor(node.name, node.type);
    const x = depth * 280;
    const y = row * 60;
    row += 1;

    nodes.push({
      id,
      position: { x, y },
      data: {
        label: node.name || 'root',
        path: node.path || '',
        type: node.type,
        isExpanded: id === 'root' || expandedFolders.has(id),
      },
      style: {
        background: color,
        color: '#fff',
        borderRadius: 8,
        padding: '6px 14px',
        fontSize: 11,
        fontFamily: 'ui-monospace, monospace',
        minWidth: 110,
        maxWidth: 200,
        border: '1.5px solid rgba(255,255,255,0.15)',
        cursor: 'pointer',
        boxShadow: '0 2px 6px rgba(0,0,0,0.18)',
        whiteSpace: 'nowrap',
        overflow: 'hidden',
        textOverflow: 'ellipsis',
      },
    });

    if (parentId) {
      edges.push({
        id: `${parentId}-${id}`,
        source: parentId,
        target: id,
        type: 'smoothstep',
        style: { stroke: '#94A3B8', strokeWidth: 1.5 },
        animated: false,
      });
    }

    if (!isFolder) {
      return;
    }

    const children = Object.values(node.children || {}).sort((a, b) => {
      if (a.type !== b.type) {
        return a.type === 'tree' ? -1 : 1;
      }
      return a.name.localeCompare(b.name);
    });

    if (id !== 'root' && !expandedFolders.has(id)) {
      return;
    }

    children.forEach((child) => walk(child, id, depth + 1));
  }

  walk(tree, null, 0);
  const wasClamped = nodes.length >= MAX_VISIBLE_NODES;
  return { nodes, edges, wasClamped };
}

/**
 * Renders an interactive repository tree graph.
 * @param {{tree: any, onFileClick: (path: string) => void}} props
 * @returns {JSX.Element}
 */
export default function TreeView({ tree, onFileClick }) {
  const [expandedFolders, setExpandedFolders] = useState(() => new Set(['root']));

  useEffect(() => {
    setExpandedFolders(new Set(['root']));
  }, [tree]);

  const { nodes, edges, wasClamped } = useMemo(() => treeToFlow(tree, expandedFolders), [tree, expandedFolders]);

  /**
   * Handles folder expand/collapse and file click events.
   * @param {unknown} _
   * @param {{id: string, data: {type: 'tree'|'blob', path: string}}} node
   */
  function handleNodeClick(_, node) {
    if (node.data.type === 'blob') {
      onFileClick(node.data.path);
      return;
    }

    if (node.id === 'root') {
      return;
    }

    setExpandedFolders((prev) => {
      const next = new Set(prev);
      if (next.has(node.id)) {
        next.delete(node.id);
      } else {
        next.add(node.id);
      }
      return next;
    });
  }

  return (
    <div
      aria-label="Repository file tree"
      className="h-[72vh] w-full rounded-lg border border-slate-200 bg-slate-900"
      role="region"
    >
      {wasClamped ? (
        <div className="px-3 py-2 text-xs text-amber-700">Large tree detected. Showing the first 1200 visible nodes.</div>
      ) : null}
      <ReactFlow
        attributionPosition="bottom-right"
        edges={edges}
        fitView
        fitViewOptions={{ padding: 0.3 }}
        maxZoom={2}
        minZoom={0.08}
        nodes={nodes}
        onNodeClick={handleNodeClick}
      >
        <Controls />
        <MiniMap />
        <Background color="#E2E8F0" gap={16} />
      </ReactFlow>
      <div className="flex flex-wrap gap-3 border-t border-slate-700 bg-slate-800 px-3 py-2 text-[10px] text-slate-300">
        <span className="mr-1 font-semibold text-slate-400">Legend:</span>
        {[
          { color: '#F59E0B', label: 'JS / JSX' },
          { color: '#3B82F6', label: 'TS / TSX' },
          { color: '#06B6D4', label: 'CSS / SCSS' },
          { color: '#F97316', label: 'HTML' },
          { color: '#8B5CF6', label: 'JSON' },
          { color: '#10B981', label: 'Markdown' },
          { color: '#6B7280', label: 'Folder' },
          { color: '#9CA3AF', label: 'Other' },
        ].map(({ color, label }) => (
          <span className="flex items-center gap-1" key={label}>
            <span className="inline-block h-2.5 w-2.5 rounded-sm" style={{ background: color }} />
            {label}
          </span>
        ))}
      </div>
    </div>
  );
}
