'use client'

import Link from 'next/link'
import type { CurriculumNode, DomainInfo, ConceptBridge } from '@/lib/load-content'

interface ConceptBridgeCardsProps {
  bridges: ConceptBridge[]
  nodes: CurriculumNode[]
  domains: DomainInfo[]
}

export function ConceptBridgeCards({ bridges, nodes, domains }: ConceptBridgeCardsProps) {
  const topicMap = Object.fromEntries(nodes.filter(n => n.type === 'topic').map(n => [n.id, n]))
  const colorMap = Object.fromEntries(domains.map(d => [d.id, d.color]))
  const domainLabelMap = Object.fromEntries(domains.map(d => [d.id, d.label]))

  const crossDomainBridges = bridges.filter(b => {
    const src = topicMap[b.source]
    const tgt = topicMap[b.target]
    return src && tgt && src.domain !== tgt.domain
  })

  return (
    <div className="mt-6">
      <div className="flex items-center justify-between mb-3">
        <div>
          <h2 className="text-base font-bold" style={{ color: 'var(--foreground)' }}>
            도메인을 잇는 개념 다리
          </h2>
          <p className="text-xs mt-0.5" style={{ color: 'var(--muted)' }}>
            한 도메인에서 배운 개념이 다른 도메인으로 이어지는 핵심 연결
          </p>
        </div>
        <Link
          href="/map"
          className="text-xs font-semibold px-3 py-1.5 rounded-lg transition-colors hover:opacity-80"
          style={{ background: 'var(--accent)', color: 'white' }}
        >
          전체 지도 보기 →
        </Link>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
        {crossDomainBridges.map((b, i) => {
          const src = topicMap[b.source]
          const tgt = topicMap[b.target]
          const srcColor = colorMap[src?.domain || '']
          const tgtColor = colorMap[tgt?.domain || '']

          return (
            <div
              key={i}
              className="rounded-xl border p-3 transition-shadow hover:shadow-md"
              style={{ background: 'var(--surface)', borderColor: 'var(--border)' }}
            >
              <div className="flex items-center gap-1 text-[10px] mb-2">
                <span className="px-1.5 py-0.5 rounded-full font-semibold"
                  style={{ background: `color-mix(in srgb, ${srcColor} 15%, transparent)`, color: srcColor }}>
                  {domainLabelMap[src?.domain || '']}
                </span>
                <svg width="16" height="8" viewBox="0 0 16 8" className="shrink-0">
                  <path d="M0 4 L12 4 M9 1 L14 4 L9 7" stroke="var(--muted)" strokeWidth="1.2" fill="none" />
                </svg>
                <span className="px-1.5 py-0.5 rounded-full font-semibold"
                  style={{ background: `color-mix(in srgb, ${tgtColor} 15%, transparent)`, color: tgtColor }}>
                  {domainLabelMap[tgt?.domain || '']}
                </span>
              </div>
              <p className="text-sm font-bold mb-0.5" style={{ color: 'var(--foreground)' }}>
                {b.concept}
              </p>
              <p className="text-xs leading-relaxed" style={{ color: 'var(--muted)' }}>
                {b.how}
              </p>
              <div className="flex items-center gap-1 mt-2 text-[10px]" style={{ color: 'var(--muted)' }}>
                <span className="font-medium">{src?.label}</span>
                <span>→</span>
                <span className="font-medium">{tgt?.label}</span>
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
