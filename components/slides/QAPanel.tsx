'use client'

import { useState, useEffect, useRef } from 'react'
import 'katex/dist/katex.min.css'
import { renderKaTeXInElement } from '@/lib/render-katex'
import type { QAEntry } from '@/lib/load-content'

interface QAPanelProps {
  questions: QAEntry[]
  onClose: () => void
}

const DIFFICULTY_COLORS: Record<string, { bg: string; text: string }> = {
  basic: { bg: '#1e3a5f', text: '#93c5fd' },
  intermediate: { bg: '#3f3f00', text: '#fde047' },
  advanced: { bg: '#5f1e1e', text: '#fca5a5' },
}

const DIFFICULTY_LABELS: Record<string, string> = {
  basic: '기본',
  intermediate: '중급',
  advanced: '심화',
}

export function QAPanel({ questions, onClose }: QAPanelProps) {
  const [openIndex, setOpenIndex] = useState<number | null>(null)
  const panelRef = useRef<HTMLDivElement>(null)

  // Focus trap: Escape to close
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose()
      }
    }
    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [onClose])

  // Focus the panel on open
  useEffect(() => {
    panelRef.current?.focus()
  }, [])

  if (questions.length === 0) {
    return (
      <div
        ref={panelRef}
        tabIndex={-1}
        style={{
          position: 'fixed',
          top: 0,
          right: 0,
          bottom: '56px',
          width: '400px',
          background: '#18181b',
          borderLeft: '1px solid #3f3f46',
          zIndex: 55,
          padding: '24px',
          overflowY: 'auto',
          animation: 'slideInRight 300ms ease-out',
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '16px' }}>
          <h3 style={{ fontSize: '18px', fontWeight: 700 }}>예상 Q&A</h3>
          <button onClick={onClose} style={{ background: 'none', border: 'none', color: '#a1a1aa', cursor: 'pointer', fontSize: '18px' }}>✕</button>
        </div>
        <p style={{ color: '#a1a1aa' }}>이 토픽에 대한 질문이 없습니다.</p>
      </div>
    )
  }

  return (
    <div
      ref={panelRef}
      tabIndex={-1}
      style={{
        position: 'fixed',
        top: 0,
        right: 0,
        bottom: '56px',
        width: '400px',
        background: '#18181b',
        borderLeft: '1px solid #3f3f46',
        zIndex: 55,
        padding: '24px',
        overflowY: 'auto',
        animation: 'slideInRight 300ms ease-out',
      }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '16px' }}>
        <h3 style={{ fontSize: '18px', fontWeight: 700 }}>예상 Q&A</h3>
        <button onClick={onClose} style={{ background: 'none', border: 'none', color: '#a1a1aa', cursor: 'pointer', fontSize: '18px' }}>✕</button>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
        {questions.map((q, i) => (
          <QAPanelItem
            key={i}
            question={q}
            isOpen={openIndex === i}
            onToggle={() => setOpenIndex(openIndex === i ? null : i)}
          />
        ))}
      </div>
    </div>
  )
}

function QAPanelItem({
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

  useEffect(() => {
    renderKaTeXInElement(questionRef.current)
  }, [])

  useEffect(() => {
    if (isOpen) {
      renderKaTeXInElement(answerRef.current)
    }
  }, [isOpen])

  const diff = DIFFICULTY_COLORS[q.difficulty] || DIFFICULTY_COLORS.basic

  return (
    <div
      style={{
        border: '1px solid #3f3f46',
        borderRadius: '8px',
        overflow: 'hidden',
      }}
    >
      <button
        onClick={onToggle}
        style={{
          width: '100%',
          textAlign: 'left',
          padding: '12px 16px',
          background: isOpen ? '#27272a' : 'transparent',
          border: 'none',
          color: '#e4e4e7',
          cursor: 'pointer',
          display: 'flex',
          alignItems: 'flex-start',
          gap: '8px',
          fontSize: '14px',
          lineHeight: '1.5',
        }}
      >
        <span style={{ color: '#3b82f6', flexShrink: 0, marginTop: '2px' }}>
          {isOpen ? '▾' : '▸'}
        </span>
        <span ref={questionRef} style={{ flex: 1 }}>{q.question}</span>
        <span
          style={{
            fontSize: '11px',
            padding: '2px 6px',
            borderRadius: '4px',
            background: diff.bg,
            color: diff.text,
            flexShrink: 0,
          }}
        >
          {DIFFICULTY_LABELS[q.difficulty] || q.difficulty}
        </span>
      </button>

      {isOpen && (
        <div
          ref={answerRef}
          style={{ padding: '12px 16px 16px 36px', color: '#a1a1aa', fontSize: '14px', lineHeight: '1.6', whiteSpace: 'pre-line' }}
        >
          {q.answer}
        </div>
      )}
    </div>
  )
}
