'use client'

import { useState, useEffect, useRef } from 'react'
import 'katex/dist/katex.min.css'
import { renderKaTeXInElement } from '@/lib/render-katex'
import { SourceCardDesktop, SourceCardMobile } from '@/components/SourceCard'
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

  const grouped: Record<string, QAEntry[]> = {}
  for (const q of questions) {
    const t = q.type || 'other'
    if (!grouped[t]) grouped[t] = []
    grouped[t].push(q)
  }

  let globalOffset = 0
  const typeOrder = Object.keys(grouped)

  return (
    <div>
      {typeOrder.map((type) => {
        const items = grouped[type]
        const label = TYPE_LABELS[type] || type
        const sectionOffset = typeOrder
          .slice(0, typeOrder.indexOf(type))
          .reduce((sum, t) => sum + grouped[t].length, 0)
        return (
          <div key={type} className="mb-4">
            <h3 className="text-sm font-semibold text-gray-500 dark:text-gray-400 mb-2">
              {label}
            </h3>
            <div className="space-y-2">
              {items.map((q, i) => {
                const idx = sectionOffset + i
                const isOpen = openIndex === idx
                return (
                  <QAItem
                    key={idx}
                    question={q}
                    isOpen={isOpen}
                    onToggle={() => setOpenIndex(isOpen ? null : idx)}
                  />
                )
              })}
            </div>
          </div>
        )
      })}
    </div>
  )
}

function QAItem({
  question: q,
  isOpen,
  onToggle,
}: {
  question: QAEntry
  isOpen: boolean
  onToggle: () => void
}) {
  const questionRef = useRef<HTMLSpanElement>(null)
  const answerRef = useRef<HTMLDivElement>(null)
  const insightRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    renderKaTeXInElement(questionRef.current)
  }, [])

  useEffect(() => {
    if (isOpen) {
      renderKaTeXInElement(answerRef.current)
      renderKaTeXInElement(insightRef.current)
    }
  }, [isOpen])

  const hasRefs = q.section_refs && q.section_refs.length > 0

  return (
    <div className="border border-gray-200 dark:border-gray-700 rounded-lg overflow-hidden">
      <button
        onClick={onToggle}
        className="w-full text-left p-3 flex items-start gap-2 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors"
      >
        <span className="text-gray-400 mt-0.5">{isOpen ? '▾' : '▸'}</span>
        <span ref={questionRef} className="text-sm font-medium text-gray-800 dark:text-gray-200">
          {q.question}
        </span>
        <span
          className={`ml-auto text-xs px-1.5 py-0.5 rounded flex-shrink-0 ${
            q.difficulty === 'basic'
              ? 'bg-green-100 text-green-700'
              : q.difficulty === 'intermediate'
                ? 'bg-yellow-100 text-yellow-700'
                : 'bg-red-100 text-red-700'
          }`}
        >
          {q.difficulty}
        </span>
      </button>
      {isOpen && (
        <div className="border-t border-gray-100 dark:border-gray-800">
          <div className={`flex gap-4 px-3 pb-3 pt-2 ${hasRefs ? 'items-start' : ''}`}>
            <div className="flex-1 min-w-0">
              <div
                ref={answerRef}
                className="text-sm text-gray-600 dark:text-gray-300 whitespace-pre-line"
              >
                {q.answer}
              </div>
              {q.key_insight && (
                <div
                  ref={insightRef}
                  className="mt-2 p-2 rounded text-xs font-medium"
                  style={{
                    background: 'color-mix(in srgb, var(--accent) 10%, transparent)',
                    color: 'var(--accent)',
                  }}
                >
                  💡 {q.key_insight}
                </div>
              )}
              {q.sources && q.sources.length > 0 && (
                <div className="mt-2 text-xs text-gray-400">
                  출처: {q.sources.join(', ')}
                </div>
              )}
              {/* Mobile source refs */}
              {hasRefs && (
                <div className="md:hidden">
                  <SourceCardMobile refs={q.section_refs!} />
                </div>
              )}
            </div>
            {/* Desktop source card */}
            {hasRefs && (
              <div className="hidden md:block">
                <SourceCardDesktop refs={q.section_refs!} />
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
