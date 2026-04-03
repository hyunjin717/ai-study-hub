'use client'

import { useCallback, useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import {
  ReactFlow,
  Background,
  Controls,
  useNodesState,
  useEdgesState,
  type Node,
  type Edge,
  type NodeMouseHandler,
  MarkerType,
} from 'reactflow'
import 'reactflow/dist/style.css'
import { loadProgress } from '@/lib/progress'
import type { CurriculumNode, CurriculumEdge } from '@/lib/load-content'

interface CurriculumMapProps {
  graphNodes: CurriculumNode[]
  graphEdges: CurriculumEdge[]
}

const WEEK_COLORS = [
  '#3b82f6', '#a855f7', '#ec4899', '#f97316', '#22c55e', '#eab308',
]

const PRO_OPTIONS = { hideAttribution: true }
const FIT_VIEW_OPTIONS = { padding: 0.2 }

function buildNodes(graphNodes: CurriculumNode[], completed: string[], current: string | null): Node[] {
  const nodes: Node[] = []
  const weekXStart = 80
  const weekSpacing = 280

  graphNodes.forEach((gn) => {
    if (gn.type === 'week') {
      const wi = gn.week - 1
      nodes.push({
        id: gn.id,
        type: 'default',
        position: { x: weekXStart + wi * weekSpacing, y: 0 },
        data: { label: `${gn.label}\n${gn.subtitle || ''}` },
        style: {
          background: WEEK_COLORS[wi],
          color: 'white',
          border: 'none',
          borderRadius: '12px',
          padding: '12px 16px',
          fontSize: '13px',
          fontWeight: 700,
          width: 180,
          textAlign: 'center' as const,
        },
      })
    } else {
      const wi = gn.week - 1
      const weekTopics = graphNodes.filter((n) => n.type === 'topic' && n.week === gn.week)
      const ti = weekTopics.indexOf(gn)
      const isDone = completed.includes(gn.id)
      const isCurrent = current === gn.id

      nodes.push({
        id: gn.id,
        type: 'default',
        position: { x: weekXStart + wi * weekSpacing, y: 80 + ti * 70 },
        data: { label: gn.label },
        style: {
          background: isDone
            ? '#dcfce7'
            : isCurrent
              ? '#dbeafe'
              : '#f9fafb',
          border: isCurrent
            ? `2px solid ${WEEK_COLORS[wi]}`
            : isDone
              ? '2px solid #22c55e'
              : '1px solid #e5e7eb',
          borderRadius: '8px',
          padding: '8px 12px',
          fontSize: '12px',
          width: 180,
          cursor: 'pointer',
          textAlign: 'center' as const,
        },
      })
    }
  })

  return nodes
}

function buildEdges(graphEdges: CurriculumEdge[]): Edge[] {
  return graphEdges.map((ge, i) => ({
    id: `e-${i}`,
    source: ge.source,
    target: ge.target,
    animated: false,
    style: { stroke: '#d1d5db', strokeWidth: 1.5 },
    markerEnd: { type: MarkerType.ArrowClosed, color: '#d1d5db', width: 12, height: 12 },
  }))
}

export function CurriculumMap({ graphNodes, graphEdges }: CurriculumMapProps) {
  const router = useRouter()
  const [completed, setCompleted] = useState<string[]>([])
  const [currentTopic, setCurrentTopic] = useState<string | null>(null)

  useEffect(() => {
    const state = loadProgress()
    setCompleted(state.completed)
    setCurrentTopic(state.current)
  }, [])

  const [nodes, setNodes, onNodesChange] = useNodesState(
    buildNodes(graphNodes, [], null),
  )
  const [edges, , onEdgesChange] = useEdgesState(buildEdges(graphEdges))

  useEffect(() => {
    setNodes(buildNodes(graphNodes, completed, currentTopic))
  }, [completed, currentTopic, graphNodes, setNodes])

  const onNodeClick: NodeMouseHandler = useCallback(
    (_, node) => {
      const gn = graphNodes.find((n) => n.id === node.id)
      if (gn?.type === 'topic' && gn.slug) {
        router.push(`/week/${gn.week}/${gn.slug}`)
      } else if (gn?.type === 'week') {
        router.push(`/week/${gn.week}`)
      }
    },
    [graphNodes, router],
  )

  return (
    <div className="w-full h-[600px] bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-700">
      <ReactFlow
        nodes={nodes}
        edges={edges}
        onNodesChange={onNodesChange}
        onEdgesChange={onEdgesChange}
        onNodeClick={onNodeClick}
        fitView
        fitViewOptions={FIT_VIEW_OPTIONS}
        nodesDraggable={false}
        nodesConnectable={false}
        proOptions={PRO_OPTIONS}
      >
        <Background color="#f0f0f0" gap={20} />
        <Controls showInteractive={false} />
      </ReactFlow>
    </div>
  )
}
