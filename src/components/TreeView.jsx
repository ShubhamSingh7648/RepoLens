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
    const y = row * 72;
    row += 1;

    nodes.push({
      id,
      position: { x: depth * 260, y },
      data: {
        label: node.name || 'root',
        path: node.path || '',
        type: node.type,
        isExpanded: id === 'root' || expandedFolders.has(id),
      },
      style: {
        background: color,
        color: '#fff',
        borderRadius: 10,
        padding: '8px 12px',
        fontSize: 12,
        minWidth: 90,
        border: 'none',
        cursor: 'pointer',
      },
    });

    if (parentId) {
      edges.push({
        id: `${parentId}-${id}`,
        source: parentId,
        target: id,
        style: { stroke: '#94A3B8', strokeWidth: 1.5 },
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
    <div className="h-[68vh] w-full rounded-lg border border-slate-200">
      {wasClamped ? (
        <div className="px-3 py-2 text-xs text-amber-700">Large tree detected. Showing the first 1200 visible nodes.</div>
      ) : null}
      <ReactFlow
        attributionPosition="bottom-right"
        edges={edges}
        fitView
        maxZoom={2}
        minZoom={0.1}
        nodes={nodes}
        onNodeClick={handleNodeClick}
      >
        <Controls />
        <MiniMap />
        <Background color="#E2E8F0" gap={16} />
      </ReactFlow>
    </div>
  );
}
