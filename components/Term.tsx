'use client'

import { useState, useRef, useEffect } from 'react'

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
  const tooltipRef = useRef<HTMLSpanElement>(null)
  const [tooltipStyle, setTooltipStyle] = useState<React.CSSProperties>({})

  const entry = glossary.find((g) => g.id === id)

  useEffect(() => {
    if (show && ref.current && tooltipRef.current) {
      const triggerRect = ref.current.getBoundingClientRect()
      const tooltipWidth = 288 // w-72 = 18rem = 288px
      const viewportWidth = window.innerWidth

      // Default: center above the term
      let left = triggerRect.left + triggerRect.width / 2 - tooltipWidth / 2

      // Clamp to viewport edges with 8px padding
      if (left < 8) left = 8
      if (left + tooltipWidth > viewportWidth - 8) left = viewportWidth - tooltipWidth - 8

      setTooltipStyle({
        position: 'fixed',
        top: triggerRect.top - 8,
        left,
        width: tooltipWidth,
        transform: 'translateY(-100%)',
      })
    }
  }, [show])

  return (
    <span className="relative inline">
      <span
        ref={ref}
        tabIndex={0}
        role="button"
        aria-describedby={show && entry ? `term-tooltip-${id}` : undefined}
        className="border-b border-dashed cursor-help"
        style={{ borderColor: 'var(--accent)', color: 'var(--accent)' }}
        onMouseEnter={() => setShow(true)}
        onMouseLeave={() => setShow(false)}
        onFocus={() => setShow(true)}
        onBlur={() => setShow(false)}
      >
        {children}
      </span>
      {show && entry && (
        <span
          ref={tooltipRef}
          id={`term-tooltip-${id}`}
          role="tooltip"
          className="z-[100] p-3 rounded-xl shadow-xl text-sm pointer-events-none"
          style={{
            ...tooltipStyle,
            background: 'var(--surface)',
            border: '1px solid var(--border)',
          }}
        >
          <span className="font-semibold block mb-1" style={{ color: 'var(--foreground)' }}>{entry.term}</span>
          <span className="block mb-1.5 leading-relaxed" style={{ color: 'var(--muted)' }}>{entry.definition}</span>
          {entry.weeks.length > 0 && (
            <span className="text-xs" style={{ color: 'var(--accent)' }}>
              {entry.weeks.map((w) => `${w}주차`).join(' · ')}
            </span>
          )}
        </span>
      )}
      {show && !entry && (
        <span
          className="z-[100] p-2 rounded-lg text-xs pointer-events-none"
          style={{
            ...tooltipStyle,
            background: '#fef2f2',
            border: '1px solid #fecaca',
            color: '#dc2626',
          }}
        >
          용어 &quot;{id}&quot; 를 찾을 수 없습니다
        </span>
      )}
    </span>
  )
}
