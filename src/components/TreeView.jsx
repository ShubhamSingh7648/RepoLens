import { useEffect, useMemo, useState } from 'react';
import ReactFlow, { Background, Controls, MiniMap } from 'reactflow';
import 'reactflow/dist/style.css';
import { getNodeColor } from '../utils/fileColors';

/**
 * Converts a nested tree structure into React Flow nodes and edges.
 */
export function treeToFlow(tree, expandedFolders) {
  const MAX_VISIBLE_NODES = 1200;
  const nodes = [];
  const edges = [];
  let row = 0;

  function walk(node, parentId, depth) {
    if (nodes.length >= MAX_VISIBLE_NODES) return;

    const id       = node.path || 'root';
    const isFolder = node.type === 'tree';
    const color    = getNodeColor(node.name, node.type);
    const x        = depth * 280;
    const y        = row * 60;
    row += 1;

    nodes.push({
      id,
      position: { x, y },
      data: {
        label:      node.name || 'root',
        path:       node.path || '',
        type:       node.type,
        isExpanded: id === 'root' || expandedFolders.has(id),
      },
      style: {
        background:    color,
        color:         '#fff',
        borderRadius:  '999px',
        padding:       '5px 14px',
        fontSize:      11,
        fontFamily:    "'JetBrains Mono', ui-monospace, monospace",
        minWidth:      110,
        maxWidth:      200,
        border:        '1.5px solid rgba(255,255,255,0.18)',
        cursor:        'pointer',
        boxShadow:     `0 0 12px ${color}50, 0 2px 6px rgba(0,0,0,0.3)`,
        whiteSpace:    'nowrap',
        overflow:      'hidden',
        textOverflow:  'ellipsis',
        letterSpacing: '0.01em',
        fontWeight:    isFolder ? '600' : '400',
      },
    });

    if (parentId) {
      edges.push({
        id:       `${parentId}-${id}`,
        source:   parentId,
        target:   id,
        type:     'smoothstep',
        style:    { stroke: 'rgba(99,102,241,0.35)', strokeWidth: 1.5 },
        animated: false,
      });
    }

    if (!isFolder) return;

    const children = Object.values(node.children || {}).sort((a, b) => {
      if (a.type !== b.type) return a.type === 'tree' ? -1 : 1;
      return a.name.localeCompare(b.name);
    });

    if (id !== 'root' && !expandedFolders.has(id)) return;
    children.forEach((child) => walk(child, id, depth + 1));
  }

  walk(tree, null, 0);
  const wasClamped = nodes.length >= MAX_VISIBLE_NODES;
  return { nodes, edges, wasClamped };
}

const LEGEND_ITEMS = [
  { color: '#F59E0B', label: 'JS / JSX' },
  { color: '#3B82F6', label: 'TS / TSX' },
  { color: '#06B6D4', label: 'CSS / SCSS' },
  { color: '#F97316', label: 'HTML' },
  { color: '#8B5CF6', label: 'JSON' },
  { color: '#10B981', label: 'Markdown' },
  { color: '#6B7280', label: 'Folder' },
  { color: '#4B5563', label: 'Other' },
];

/**
 * Renders an interactive repository tree graph.
 * @param {{tree: any, onFileClick: (path: string) => void}} props
 * @returns {JSX.Element}
 */
export default function TreeView({ tree, onFileClick }) {
  const [expandedFolders, setExpandedFolders] = useState(() => new Set(['root']));

  useEffect(() => { setExpandedFolders(new Set(['root'])); }, [tree]);

  const { nodes, edges, wasClamped } = useMemo(() => treeToFlow(tree, expandedFolders), [tree, expandedFolders]);

  function handleNodeClick(_, node) {
    if (node.data.type === 'blob') { onFileClick(node.data.path); return; }
    if (node.id === 'root') return;
    setExpandedFolders((prev) => {
      const next = new Set(prev);
      if (next.has(node.id)) next.delete(node.id);
      else next.add(node.id);
      return next;
    });
  }

  return (
    <div
      aria-label="Repository file tree"
      role="region"
      style={{
        height:       '70vh',
        width:        '100%',
        borderRadius: '14px',
        overflow:     'hidden',
        border:       '1px solid rgba(255,255,255,0.07)',
        display:      'flex',
        flexDirection: 'column',
      }}
    >
      {wasClamped && (
        <div style={{
          padding:    '6px 14px',
          fontSize:   '11px',
          background: 'rgba(245,158,11,0.09)',
          color:      '#fcd34d',
          borderBottom: '1px solid rgba(245,158,11,0.15)',
          flexShrink: 0,
        }}>
          ⚠️ Large repo — showing first 1,200 nodes.
        </div>
      )}

      <div style={{ flex: 1, position: 'relative' }}>
        <ReactFlow
          attributionPosition="bottom-right"
          edges={edges}
          fitView
          fitViewOptions={{ padding: 0.3 }}
          maxZoom={2}
          minZoom={0.08}
          nodes={nodes}
          onNodeClick={handleNodeClick}
          style={{ background: '#080910' }}
        >
          <Controls />
          <MiniMap
            nodeColor={(n) => n.style?.background || '#334155'}
            nodeStrokeWidth={0}
            maskColor="rgba(8,9,16,0.7)"
          />
          <Background color="rgba(99,102,241,0.08)" gap={20} size={1} />
        </ReactFlow>
      </div>

      {/* Legend */}
      <div style={{
        display:      'flex',
        flexWrap:     'wrap',
        gap:          '10px',
        padding:      '8px 14px',
        borderTop:    '1px solid rgba(255,255,255,0.06)',
        background:   'rgba(8,9,16,0.9)',
        flexShrink:   0,
        alignItems:   'center',
      }}>
        <span style={{ fontSize: '10px', fontWeight: '600', color: '#475569', textTransform: 'uppercase', letterSpacing: '0.06em' }}>
          Legend
        </span>
        {LEGEND_ITEMS.map(({ color, label }) => (
          <span key={label} style={{ display: 'flex', alignItems: 'center', gap: '5px', fontSize: '10px', color: '#64748b' }}>
            <span style={{
              width: '8px', height: '8px', borderRadius: '50%',
              background:  color, flexShrink: 0,
              boxShadow:   `0 0 5px ${color}80`,
            }} />
            {label}
          </span>
        ))}
      </div>
    </div>
  );
}
