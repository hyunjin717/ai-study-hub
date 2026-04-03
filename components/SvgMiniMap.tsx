'use client'

import { useEffect, useState } from 'react'
import { usePathname } from 'next/navigation'
import Link from 'next/link'
import { loadProgress } from '@/lib/progress'
import type { CurriculumNode } from '@/lib/load-content'

interface SvgMiniMapProps {
  nodes: CurriculumNode[]
}

const WEEK_COLORS = [
  '#3b82f6', '#8b5cf6', '#ec4899', '#f97316', '#22c55e', '#eab308',
]

export function SvgMiniMap({ nodes }: SvgMiniMapProps) {
  const pathname = usePathname()
  const [completed, setCompleted] = useState<string[]>([])

  useEffect(() => {
    const state = loadProgress()
    setCompleted(state.completed)
  }, [pathname])

  const weeks = nodes.filter((n) => n.type === 'week')
  const topics = nodes.filter((n) => n.type === 'topic')

  return (
    <nav className="py-4 px-3 text-sm">
      <h3 className="font-semibold text-xs uppercase tracking-widest px-2 mb-4" style={{ color: 'var(--muted)' }}>
        커리큘럼
      </h3>
      {weeks.map((week, wi) => {
        const weekTopics = topics.filter((t) => t.week === week.week)
        const completedCount = weekTopics.filter((t) => completed.includes(t.id)).length
        const progress = weekTopics.length > 0 ? completedCount / weekTopics.length : 0
        const isWeekActive = pathname.startsWith(`/week/${week.week}`)

        return (
          <div key={week.id} className="mb-4">
            <Link
              href={`/week/${week.week}`}
              className="flex items-center gap-2.5 px-2 py-2 rounded-lg transition-colors"
              style={{
                background: isWeekActive ? 'var(--accent-light)' : 'transparent',
                color: isWeekActive ? 'var(--accent)' : 'var(--foreground)',
              }}
            >
              <span
                className="w-2.5 h-2.5 rounded-full shrink-0"
                style={{ backgroundColor: WEEK_COLORS[wi] }}
              />
              <span className="font-medium truncate text-[13px]">{week.label}</span>
              {progress > 0 && (
                <span className="ml-auto text-[11px] font-medium" style={{ color: 'var(--muted)' }}>
                  {Math.round(progress * 100)}%
                </span>
              )}
            </Link>
            <div className="ml-5 mt-0.5 space-y-px border-l-2 pl-3" style={{ borderColor: isWeekActive ? WEEK_COLORS[wi] : 'var(--border)' }}>
              {weekTopics.filter((t) => t.slug).map((topic) => {
                const isActive = pathname === `/week/${topic.week}/${topic.slug}`
                const isDone = completed.includes(topic.id)
                return (
                  <Link
                    key={topic.id}
                    href={`/week/${topic.week}/${topic.slug}`}
                    className="flex items-center gap-1.5 text-[13px] py-1.5 px-2 rounded-md transition-colors min-h-[36px]"
                    style={{
                      background: isActive ? 'var(--accent-light)' : 'transparent',
                      color: isActive ? 'var(--accent)' : isDone ? 'var(--success)' : 'var(--muted)',
                      fontWeight: isActive ? 600 : 400,
                    }}
                  >
                    {isDone && <span className="text-[11px]">✓</span>}
                    <span className="truncate">{topic.label}</span>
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
                    backgroundColor: WEEK_COLORS[wi],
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
