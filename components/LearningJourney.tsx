'use client'

import Link from 'next/link'
import type { CurriculumNode, ContextAnchor } from '@/lib/load-content'

interface Props {
  path: CurriculumNode[]
  currentTopicId: string
  anchors: ContextAnchor[]
  domains: Array<{ id: string; color: string }>
}

const DOMAIN_COLORS: Record<string, { bg: string; text: string; activeBg: string }> = {
  'ml-fundamentals': { bg: '#eff6ff', text: '#2563eb', activeBg: '#3b82f6' },
  'neural-networks': { bg: '#f5f3ff', text: '#7c3aed', activeBg: '#8b5cf6' },
  'vision-ai': { bg: '#fdf2f8', text: '#db2777', activeBg: '#ec4899' },
  'nlp-transformer': { bg: '#f0fdf4', text: '#16a34a', activeBg: '#22c55e' },
}

export function LearningJourney({ path, currentTopicId, anchors }: Props) {

  if (path.length <= 1) {
    return (
      <div className="flex items-center gap-2 mb-6">
        <span className="text-[11px] font-semibold uppercase tracking-wide" style={{ color: 'var(--muted)' }}>
          시작점
        </span>
        <span
          className="text-xs font-medium px-2.5 py-1 rounded-md text-white"
          style={{ background: DOMAIN_COLORS[path[0]?.domain || 'ml-fundamentals'].activeBg }}
        >
          {path[0]?.label}
        </span>
      </div>
    )
  }

  // Get bridge summary for current topic (builds-on direction)
  const buildsOnAnchor = anchors.find(a =>
    a.source.topic === currentTopicId && a.direction === 'builds-on'
  )

  // Get leads-to topics
  const leadsToAnchors = anchors.filter(a =>
    (a.source.topic === currentTopicId && a.direction === 'leads-to') ||
    (a.target.topic === currentTopicId && a.direction === 'leads-to' && a.source.topic !== currentTopicId)
  )

  // Truncate path if > 5 nodes
  const displayPath = path.length > 5
    ? [path[0], path[1], null, path[path.length - 2], path[path.length - 1]]
    : path

  return (
    <div className="mb-7">
      {/* Layer 1: Path timeline (always visible) */}
      <div className="flex items-center gap-1.5 flex-wrap">
        <span className="text-[11px] font-semibold uppercase tracking-wide mr-1" style={{ color: 'var(--muted)' }}>
          학습 여정
        </span>
        {displayPath.map((node, i) => {
          if (node === null) {
            return <span key="ellipsis" className="text-xs" style={{ color: 'var(--muted)' }}>···</span>
          }
          const isCurrent = node.id === currentTopicId
          const colors = DOMAIN_COLORS[node.domain || 'ml-fundamentals']
          return (
            <span key={node.id} className="flex items-center gap-1.5">
              {i > 0 && displayPath[i - 1] !== null && (
                <span className="text-xs" style={{ color: 'var(--border)' }}>→</span>
              )}
              {isCurrent ? (
                <span
                  className="text-xs font-semibold px-2.5 py-1 rounded-md text-white"
                  style={{
                    background: colors.activeBg,
                    boxShadow: `0 0 0 2px ${colors.activeBg}33`,
                  }}
                >
                  {node.label}
                </span>
              ) : (
                <Link
                  href={`/week/${node.week}/${node.slug}`}
                  className="text-xs font-medium px-2.5 py-1 rounded-md transition-colors hover:opacity-80"
                  style={{ background: colors.bg, color: colors.text }}
                >
                  {node.label}
                </Link>
              )}
            </span>
          )
        })}
      </div>

      {/* Layer 2: Summary + leads-to (always visible) */}
      {(buildsOnAnchor || leadsToAnchors.length > 0) && (
        <div className="mt-2 pl-3 border-l-2 text-sm" style={{ borderColor: 'var(--border)', color: 'var(--muted)' }}>
          {buildsOnAnchor && (
            <p className="italic text-[13px] mb-1">"{buildsOnAnchor.bridge}"</p>
          )}
          {leadsToAnchors.length > 0 && (
            <p className="text-[12px]">
              이어지는 것 →{' '}
              {leadsToAnchors.map((a, i) => {
                const targetId = a.source.topic === currentTopicId ? a.target.topic : a.source.topic
                return (
                  <span key={a.id}>
                    {i > 0 && ', '}
                    <span style={{ color: 'var(--accent)' }}>{targetId}</span>
                  </span>
                )
              })}
            </p>
          )}
        </div>
      )}
    </div>
  )
}
