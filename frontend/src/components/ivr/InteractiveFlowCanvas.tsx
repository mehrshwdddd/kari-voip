import React, { useMemo } from 'react'
import {
  ReactFlow,
  Background,
  Controls,
  type Node,
  type Edge,
  type NodeMouseHandler,
} from '@xyflow/react'
import '@xyflow/react/dist/style.css'

export interface FlowGraphNode {
  id: string
  type?: string
  position?: { x: number; y: number }
  data?: { title?: string; label?: string; intent?: string; prompt?: string }
}

export interface FlowGraphEdge {
  id: string
  source: string
  target: string
  label?: string
}

interface InteractiveFlowCanvasProps {
  nodes: FlowGraphNode[]
  edges: FlowGraphEdge[]
  selectedNodeId?: string | null
  onSelectNode?: (nodeId: string) => void
}

export const InteractiveFlowCanvas: React.FC<InteractiveFlowCanvasProps> = ({
  nodes,
  edges,
  selectedNodeId,
  onSelectNode,
}) => {
  const rfNodes = useMemo<Node[]>(
    () =>
      nodes.map((n, index) => ({
        id: n.id,
        position: n.position ?? { x: (index % 3) * 230 + 40, y: Math.floor(index / 3) * 130 + 30 },
        data: {
          label: n.data?.title || n.data?.label || n.id,
        },
        style: {
          borderRadius: '14px',
          padding: '10px 14px',
          fontSize: '12px',
          fontWeight: 700,
          direction: 'rtl',
          border: selectedNodeId === n.id ? '2px solid #059669' : '1px solid #cbd5e1',
          background: selectedNodeId === n.id ? '#ecfdf5' : '#ffffff',
          color: '#0f172a',
          boxShadow: '0 4px 12px rgba(15, 23, 42, 0.06)',
        },
      })),
    [nodes, selectedNodeId]
  )

  const rfEdges = useMemo<Edge[]>(
    () =>
      edges.map((e) => ({
        id: e.id,
        source: e.source,
        target: e.target,
        label: e.label,
        animated: true,
        style: { stroke: '#059669', strokeWidth: 2 },
      })),
    [edges]
  )

  const handleNodeClick: NodeMouseHandler = (_event, node) => {
    onSelectNode?.(node.id)
  }

  return (
    <div className="h-[340px] w-full overflow-hidden rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950" dir="ltr">
      <ReactFlow
        nodes={rfNodes}
        edges={rfEdges}
        onNodeClick={handleNodeClick}
        fitView
        proOptions={{ hideAttribution: true }}
      >
        <Background gap={18} size={1} />
        <Controls showInteractive={false} />
      </ReactFlow>
    </div>
  )
}
