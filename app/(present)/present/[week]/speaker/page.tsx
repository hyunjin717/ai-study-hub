'use client'

import { useEffect, useState, useRef } from 'react'
import { useParams } from 'next/navigation'
import { ScriptPanel } from '@/components/slides/ScriptPanel'
import type { LecturePlan } from '@/lib/lecture-types'

interface LegacySlideMessage {
  type: 'slide-change'
  index: number
  total: number
  metadata: {
    sections: Array<{
      heading: string
      speakerNote: string
    }>
  } | null
  timestamp: number
}

interface InitMessage {
  type: 'init'
  lecturePlan: LecturePlan
  index: number
  total: number
  timestamp: number
}

interface SlideChangeMessage {
  type: 'slide-change'
  index: number
  total: number
  timestamp: number
}

type ChannelMessage = InitMessage | SlideChangeMessage | LegacySlideMessage

export default function SpeakerPage() {
  const params = useParams()
  const week = params.week as string

  const [currentSlide, setCurrentSlide] = useState(0)
  const [totalSlides, setTotalSlides] = useState(0)
  const [lecturePlan, setLecturePlan] = useState<LecturePlan | null>(null)
  const [speakerNote, setSpeakerNote] = useState('')
  const [nextHeading, setNextHeading] = useState('')
  const [connected, setConnected] = useState(false)
  const [elapsed, setElapsed] = useState(0)
  const startTime = useRef(Date.now())
  const metadataRef = useRef<LegacySlideMessage['metadata']>(null)

  useEffect(() => {
    const interval = setInterval(() => {
      setElapsed(Math.floor((Date.now() - startTime.current) / 1000))
    }, 1000)
    return () => clearInterval(interval)
  }, [])

  useEffect(() => {
    let channel: BroadcastChannel | null = null
    try {
      channel = new BroadcastChannel(`slide-sync-${week}-week-${week}`)

      channel.onmessage = (e: MessageEvent<ChannelMessage>) => {
        const data = e.data

        if (data.type === 'init') {
          // LecturePlan handshake response
          setLecturePlan(data.lecturePlan)
          setCurrentSlide(data.index)
          setTotalSlides(data.total)
          setConnected(true)
        } else if (data.type === 'slide-change') {
          setCurrentSlide(data.index)
          setTotalSlides(data.total)
          setConnected(true)

          // Legacy mode: message includes metadata
          if ('metadata' in data && data.metadata) {
            metadataRef.current = data.metadata
            const section = data.metadata.sections[data.index]
            setSpeakerNote(section?.speakerNote || '')
            const next = data.metadata.sections[data.index + 1]
            setNextHeading(next?.heading || '')
          }
        }
      }

      // Send 'ready' to request LecturePlan
      channel.postMessage({ type: 'ready' })
    } catch { /* not supported */ }
    return () => { channel?.close() }
  }, [week])

  const formatTime = (seconds: number) => {
    const m = Math.floor(seconds / 60)
    const s = seconds % 60
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`
  }

  // LecturePlan mode: use ScriptPanel
  if (lecturePlan) {
    return (
      <div style={{
        minHeight: '100vh',
        background: '#09090b',
        color: '#e4e4e7',
        display: 'grid',
        gridTemplateColumns: '1fr',
        gridTemplateRows: '1fr auto',
      }}>
        {/* Main: ScriptPanel */}
        <div style={{
          background: '#18181b',
          border: '1px solid #3f3f46',
          borderRadius: '12px',
          margin: '16px 16px 0 16px',
          overflow: 'hidden',
        }}>
          <ScriptPanel
            lecturePlan={lecturePlan}
            currentSlideIndex={currentSlide}
            elapsed={elapsed}
          />
        </div>

        {/* Bottom bar */}
        <div style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          padding: '12px 24px',
          margin: '12px 16px 16px 16px',
          background: '#18181b',
          border: '1px solid #3f3f46',
          borderRadius: '12px',
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <div style={{
              width: '8px', height: '8px', borderRadius: '50%',
              background: connected ? '#22c55e' : '#ef4444',
            }} />
            <span style={{ fontSize: '14px', color: '#a1a1aa' }}>
              {connected ? '연결됨' : '연결 대기 중'}
            </span>
          </div>
          <div style={{ fontSize: '48px', fontWeight: 700, color: '#3b82f6' }}>
            {currentSlide + 1} / {totalSlides || '—'}
          </div>
          <div style={{ fontSize: '32px', fontWeight: 700, fontFamily: 'var(--font-geist-mono), monospace' }}>
            {formatTime(elapsed)}
          </div>
        </div>
      </div>
    )
  }

  // Legacy mode: basic speaker notes
  return (
    <div style={{
      minHeight: '100vh',
      background: '#09090b',
      color: '#e4e4e7',
      padding: '32px',
      display: 'grid',
      gridTemplateColumns: '1fr 1fr',
      gridTemplateRows: '1fr auto',
      gap: '24px',
    }}>
      <div style={{
        background: '#18181b',
        border: '1px solid #3f3f46',
        borderRadius: '12px',
        padding: '24px',
        display: 'flex',
        flexDirection: 'column',
      }}>
        <div style={{ fontSize: '12px', color: '#a1a1aa', marginBottom: '8px', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
          현재 슬라이드
        </div>
        <div style={{ fontSize: '48px', fontWeight: 700, color: '#3b82f6', marginBottom: '16px' }}>
          {currentSlide + 1} / {totalSlides || '—'}
        </div>
        <div style={{ fontSize: '12px', color: '#a1a1aa', marginBottom: '8px', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
          Speaker Notes
        </div>
        <div style={{ flex: 1, fontSize: '18px', lineHeight: '1.8', color: '#e4e4e7' }}>
          {speakerNote || (
            <span style={{ color: '#71717a', fontStyle: 'italic' }}>
              {connected ? 'Speaker notes가 없습니다' : '발표자 창에 연결 대기 중...'}
            </span>
          )}
        </div>
      </div>

      <div style={{
        background: '#18181b',
        border: '1px solid #3f3f46',
        borderRadius: '12px',
        padding: '24px',
        display: 'flex',
        flexDirection: 'column',
      }}>
        <div style={{ fontSize: '12px', color: '#a1a1aa', marginBottom: '8px', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
          다음 슬라이드
        </div>
        <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          {nextHeading ? (
            <div style={{ fontSize: '24px', fontWeight: 600, textAlign: 'center', color: '#a1a1aa' }}>
              {nextHeading}
            </div>
          ) : (
            <span style={{ color: '#71717a', fontStyle: 'italic' }}>
              {currentSlide === totalSlides - 1 ? '마지막 슬라이드입니다' : '—'}
            </span>
          )}
        </div>
      </div>

      <div style={{
        gridColumn: '1 / -1',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        padding: '16px 24px',
        background: '#18181b',
        border: '1px solid #3f3f46',
        borderRadius: '12px',
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <div style={{
            width: '8px', height: '8px', borderRadius: '50%',
            background: connected ? '#22c55e' : '#ef4444',
          }} />
          <span style={{ fontSize: '14px', color: '#a1a1aa' }}>
            {connected ? '연결됨' : '연결 대기 중'}
          </span>
        </div>
        <div style={{ fontSize: '32px', fontWeight: 700, fontFamily: 'var(--font-geist-mono), monospace' }}>
          {formatTime(elapsed)}
        </div>
        <div style={{ fontSize: '14px', color: '#71717a' }}>
          Week {week}
        </div>
      </div>
    </div>
  )
}
