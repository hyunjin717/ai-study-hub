'use client'

import { useCallback, useEffect, useMemo, useState, memo, type CSSProperties } from 'react'
import { useRouter } from 'next/navigation'
import {
  ReactFlow,
  Background,
  Controls,
  Handle,
  Position,
  Panel,
  type Node,
  type Edge,
  type NodeProps,
  MarkerType,
} from 'reactflow'
import 'reactflow/dist/style.css'
import { loadProgress } from '@/lib/progress'
import type { CurriculumNode, DomainInfo, ConceptBridge } from '@/lib/load-content'

/* ═══════════════════════════════════════════════════════════
   Props
   ═══════════════════════════════════════════════════════════ */

interface ConceptMapProps {
  graphNodes: CurriculumNode[]
  graphEdges: { source: string; target: string }[]
  domains: DomainInfo[]
  conceptBridges: ConceptBridge[]
}

/* ═══════════════════════════════════════════════════════════
   Layout constants
   ═══════════════════════════════════════════════════════════ */

const COLS = 3
const NODE_W = 176
const NODE_H = 52
const H_GAP = 12
const V_GAP = 12
const PAD_X = 18
const PAD_Y = 12
const HEADER_H = 48
const STAGE_GAP = 64
const SIDE_GAP = 24

const HANDLE_STYLE: CSSProperties = { opacity: 0, width: 4, height: 4, minWidth: 0, minHeight: 0 }
const PRO = { hideAttribution: true }
const FIT = { padding: 0.08, maxZoom: 1.2 }

/* ═══════════════════════════════════════════════════════════
   Custom node — Topic
   ═══════════════════════════════════════════════════════════ */

const TopicNode = memo(({ data }: NodeProps) => (
  <div
    className={`cmap-node${data.isDone ? ' done' : ''}${data.isCurrent ? ' current' : ''}${data.dimmed ? ' dimmed' : ''}`}
    style={{ '--node-color': data.color } as CSSProperties}
  >
    <Handle type="target" position={Position.Top} id="top" style={HANDLE_STYLE} />
    <Handle type="target" position={Position.Left} id="left" style={HANDLE_STYLE} />
    <span className="cmap-week">W{data.week}</span>
    <span className="cmap-label">{data.label}</span>
    {data.isOptional && <span className="cmap-opt" title="선택 토픽">✦</span>}
    {data.isDone && <span className="cmap-check">✓</span>}
    {data.isCurrent && <span className="cmap-play">▶</span>}
    <Handle type="source" position={Position.Bottom} id="bottom" style={HANDLE_STYLE} />
    <Handle type="source" position={Position.Right} id="right" style={HANDLE_STYLE} />
  </div>
))
TopicNode.displayName = 'TopicNode'

/* ═══════════════════════════════════════════════════════════
   Custom node — Domain label
   ═══════════════════════════════════════════════════════════ */

const DomainLabel = memo(({ data }: NodeProps) => (
  <div style={{ pointerEvents: 'none' }}>
    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
      <span style={{ fontSize: 18 }}>{data.icon}</span>
      <span style={{ fontSize: 15, fontWeight: 700, color: data.color }}>{data.label}</span>
    </div>
    <p style={{ fontSize: 11, color: 'var(--muted)', marginTop: 2 }}>{data.subtitle}</p>
  </div>
))
DomainLabel.displayName = 'DomainLabel'

const nodeTypes = { topic: TopicNode, domainLabel: DomainLabel }

/* ═══════════════════════════════════════════════════════════
   Layout computation — top-down flow
   Stage 1: ML 기초 (centered)
   Stage 2: 신경망 원리 (centered)
   Stage 3: Vision AI (left) | NLP & Transformer (right)
   ═══════════════════════════════════════════════════════════ */

function domainDims(count: number) {
  const rows = Math.max(1, Math.ceil(count / COLS))
  const cols = Math.min(count, COLS)
  return {
    w: PAD_X * 2 + cols * NODE_W + Math.max(0, cols - 1) * H_GAP,
    h: HEADER_H + PAD_Y + rows * NODE_H + Math.max(0, rows - 1) * V_GAP + PAD_Y,
  }
}

function computeLayout(topics: CurriculumNode[], domains: DomainInfo[], showOptional: boolean) {
  const domainTopics = new Map<string, CurriculumNode[]>()
  for (const d of domains) {
    const dt = topics
      .filter(t => t.domain === d.id && (showOptional || t.required !== false))
      .sort((a, b) => {
        if (a.required !== false && b.required === false) return -1
        if (a.required === false && b.required !== false) return 1
        return 0
      })
    domainTopics.set(d.id, dt)
  }

  const dims = new Map<string, { w: number; h: number }>()
  for (const d of domains) dims.set(d.id, domainDims(domainTopics.get(d.id)?.length ?? 0))

  const ml = dims.get('ml-fundamentals')!
  const nn = dims.get('neural-networks')!
  const vi = dims.get('vision-ai')!
  const nlp = dims.get('nlp-transformer')!

  const s3w = vi.w + SIDE_GAP + nlp.w
  const canvasW = Math.max(s3w, ml.w, nn.w)
  const s3offset = (canvasW - s3w) / 2

  const bounds: Record<string, { x: number; y: number; w: number; h: number }> = {
    'ml-fundamentals': { x: (canvasW - ml.w) / 2, y: 0, ...ml },
    'neural-networks': { x: (canvasW - nn.w) / 2, y: ml.h + STAGE_GAP, ...nn },
    'vision-ai': { x: s3offset, y: ml.h + STAGE_GAP + nn.h + STAGE_GAP, ...vi },
    'nlp-transformer': { x: s3offset + vi.w + SIDE_GAP, y: ml.h + STAGE_GAP + nn.h + STAGE_GAP, ...nlp },
  }

  const positions: Record<string, { x: number; y: number }> = {}
  for (const d of domains) {
    const dt = domainTopics.get(d.id) || []
    dt.forEach((t, i) => {
      positions[t.id] = {
        x: PAD_X + (i % COLS) * (NODE_W + H_GAP),
        y: HEADER_H + PAD_Y + Math.floor(i / COLS) * (NODE_H + V_GAP),
      }
    })
  }

  return { positions, bounds, domainTopics }
}

/* ═══════════════════════════════════════════════════════════
   Build ReactFlow nodes
   ═══════════════════════════════════════════════════════════ */

function buildNodes(
  domains: DomainInfo[],
  domainTopics: Map<string, CurriculumNode[]>,
  positions: Record<string, { x: number; y: number }>,
  bounds: Record<string, { x: number; y: number; w: number; h: number }>,
  completed: string[],
  current: string | null,
  connected: Set<string> | null,
): Node[] {
  const nodes: Node[] = []
  const colorMap = new Map(domains.map(d => [d.id, d.color]))

  for (const d of domains) {
    const b = bounds[d.id]
    if (!b) continue

    nodes.push({
      id: `domain-${d.id}`,
      type: 'group',
      position: { x: b.x, y: b.y },
      data: {},
      style: {
        width: b.w,
        height: b.h,
        background: 'var(--surface)',
        borderLeft: `3px solid ${d.color}`,
        borderTop: '1px solid var(--border)',
        borderRight: '1px solid var(--border)',
        borderBottom: '1px solid var(--border)',
        borderRadius: '12px',
      },
    })

    nodes.push({
      id: `label-${d.id}`,
      type: 'domainLabel',
      position: { x: PAD_X, y: 8 },
      parentId: `domain-${d.id}`,
      extent: 'parent' as const,
      draggable: false,
      selectable: false,
      data: { icon: d.icon, label: d.label, subtitle: d.subtitle, color: d.color },
      style: { background: 'transparent', border: 'none', boxShadow: 'none', padding: 0 },
    })

    for (const t of domainTopics.get(d.id) || []) {
      const pos = positions[t.id]
      if (!pos) continue
      const isDone = completed.includes(t.id)
      const isCurrent = current === t.id
      const color = colorMap.get(t.domain || '') || '#6b7280'
      const isOptional = t.required === false
      const dimmed = connected !== null && !connected.has(t.id)

      nodes.push({
        id: t.id,
        type: 'topic',
        position: pos,
        parentId: `domain-${t.domain}`,
        extent: 'parent' as const,
        data: {
          label: isOptional ? t.label.replace(/^\[선택\]\s*/, '') : t.label,
          week: t.week,
          color,
          isDone,
          isCurrent,
          isOptional,
          dimmed,
        },
        style: { width: NODE_W, height: NODE_H },
      })
    }
  }

  return nodes
}

/* ═══════════════════════════════════════════════════════════
   Build edges — concept bridges only (no internal edges)
   ═══════════════════════════════════════════════════════════ */

function buildEdges(
  bridges: ConceptBridge[],
  topics: CurriculumNode[],
  domains: DomainInfo[],
  positions: Record<string, { x: number; y: number }>,
  bounds: Record<string, { x: number; y: number; w: number; h: number }>,
  highlightedBridges: Set<number> | null,
): Edge[] {
  const topicMap = new Map(topics.map(t => [t.id, t]))
  const colorMap = new Map(domains.map(d => [d.id, d.color]))
  const edges: Edge[] = []

  bridges.forEach((bridge, idx) => {
    const src = topicMap.get(bridge.source)
    const tgt = topicMap.get(bridge.target)
    if (!src || !tgt) return

    const srcB = bounds[src.domain || '']
    const tgtB = bounds[tgt.domain || '']
    const srcP = positions[src.id]
    const tgtP = positions[tgt.id]
    if (!srcB || !tgtB || !srcP || !tgtP) return

    const isActive = highlightedBridges === null || highlightedBridges.has(idx)
    const dimmed = highlightedBridges !== null && !highlightedBridges.has(idx)
    const color = colorMap.get(src.domain || '') || '#6b7280'

    const dx = (tgtB.x + tgtP.x) - (srcB.x + srcP.x)
    const dy = (tgtB.y + tgtP.y) - (srcB.y + srcP.y)
    let sh = 'bottom'
    let th = 'top'
    if (Math.abs(dy) < NODE_H * 2 && Math.abs(dx) > NODE_W) {
      sh = dx > 0 ? 'right' : 'left'
      th = dx > 0 ? 'left' : 'right'
    }

    edges.push({
      id: `b-${bridge.source}-${bridge.target}`,
      source: bridge.source,
      target: bridge.target,
      sourceHandle: sh,
      targetHandle: th,
      type: 'smoothstep',
      label: (isActive && highlightedBridges !== null) ? bridge.concept : undefined,
      labelStyle: { fontSize: 10.5, fontWeight: 600, fill: 'var(--foreground)' },
      labelBgStyle: { fill: 'var(--surface)', fillOpacity: 0.92 },
      labelBgPadding: [6, 3] as [number, number],
      labelBgBorderRadius: 6,
      style: {
        stroke: isActive ? color : 'var(--border)',
        strokeWidth: isActive && highlightedBridges !== null ? 2.5 : 1.5,
        strokeDasharray: isActive && highlightedBridges !== null ? undefined : '6 4',
        opacity: dimmed ? 0.1 : 1,
        transition: 'stroke 0.2s, stroke-width 0.2s, opacity 0.2s',
      },
      markerEnd: {
        type: MarkerType.ArrowClosed,
        color: isActive ? color : 'var(--border)',
        width: 10,
        height: 10,
      },
    })
  })

  return edges
}

/* ═══════════════════════════════════════════════════════════
   Main component
   ═══════════════════════════════════════════════════════════ */

export function ConceptMap({ graphNodes, domains, conceptBridges }: ConceptMapProps) {
  const router = useRouter()
  const [completed, setCompleted] = useState<string[]>([])
  const [currentTopic, setCurrentTopic] = useState<string | null>(null)
  const [showOptional, setShowOptional] = useState(true)
  const [hoveredNodeId, setHoveredNodeId] = useState<string | null>(null)
  const [hoveredBridgeIdx, setHoveredBridgeIdx] = useState<number | null>(null)

  useEffect(() => {
    const s = loadProgress()
    setCompleted(s.completed)
    setCurrentTopic(s.current)
  }, [])

  const topics = useMemo(() => graphNodes.filter(n => n.type === 'topic'), [graphNodes])

  const { positions, bounds, domainTopics } = useMemo(
    () => computeLayout(topics, domains, showOptional),
    [topics, domains, showOptional],
  )

  const { connectedNodes, highlightedBridges } = useMemo(() => {
    if (hoveredNodeId) {
      const cn = new Set([hoveredNodeId])
      const hb = new Set<number>()
      conceptBridges.forEach((b, i) => {
        if (b.source === hoveredNodeId || b.target === hoveredNodeId) {
          cn.add(b.source)
          cn.add(b.target)
          hb.add(i)
        }
      })
      return { connectedNodes: cn, highlightedBridges: hb }
    }
    if (hoveredBridgeIdx !== null) {
      const b = conceptBridges[hoveredBridgeIdx]
      if (b) {
        return {
          connectedNodes: new Set([b.source, b.target]),
          highlightedBridges: new Set([hoveredBridgeIdx]),
        }
      }
    }
    return { connectedNodes: null, highlightedBridges: null }
  }, [hoveredNodeId, hoveredBridgeIdx, conceptBridges])

  const flowNodes = useMemo(
    () => buildNodes(domains, domainTopics, positions, bounds, completed, currentTopic, connectedNodes),
    [domains, domainTopics, positions, bounds, completed, currentTopic, connectedNodes],
  )

  const flowEdges = useMemo(
    () => buildEdges(conceptBridges, topics, domains, positions, bounds, highlightedBridges),
    [conceptBridges, topics, domains, positions, bounds, highlightedBridges],
  )

  const noop = useCallback(() => {}, [])

  const onNodeClick = useCallback((_: React.MouseEvent, node: Node) => {
    const t = topics.find(n => n.id === node.id)
    if (t?.slug) router.push(`/week/${t.week}/${t.slug}`)
  }, [topics, router])

  const onNodeMouseEnter = useCallback((_: React.MouseEvent, node: Node) => {
    if (node.type === 'topic') {
      setHoveredBridgeIdx(null)
      setHoveredNodeId(node.id)
    }
  }, [])

  const onNodeMouseLeave = useCallback(() => {
    setHoveredNodeId(null)
  }, [])

  const visibleTopics = useMemo(
    () => topics.filter(t => showOptional || t.required !== false),
    [topics, showOptional],
  )
  const completedCount = visibleTopics.filter(t => completed.includes(t.id)).length
  const currentData = topics.find(t => t.id === currentTopic)
  const currentDomain = domains.find(d => d.id === currentData?.domain)

  return (
    <div>
      {/* ─── Desktop ─── */}
      <div className="hidden md:block space-y-4">
        {/* Context bar */}
        <div
          className="flex items-center gap-4 p-3 rounded-xl"
          style={{ background: 'var(--surface)', border: '1px solid var(--border)' }}
        >
          <div className="flex items-center gap-2 min-w-0">
            {currentData ? (
              <>
                <span className="text-sm" style={{ color: 'var(--muted)' }}>현재 학습:</span>
                <span className="text-sm font-semibold" style={{ color: currentDomain?.color }}>
                  {currentData.label}
                </span>
                <span
                  className="text-xs px-1.5 py-0.5 rounded"
                  style={{ background: 'var(--surface-hover)', color: 'var(--muted)' }}
                >
                  W{currentData.week}
                </span>
              </>
            ) : (
              <span className="text-sm" style={{ color: 'var(--muted)' }}>
                토픽을 클릭하면 학습 페이지로 이동합니다
              </span>
            )}
          </div>
          <div className="ml-auto flex items-center gap-3 shrink-0">
            <div
              className="w-24 h-1.5 rounded-full overflow-hidden"
              style={{ background: 'var(--surface-hover)' }}
            >
              <div
                className="h-full rounded-full transition-all duration-500"
                style={{
                  width: `${visibleTopics.length ? (completedCount / visibleTopics.length) * 100 : 0}%`,
                  background: 'linear-gradient(90deg, #3b82f6, #8b5cf6, #ec4899, #22c55e)',
                }}
              />
            </div>
            <span className="text-xs font-semibold" style={{ color: 'var(--muted)' }}>
              {completedCount}/{visibleTopics.length}
            </span>
          </div>
        </div>

        {/* Map */}
        <div
          key={String(showOptional)}
          className="w-full rounded-xl border overflow-hidden"
          style={{ height: '680px', background: 'var(--background)', borderColor: 'var(--border)' }}
        >
          <ReactFlow
            nodes={flowNodes}
            edges={flowEdges}
            onNodesChange={noop}
            onEdgesChange={noop}
            onNodeClick={onNodeClick}
            onNodeMouseEnter={onNodeMouseEnter}
            onNodeMouseLeave={onNodeMouseLeave}
            fitView
            fitViewOptions={FIT}
            nodesDraggable={false}
            nodesConnectable={false}
            nodeTypes={nodeTypes}
            proOptions={PRO}
            minZoom={0.4}
            maxZoom={1.5}
          >
            <Background color="var(--border)" gap={32} size={0.5} />
            <Controls showInteractive={false} />
            <Panel position="top-right">
              <div
                className="flex items-center gap-2 text-[11px] px-2.5 py-1.5 rounded-lg"
                style={{ background: 'var(--surface)', border: '1px solid var(--border)' }}
              >
                <label className="flex items-center gap-1 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={showOptional}
                    onChange={e => setShowOptional(e.target.checked)}
                    className="w-3 h-3 rounded accent-blue-500"
                  />
                  <span style={{ color: 'var(--muted)' }}>선택 토픽</span>
                </label>
              </div>
            </Panel>
          </ReactFlow>
        </div>

        {/* Bridge cards */}
        <div>
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-base font-bold" style={{ color: 'var(--foreground)' }}>
              개념 다리
            </h3>
            <p className="text-xs" style={{ color: 'var(--muted)' }}>
              카드에 마우스를 올리면 지도에서 연결이 강조됩니다
            </p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {conceptBridges.map((b, i) => {
              const src = topics.find(t => t.id === b.source)
              const tgt = topics.find(t => t.id === b.target)
              const srcD = domains.find(d => d.id === src?.domain)
              const tgtD = domains.find(d => d.id === tgt?.domain)
              const isLit = highlightedBridges?.has(i) ?? false

              return (
                <div
                  key={i}
                  className={`cmap-bridge-card${isLit ? ' highlighted' : ''}`}
                  onMouseEnter={() => { setHoveredNodeId(null); setHoveredBridgeIdx(i) }}
                  onMouseLeave={() => setHoveredBridgeIdx(null)}
                >
                  <div className="flex items-center gap-1.5 text-xs mb-1.5 flex-wrap">
                    <span
                      className="cmap-bridge-badge"
                      style={{ '--badge-color': srcD?.color } as CSSProperties}
                    >
                      {src?.label}
                    </span>
                    <span style={{ color: 'var(--muted)' }}>→</span>
                    <span
                      className="cmap-bridge-badge"
                      style={{ '--badge-color': tgtD?.color } as CSSProperties}
                    >
                      {tgt?.label}
                    </span>
                  </div>
                  <p className="text-sm font-semibold" style={{ color: 'var(--foreground)' }}>
                    {b.concept}
                  </p>
                  <p className="text-xs mt-1 leading-relaxed" style={{ color: 'var(--muted)' }}>
                    {b.how}
                  </p>
                </div>
              )
            })}
          </div>
        </div>
      </div>

      {/* ─── Mobile ─── */}
      <div className="md:hidden space-y-3">
        <div
          className="flex items-center gap-3 p-3 rounded-xl"
          style={{ background: 'var(--surface)', border: '1px solid var(--border)' }}
        >
          <span className="text-sm" style={{ color: 'var(--muted)' }}>진행률</span>
          <div
            className="flex-1 h-1.5 rounded-full overflow-hidden"
            style={{ background: 'var(--surface-hover)' }}
          >
            <div
              className="h-full rounded-full"
              style={{
                width: `${visibleTopics.length ? (completedCount / visibleTopics.length) * 100 : 0}%`,
                background: 'linear-gradient(90deg, #3b82f6, #8b5cf6, #ec4899, #22c55e)',
              }}
            />
          </div>
          <span className="text-xs font-semibold" style={{ color: 'var(--muted)' }}>
            {completedCount}/{visibleTopics.length}
          </span>
        </div>

        <p
          className="text-xs font-semibold uppercase tracking-wider"
          style={{ color: 'var(--muted)' }}
        >
          도메인 간 개념 연결
        </p>

        {conceptBridges.map((b, i) => {
          const src = topics.find(t => t.id === b.source)
          const tgt = topics.find(t => t.id === b.target)
          const srcD = domains.find(d => d.id === src?.domain)
          const tgtD = domains.find(d => d.id === tgt?.domain)

          return (
            <div
              key={i}
              className="rounded-xl border p-3"
              style={{ background: 'var(--surface)', borderColor: 'var(--border)' }}
            >
              <div className="flex items-center gap-1.5 text-xs mb-1.5 flex-wrap">
                <span
                  className="cmap-bridge-badge"
                  style={{ '--badge-color': srcD?.color } as CSSProperties}
                >
                  {src?.label}
                </span>
                <span style={{ color: 'var(--muted)' }}>→</span>
                <span
                  className="cmap-bridge-badge"
                  style={{ '--badge-color': tgtD?.color } as CSSProperties}
                >
                  {tgt?.label}
                </span>
              </div>
              <p className="text-sm font-semibold" style={{ color: 'var(--foreground)' }}>
                {b.concept}
              </p>
              <p className="text-xs mt-0.5" style={{ color: 'var(--muted)' }}>{b.how}</p>
            </div>
          )
        })}
      </div>
    </div>
  )
}
