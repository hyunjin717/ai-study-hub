'use client'

import type { SlideMetadataRaw } from '@/lib/load-content'

type Connections = NonNullable<SlideMetadataRaw['connections']>

interface ConnectionMapProps {
  connections: Connections
  week: number
}

export function ConnectionMap({ connections, week }: ConnectionMapProps) {
  const { keywords, nextWeek } = connections

  if (!nextWeek) {
    return (
      <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <p style={{ color: '#a1a1aa', fontSize: '18px' }}>연결 정보 없음</p>
      </div>
    )
  }

  return (
    <div style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: '48px' }}>
      {/* Title */}
      <h2 style={{ fontSize: '36px', fontWeight: 700, color: '#e4e4e7' }}>
        다음 주차로의 연결
      </h2>

      {/* Connection visualization */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '48px', maxWidth: '800px' }}>
        {/* Current week keywords */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', alignItems: 'flex-end' }}>
          <div style={{ fontSize: '14px', color: '#a1a1aa', marginBottom: '8px' }}>
            {week}주차 핵심 키워드
          </div>
          {keywords.map((kw, i) => (
            <div
              key={i}
              style={{
                padding: '8px 16px',
                background: '#1e3a5f',
                border: '1px solid #3b82f6',
                borderRadius: '8px',
                color: '#93c5fd',
                fontSize: '16px',
                fontWeight: 500,
              }}
            >
              {kw}
            </div>
          ))}
        </div>

        {/* Arrow */}
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '8px' }}>
          <svg width="80" height="24" viewBox="0 0 80 24">
            <defs>
              <linearGradient id="arrow-grad" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0%" stopColor="#3b82f6" />
                <stop offset="100%" stopColor="#8b5cf6" />
              </linearGradient>
            </defs>
            <line x1="0" y1="12" x2="65" y2="12" stroke="url(#arrow-grad)" strokeWidth="2" />
            <polygon points="65,6 80,12 65,18" fill="url(#arrow-grad)" />
          </svg>
        </div>

        {/* Next week topics */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', alignItems: 'flex-start' }}>
          <div style={{ fontSize: '14px', color: '#a1a1aa', marginBottom: '8px' }}>
            {nextWeek.week}주차 토픽
          </div>
          {nextWeek.topics.map((t, i) => (
            <div
              key={i}
              style={{
                padding: '8px 16px',
                background: '#2d1b4e',
                border: '1px solid #8b5cf6',
                borderRadius: '8px',
                color: '#c4b5fd',
                fontSize: '16px',
                fontWeight: 500,
              }}
            >
              {t}
            </div>
          ))}
        </div>
      </div>

      {/* Bridge text */}
      <div
        style={{
          maxWidth: '600px',
          textAlign: 'center',
          color: '#a1a1aa',
          fontSize: '16px',
          lineHeight: '1.6',
          fontStyle: 'italic',
        }}
      >
        "{nextWeek.bridge}"
      </div>
    </div>
  )
}
