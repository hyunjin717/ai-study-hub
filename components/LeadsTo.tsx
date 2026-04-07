import Link from 'next/link'
import type { ContextAnchor, CurriculumNode } from '@/lib/load-content'

interface Props {
  anchors: ContextAnchor[]
  currentTopicId: string
  nodes: CurriculumNode[]
}

const DOMAIN_META: Record<string, { label: string; color: string }> = {
  'ml-fundamentals': { label: 'ML 기초', color: '#3b82f6' },
  'neural-networks': { label: 'Neural Networks', color: '#8b5cf6' },
  'vision-ai': { label: 'Vision AI', color: '#ec4899' },
  'nlp-transformer': { label: 'NLP/Transformer', color: '#22c55e' },
}

export function LeadsTo({ anchors, currentTopicId, nodes }: Props) {
  // Find leads-to anchors where current topic is source
  const leadsTo = anchors.filter(
    a => a.source.topic === currentTopicId && a.direction === 'leads-to'
  )

  if (leadsTo.length === 0) return null

  // Deduplicate by target topic
  const seen = new Set<string>()
  const unique = leadsTo.filter(a => {
    if (seen.has(a.target.topic)) return false
    seen.add(a.target.topic)
    return true
  })

  return (
    <div className="mt-12 pt-6 border-t" style={{ borderColor: 'var(--border)' }}>
      <h3 className="text-[13px] font-semibold mb-4 uppercase tracking-wide" style={{ color: 'var(--muted)' }}>
        → 이 개념이 쓰이는 곳
      </h3>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {unique.map(anchor => {
          const targetNode = nodes.find(n => n.id === anchor.target.topic)
          if (!targetNode || !targetNode.slug) return null
          const domain = DOMAIN_META[targetNode.domain || 'ml-fundamentals']

          const targetSection = anchor.target.section
          const hash = targetSection ? `#${targetSection}` : ''

          return (
            <Link
              key={anchor.id}
              href={`/week/${targetNode.week}/${targetNode.slug}${hash}`}
              className="block rounded-xl border p-4 transition-colors"
              style={{
                background: 'var(--surface)',
                borderColor: 'var(--border)',
              }}
            >
              <div className="text-[11px] font-semibold mb-1" style={{ color: domain.color }}>
                W{targetNode.week} · {domain.label}
              </div>
              <div className="text-[15px] font-semibold mb-1.5" style={{ color: 'var(--foreground)' }}>
                {targetNode.label}
              </div>
              <div className="text-[13px] leading-relaxed" style={{ color: 'var(--muted)' }}>
                {anchor.bridge}
              </div>
            </Link>
          )
        })}
      </div>
    </div>
  )
}
