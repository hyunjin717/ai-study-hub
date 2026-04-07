'use client'

import Link from 'next/link'
import type { ContextAnchor, CurriculumNode } from '@/lib/load-content'

interface Props {
  anchor: ContextAnchor
  currentTopicId: string
  nodes: CurriculumNode[]
}

const DOMAIN_COLORS: Record<string, string> = {
  'ml-fundamentals': '#3b82f6',
  'neural-networks': '#8b5cf6',
  'vision-ai': '#ec4899',
  'nlp-transformer': '#22c55e',
}

export function MarginNote({ anchor, currentTopicId, nodes }: Props) {
  const isSource = anchor.source.topic === currentTopicId
  const otherTopicId = isSource ? anchor.target.topic : anchor.source.topic
  const otherSection = isSource ? anchor.target.section : anchor.source.section
  const otherNode = nodes.find(n => n.id === otherTopicId)
  if (!otherNode) return null

  const domainColor = DOMAIN_COLORS[otherNode.domain || 'ml-fundamentals'] || '#3b82f6'
  const directionIcon = anchor.direction === 'builds-on' ? '←' : anchor.direction === 'leads-to' ? '→' : '↔'
  const hash = otherSection ? `#${otherSection}` : ''

  return (
    <aside
      role="note"
      aria-label="관련 개념"
      className="margin-note"
      style={{ borderLeftColor: `${domainColor}80` }}
    >
      <div className="mn-from" style={{ color: domainColor }}>
        <span>{directionIcon}</span>
        <span>W{otherNode.week} {otherNode.label}</span>
      </div>
      <div className="mn-body">
        {anchor.bridge}
      </div>
      {otherNode.slug && (
        <Link
          href={`/week/${otherNode.week}/${otherNode.slug}${hash}`}
          className="mn-link"
          style={{ color: domainColor }}
        >
          {otherNode.label} →
        </Link>
      )}
    </aside>
  )
}
