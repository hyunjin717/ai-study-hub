'use client'

import { useState } from 'react'
import Link from 'next/link'
import type { CurriculumNode, ConceptBridge, DomainInfo } from '@/lib/load-content'

interface Props {
  currentWeek: number
  nodes: CurriculumNode[]
  conceptBridges: ConceptBridge[]
  domains: DomainInfo[]
}

export function WeekConnectionMap({ currentWeek, nodes, conceptBridges, domains }: Props) {
  const [hovered, setHovered] = useState<number | null>(null)

  const topicMap = new Map(
    nodes.filter(n => n.type === 'topic').map(n => [n.id, n])
  )
  const weekMap = new Map(
    nodes.filter(n => n.type === 'week').map(n => [n.week, n])
  )
  const domainColorForWeek = (week: number) =>
    domains.find(d => d.weeks.includes(week))?.color || '#71717a'

  const incoming = conceptBridges.filter(b => {
    const src = topicMap.get(b.source)
    const tgt = topicMap.get(b.target)
    return tgt?.week === currentWeek && src && src.week !== currentWeek
  })
  const outgoing = conceptBridges.filter(b => {
    const src = topicMap.get(b.source)
    const tgt = topicMap.get(b.target)
    return src?.week === currentWeek && tgt && tgt.week !== currentWeek
  })

  const bridges = [...incoming, ...outgoing]
  if (bridges.length === 0) return null

  const connectedWeeks = new Set<number>()
  incoming.forEach(b => connectedWeeks.add(topicMap.get(b.source)!.week))
  outgoing.forEach(b => connectedWeeks.add(topicMap.get(b.target)!.week))

  const W = 660
  const H = 150
  const CY = 75
  const nodeX = (w: number) => 55 + (w - 1) * 110

  const curvePath = (from: number, to: number, above: boolean, idx: number) => {
    const x1 = nodeX(from)
    const x2 = nodeX(to)
    const dist = Math.abs(to - from)
    const mag = dist * 14 + 18 + idx * 10
    const cy = above ? CY - mag : CY + mag
    return `M${x1},${CY} Q${(x1 + x2) / 2},${cy} ${x2},${CY}`
  }

  const curColor = domainColorForWeek(currentWeek)

  return (
    <section
      className="mb-8 rounded-2xl border overflow-hidden"
      style={{ background: 'var(--surface)', borderColor: 'var(--border)' }}
    >
      {/* Header */}
      <div
        className="px-5 py-3 flex items-center justify-between"
        style={{ borderBottom: '1px solid var(--border)' }}
      >
        <div className="flex items-center gap-2">
          <span className="text-base">🔗</span>
          <h3 className="text-sm font-bold" style={{ color: 'var(--foreground)' }}>
            개념 연결 지도
          </h3>
          <span className="text-xs" style={{ color: 'var(--muted)' }}>
            {incoming.length > 0 && `선행 ${incoming.length}`}
            {incoming.length > 0 && outgoing.length > 0 && ' · '}
            {outgoing.length > 0 && `후속 ${outgoing.length}`}
          </span>
        </div>
        <Link
          href="/map"
          className="text-xs font-semibold px-3 py-1.5 rounded-lg transition-opacity hover:opacity-80"
          style={{ background: 'var(--accent)', color: 'white' }}
        >
          전체 지도 →
        </Link>
      </div>

      {/* SVG Graph */}
      <div className="px-2 pt-4 pb-2 overflow-x-auto">
        <svg
          viewBox={`0 0 ${W} ${H}`}
          className="w-full min-w-[420px]"
          style={{ maxHeight: '180px' }}
        >
          <defs>
            {[1, 2, 3, 4, 5, 6].map(w => {
              const c = domainColorForWeek(w)
              return (
                <marker
                  key={w}
                  id={`wcm-arr-${w}`}
                  markerWidth="6"
                  markerHeight="5"
                  refX="6"
                  refY="2.5"
                  orient="auto"
                >
                  <polygon points="0 0, 6 2.5, 0 5" fill={c} opacity="0.7" />
                </marker>
              )
            })}
          </defs>

          {/* Incoming curves (above) */}
          {incoming.map((b, i) => {
            const fromW = topicMap.get(b.source)!.week
            const color = domainColorForWeek(fromW)
            const active = hovered === i
            const midX = (nodeX(fromW) + nodeX(currentWeek)) / 2
            const dist = Math.abs(currentWeek - fromW)
            const labelY = CY - (dist * 14 + 18 + i * 10) / 2 - 4
            return (
              <g key={`i${i}`}>
                <path
                  d={curvePath(fromW, currentWeek, true, i)}
                  fill="none"
                  stroke={color}
                  strokeWidth={active ? 2.5 : 1.5}
                  strokeDasharray={active ? 'none' : '6 3'}
                  opacity={active ? 0.85 : 0.3}
                  markerEnd={`url(#wcm-arr-${currentWeek})`}
                  className="transition-all duration-200"
                  style={{ cursor: 'pointer' }}
                  onMouseEnter={() => setHovered(i)}
                  onMouseLeave={() => setHovered(null)}
                />
                {active && (
                  <text
                    x={midX}
                    y={labelY}
                    textAnchor="middle"
                    fill={color}
                    fontSize="9"
                    fontWeight="600"
                  >
                    {b.concept}
                  </text>
                )}
              </g>
            )
          })}

          {/* Outgoing curves (below) */}
          {outgoing.map((b, i) => {
            const toW = topicMap.get(b.target)!.week
            const color = domainColorForWeek(toW)
            const idx = incoming.length + i
            const active = hovered === idx
            const midX = (nodeX(currentWeek) + nodeX(toW)) / 2
            const dist = Math.abs(toW - currentWeek)
            const labelY = CY + (dist * 14 + 18 + i * 10) / 2 + 14
            return (
              <g key={`o${i}`}>
                <path
                  d={curvePath(currentWeek, toW, false, i)}
                  fill="none"
                  stroke={color}
                  strokeWidth={active ? 2.5 : 1.5}
                  strokeDasharray={active ? 'none' : '6 3'}
                  opacity={active ? 0.85 : 0.3}
                  markerEnd={`url(#wcm-arr-${toW})`}
                  className="transition-all duration-200"
                  style={{ cursor: 'pointer' }}
                  onMouseEnter={() => setHovered(idx)}
                  onMouseLeave={() => setHovered(null)}
                />
                {active && (
                  <text
                    x={midX}
                    y={labelY}
                    textAnchor="middle"
                    fill={color}
                    fontSize="9"
                    fontWeight="600"
                  >
                    {b.concept}
                  </text>
                )}
              </g>
            )
          })}

          {/* Week nodes */}
          {[1, 2, 3, 4, 5, 6].map(w => {
            const x = nodeX(w)
            const isCurr = w === currentWeek
            const isConn = connectedWeeks.has(w)
            const color = domainColorForWeek(w)
            const r = isCurr ? 24 : isConn ? 18 : 14
            const subtitle = weekMap.get(w)?.subtitle || ''
            const trimmed = subtitle.length > 12 ? subtitle.slice(0, 12) + '…' : subtitle

            return (
              <a key={w} href={w !== currentWeek ? `/week/${w}` : undefined}>
                <g style={{ cursor: w !== currentWeek ? 'pointer' : 'default' }}>
                  {isCurr && (
                    <circle
                      cx={x} cy={CY} r={r + 5}
                      fill="none" stroke={color} strokeWidth="1.5" opacity="0.25"
                    />
                  )}
                  <circle
                    cx={x} cy={CY} r={r}
                    fill={isCurr ? color : 'var(--surface)'}
                    stroke={isCurr || isConn ? color : 'var(--border)'}
                    strokeWidth={isCurr ? 2.5 : 1.5}
                    opacity={isCurr || isConn ? 1 : 0.3}
                  />
                  <text
                    x={x} y={CY + 1}
                    textAnchor="middle" dominantBaseline="middle"
                    fill={isCurr ? 'white' : isConn ? color : 'var(--muted)'}
                    fontSize={isCurr ? '11' : '9'}
                    fontWeight={isCurr ? '700' : '600'}
                  >
                    W{w}
                  </text>
                  {(isCurr || isConn) && (
                    <text
                      x={x} y={CY + r + 12}
                      textAnchor="middle"
                      fill={isCurr ? color : 'var(--muted)'}
                      fontSize="8"
                      fontWeight={isCurr ? '600' : '400'}
                    >
                      {trimmed}
                    </text>
                  )}
                </g>
              </a>
            )
          })}
        </svg>
      </div>

      {/* Bridge detail cards */}
      <div className="px-5 pb-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          {bridges.map((b, i) => {
            const src = topicMap.get(b.source)!
            const tgt = topicMap.get(b.target)!
            const isIn = i < incoming.length
            const otherWeek = isIn ? src.week : tgt.week
            const otherSlug = isIn ? src.slug : tgt.slug
            const srcColor = domainColorForWeek(src.week)
            const tgtColor = domainColorForWeek(tgt.week)
            const active = hovered === i

            return (
              <Link
                key={i}
                href={`/week/${otherWeek}/${otherSlug}`}
                className="p-3 rounded-xl border transition-all duration-200 hover:shadow-sm group"
                style={{
                  background: active ? 'var(--surface-hover)' : 'var(--surface)',
                  borderColor: active ? (isIn ? srcColor : tgtColor) : 'var(--border)',
                }}
                onMouseEnter={() => setHovered(i)}
                onMouseLeave={() => setHovered(null)}
              >
                {/* Direction badge */}
                <div className="flex items-center gap-1.5 mb-1.5 flex-wrap">
                  <span
                    className="text-[10px] font-bold px-1.5 py-0.5 rounded-full truncate max-w-[130px]"
                    style={{
                      background: `color-mix(in srgb, ${srcColor} 12%, transparent)`,
                      color: srcColor,
                    }}
                  >
                    W{src.week} {src.label}
                  </span>
                  <svg width="14" height="8" viewBox="0 0 14 8" className="shrink-0">
                    <path
                      d="M0 4 L10 4 M7 1 L12 4 L7 7"
                      stroke="var(--muted)" strokeWidth="1" fill="none"
                    />
                  </svg>
                  <span
                    className="text-[10px] font-bold px-1.5 py-0.5 rounded-full truncate max-w-[130px]"
                    style={{
                      background: `color-mix(in srgb, ${tgtColor} 12%, transparent)`,
                      color: tgtColor,
                    }}
                  >
                    W{tgt.week} {tgt.label}
                  </span>
                </div>
                <p className="text-xs font-bold" style={{ color: 'var(--foreground)' }}>
                  {b.concept}
                </p>
                <p className="text-[11px] leading-relaxed mt-0.5" style={{ color: 'var(--muted)' }}>
                  {b.how}
                </p>
              </Link>
            )
          })}
        </div>
      </div>
    </section>
  )
}
