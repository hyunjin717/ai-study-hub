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
  'rgb(59, 130, 246)',   // blue
  'rgb(168, 85, 247)',   // purple
  'rgb(236, 72, 153)',   // pink
  'rgb(249, 115, 22)',   // orange
  'rgb(34, 197, 94)',    // green
  'rgb(234, 179, 8)',    // yellow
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
    <nav className="w-56 p-3 text-sm">
      <h3 className="font-bold text-xs uppercase tracking-wider text-gray-400 mb-3">커리큘럼</h3>
      {weeks.map((week, wi) => {
        const weekTopics = topics.filter((t) => t.week === week.week)
        const completedCount = weekTopics.filter((t) => completed.includes(t.id)).length
        const progress = weekTopics.length > 0 ? completedCount / weekTopics.length : 0

        return (
          <div key={week.id} className="mb-3">
            <Link
              href={`/week/${week.week}`}
              className="flex items-center gap-2 font-medium text-gray-700 dark:text-gray-200 hover:text-blue-500 transition-colors"
            >
              <span
                className="w-2 h-2 rounded-full flex-shrink-0"
                style={{ backgroundColor: WEEK_COLORS[wi] }}
              />
              <span className="truncate">{week.label}</span>
              {progress > 0 && (
                <span className="ml-auto text-xs text-gray-400">
                  {Math.round(progress * 100)}%
                </span>
              )}
            </Link>
            <div className="ml-4 mt-1 space-y-0.5">
              {weekTopics.filter((t) => t.slug).map((topic) => {
                const isActive = pathname === `/week/${topic.week}/${topic.slug}`
                const isDone = completed.includes(topic.id)
                return (
                  <Link
                    key={topic.id}
                    href={`/week/${topic.week}/${topic.slug}`}
                    className={`block text-xs py-0.5 px-1.5 rounded transition-colors truncate ${
                      isActive
                        ? 'bg-blue-100 dark:bg-blue-900 text-blue-700 dark:text-blue-200 font-medium'
                        : isDone
                          ? 'text-green-600 dark:text-green-400'
                          : 'text-gray-500 hover:text-gray-700 dark:hover:text-gray-300'
                    }`}
                  >
                    {isDone && '✓ '}{topic.label}
                  </Link>
                )
              })}
            </div>
            {/* Progress bar */}
            <div className="ml-4 mt-1 h-1 bg-gray-200 dark:bg-gray-700 rounded-full overflow-hidden">
              <div
                className="h-full rounded-full transition-all duration-300"
                style={{
                  width: `${progress * 100}%`,
                  backgroundColor: WEEK_COLORS[wi],
                }}
              />
            </div>
          </div>
        )
      })}
    </nav>
  )
}
