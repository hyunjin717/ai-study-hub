'use client'

import { useState, useRef } from 'react'

interface TermProps {
  id: string
  children: React.ReactNode
  glossary?: Array<{
    id: string
    term: string
    definition: string
    weeks: number[]
    related?: string[]
  }>
}

export function Term({ id, children, glossary = [] }: TermProps) {
  const [show, setShow] = useState(false)
  const ref = useRef<HTMLSpanElement>(null)

  const entry = glossary.find((g) => g.id === id)

  return (
    <span className="relative inline-block">
      <span
        ref={ref}
        tabIndex={0}
        role="button"
        aria-describedby={show && entry ? `term-tooltip-${id}` : undefined}
        className="border-b border-dashed border-blue-400 cursor-help text-blue-700 dark:text-blue-300"
        onMouseEnter={() => setShow(true)}
        onMouseLeave={() => setShow(false)}
        onFocus={() => setShow(true)}
        onBlur={() => setShow(false)}
      >
        {children}
      </span>
      {show && entry && (
        <span id={`term-tooltip-${id}`} role="tooltip" className="absolute z-50 bottom-full left-1/2 -translate-x-1/2 mb-2 w-72 p-3 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg shadow-lg text-sm">
          <span className="font-semibold block mb-1">{entry.term}</span>
          <span className="text-gray-600 dark:text-gray-300 block mb-1">{entry.definition}</span>
          {entry.weeks.length > 0 && (
            <span className="text-xs text-gray-400">
              {entry.weeks.map((w) => `${w}주차`).join(', ')}에서 사용
            </span>
          )}
        </span>
      )}
      {show && !entry && (
        <span className="absolute z-50 bottom-full left-1/2 -translate-x-1/2 mb-2 p-2 bg-red-50 dark:bg-red-900 border border-red-200 rounded text-xs text-red-600">
          용어 &quot;{id}&quot; 를 찾을 수 없습니다
        </span>
      )}
    </span>
  )
}
