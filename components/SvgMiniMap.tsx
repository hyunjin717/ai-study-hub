'use client'

import { useEffect, useState } from 'react'
import { usePathname } from 'next/navigation'
import Link from 'next/link'
import { loadProgress } from '@/lib/progress'
import type { CurriculumNode, DomainInfo } from '@/lib/load-content'

interface SvgMiniMapProps {
  nodes: CurriculumNode[]
  domains: DomainInfo[]
}

export function SvgMiniMap({ nodes, domains }: SvgMiniMapProps) {
  const pathname = usePathname()
  const [completed, setCompleted] = useState<string[]>([])

  useEffect(() => {
    const state = loadProgress()
    setCompleted(state.completed)
  }, [pathname])

  const topics = nodes.filter((n) => n.type === 'topic')

  return (
    <nav className="py-4 px-3 text-sm">
      <h3 className="font-semibold text-xs uppercase tracking-widest px-2 mb-4" style={{ color: 'var(--muted)' }}>
        학습 지도
      </h3>
      {domains.map((domain) => {
        const domainTopics = topics.filter((t) => t.domain === domain.id)
        const completedCount = domainTopics.filter((t) => completed.includes(t.id)).length
        const progress = domainTopics.length > 0 ? completedCount / domainTopics.length : 0
        const isDomainActive = domainTopics.some(
          (t) => t.slug && pathname === `/week/${t.week}/${t.slug}`
        )

        return (
          <div key={domain.id} className="mb-4">
            <div
              className="flex items-center gap-2.5 px-2 py-2 rounded-lg transition-colors"
              style={{
                background: isDomainActive ? 'var(--accent-light)' : 'transparent',
              }}
            >
              <span
                className="w-2.5 h-2.5 rounded-full shrink-0"
                style={{ backgroundColor: domain.color }}
              />
              <span
                className="font-medium truncate text-[13px]"
                style={{
                  color: isDomainActive ? domain.color : 'var(--foreground)',
                }}
              >
                {domain.label}
              </span>
              {progress > 0 && (
                <span className="ml-auto text-[11px] font-medium" style={{ color: 'var(--muted)' }}>
                  {Math.round(progress * 100)}%
                </span>
              )}
            </div>
            <div
              className="ml-5 mt-0.5 space-y-px border-l-2 pl-3"
              style={{ borderColor: isDomainActive ? domain.color : 'var(--border)' }}
            >
              {domainTopics.filter((t) => t.slug).map((topic) => {
                const isActive = pathname === `/week/${topic.week}/${topic.slug}`
                const isDone = completed.includes(topic.id)
                return (
                  <Link
                    key={topic.id}
                    href={`/week/${topic.week}/${topic.slug}`}
                    className="flex items-center gap-1.5 text-[13px] py-1.5 px-2 rounded-md transition-colors min-h-[36px]"
                    style={{
                      background: isActive ? 'var(--accent-light)' : 'transparent',
                      color: isActive ? domain.color : isDone ? 'var(--success)' : 'var(--muted)',
                      fontWeight: isActive ? 600 : 400,
                    }}
                  >
                    {isDone && <span className="text-[11px]">✓</span>}
                    <span className="truncate">{topic.label}</span>
                    <span
                      className="ml-auto shrink-0 text-[9px] font-semibold px-1 py-0.5 rounded"
                      style={{ background: 'var(--surface-hover)', color: 'var(--muted)' }}
                    >
                      W{topic.week}
                    </span>
                  </Link>
                )
              })}
            </div>
            {/* Progress bar */}
            <div className="ml-5 pl-3 mt-1">
              <div className="h-1 rounded-full overflow-hidden" style={{ background: 'var(--border)' }}>
                <div
                  className="h-full rounded-full transition-all duration-500"
                  style={{
                    width: `${progress * 100}%`,
                    backgroundColor: domain.color,
                  }}
                />
              </div>
            </div>
          </div>
        )
      })}
    </nav>
  )
}
