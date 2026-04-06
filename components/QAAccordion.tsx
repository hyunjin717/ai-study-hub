'use client'

import { useState } from 'react'
import type { QAEntry } from '@/lib/load-content'

interface QAAccordionProps {
  questions: QAEntry[]
}

export function QAAccordion({ questions }: QAAccordionProps) {
  const [openIndex, setOpenIndex] = useState<number | null>(null)

  const TYPE_LABELS: Record<string, string> = {
    professor: '교수님 예상 질문',
    student: '학생 예상 질문',
    why: 'WHY — 왜 이것이 필요한가',
    mechanism: 'MECHANISM — 어떻게 작동하는가',
    tradeoff: 'TRADEOFF — A vs B 비교',
    connection: 'CONNECTION — 개념 간 관계',
    counterfactual: 'COUNTERFACTUAL — 만약 ~가 없다면',
  }

  // Group questions by type
  const grouped: Record<string, QAEntry[]> = {}
  for (const q of questions) {
    const t = q.type || 'other'
    if (!grouped[t]) grouped[t] = []
    grouped[t].push(q)
  }

  let offset = 0

  function renderSection(title: string, items: QAEntry[], sectionOffset: number) {
    if (items.length === 0) return null
    return (
      <div className="mb-4">
        <h3 className="text-sm font-semibold text-gray-500 dark:text-gray-400 mb-2">{title}</h3>
        <div className="space-y-2">
          {items.map((q, i) => {
            const idx = sectionOffset + i
            const isOpen = openIndex === idx
            return (
              <div
                key={idx}
                className="border border-gray-200 dark:border-gray-700 rounded-lg overflow-hidden"
              >
                <button
                  onClick={() => setOpenIndex(isOpen ? null : idx)}
                  className="w-full text-left p-3 flex items-start gap-2 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors"
                >
                  <span className="text-gray-400 mt-0.5">{isOpen ? '▾' : '▸'}</span>
                  <span className="text-sm font-medium text-gray-800 dark:text-gray-200">
                    {q.question}
                  </span>
                  <span className={`ml-auto text-xs px-1.5 py-0.5 rounded flex-shrink-0 ${
                    q.difficulty === 'basic' ? 'bg-green-100 text-green-700' :
                    q.difficulty === 'intermediate' ? 'bg-yellow-100 text-yellow-700' :
                    'bg-red-100 text-red-700'
                  }`}>
                    {q.difficulty}
                  </span>
                </button>
                {isOpen && (
                  <div className="px-3 pb-3 text-sm text-gray-600 dark:text-gray-300 border-t border-gray-100 dark:border-gray-800 pt-2 whitespace-pre-line">
                    {q.answer}
                    {q.key_insight && (
                      <div className="mt-2 p-2 rounded text-xs font-medium" style={{ background: 'color-mix(in srgb, var(--accent) 10%, transparent)', color: 'var(--accent)' }}>
                        💡 {q.key_insight}
                      </div>
                    )}
                    {q.sources && q.sources.length > 0 && (
                      <div className="mt-2 text-xs text-gray-400">
                        출처: {q.sources.join(', ')}
                      </div>
                    )}
                  </div>
                )}
              </div>
            )
          })}
        </div>
      </div>
    )
  }

  const typeOrder = Object.keys(grouped)

  return (
    <div>
      {typeOrder.map((type) => {
        const items = grouped[type]
        const label = TYPE_LABELS[type] || type
        const sectionOffset = typeOrder.slice(0, typeOrder.indexOf(type)).reduce((sum, t) => sum + grouped[t].length, 0)
        return (
          <div key={type}>
            {renderSection(label, items, sectionOffset)}
          </div>
        )
      })}
    </div>
  )
}
