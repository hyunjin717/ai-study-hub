'use client'

import { useRef, useState, useEffect, useCallback, type ReactNode } from 'react'
import { SlideControls } from './SlideControls'
import { QAPanel } from './QAPanel'
import { ConnectionMap } from './ConnectionMap'
import type { SlideMetadataRaw, QAEntry } from '@/lib/load-content'

interface SlidePresenterProps {
  children: ReactNode
  metadata: SlideMetadataRaw | null
  qa: QAEntry[]
  week: number
  topic: string
  isStale?: boolean
}

export function SlidePresenter({ children, metadata, qa, week, topic, isStale }: SlidePresenterProps) {
  const contentRef = useRef<HTMLDivElement>(null)
  const [currentSlide, setCurrentSlide] = useState(0)
  const [totalSlides, setTotalSlides] = useState(0)
  const [showQA, setShowQA] = useState(false)
  const [isFullscreen, setIsFullscreen] = useState(false)
  const [controlsVisible, setControlsVisible] = useState(true)
  const [ready, setReady] = useState(false)
  const idleTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const channelRef = useRef<BroadcastChannel | null>(null)
  const slideCountRef = useRef(0)

  // Determine if we use metadata-driven slides or MDX fallback
  const hasMetadata = metadata && metadata.sections.length > 0
  const sections = hasMetadata ? metadata.sections : []
  const hasConnectionSlide = metadata?.connections?.nextWeek ? 1 : 0

  // Calculate total slides
  useEffect(() => {
    if (hasMetadata) {
      // Metadata mode: each section = 1 slide + optional connection slide
      const count = sections.length + hasConnectionSlide
      slideCountRef.current = count
      setTotalSlides(count)
      setReady(true)
    } else {
      // Fallback: MDX DOM-based splitting
      const container = contentRef.current
      if (!container) return

      requestAnimationFrame(() => {
        const topicDivs = Array.from(container.children) as HTMLElement[]
        const allElements: HTMLElement[] = []
        for (const div of topicDivs) {
          if (div.hasAttribute('data-topic-boundary')) {
            allElements.push(...Array.from(div.children) as HTMLElement[])
          } else {
            allElements.push(div)
          }
        }

        let slideIdx = 0
        let first = false
        for (const el of allElements) {
          if (el.tagName === 'H1' || el.tagName === 'H2') {
            if (first) slideIdx++
            first = true
          }
          el.setAttribute('data-slide-index', String(slideIdx))
        }

        const count = (first ? slideIdx + 1 : 1) + hasConnectionSlide
        slideCountRef.current = count
        setTotalSlides(count)
        setReady(true)

        for (const el of allElements) {
          const idx = parseInt(el.getAttribute('data-slide-index') || '0', 10)
          el.style.display = idx === 0 ? '' : 'none'
        }
      })
    }
  }, [hasMetadata, sections.length, hasConnectionSlide])

  // Fallback mode: update visibility
  useEffect(() => {
    if (hasMetadata) return
    const container = contentRef.current
    if (!container) return

    const elements = container.querySelectorAll<HTMLElement>('[data-slide-index]')
    elements.forEach(el => {
      const idx = parseInt(el.getAttribute('data-slide-index') || '0', 10)
      el.style.display = idx === currentSlide ? '' : 'none'
    })
    const topicDivs = container.querySelectorAll<HTMLElement>('[data-topic-boundary]')
    topicDivs.forEach(div => {
      const hasVisible = Array.from(div.children).some(
        c => (c as HTMLElement).style?.display !== 'none'
      )
      div.style.display = hasVisible ? '' : 'none'
    })
  }, [currentSlide, hasMetadata])

  // BroadcastChannel
  useEffect(() => {
    try {
      channelRef.current = new BroadcastChannel(`slide-sync-${week}-${topic}`)
    } catch { /* not supported */ }
    return () => { channelRef.current?.close() }
  }, [week, topic])

  // Broadcast on slide change
  useEffect(() => {
    channelRef.current?.postMessage({
      type: 'slide-change',
      index: currentSlide,
      total: slideCountRef.current,
      metadata,
      timestamp: Date.now(),
    })
  }, [currentSlide, metadata])

  // Navigation
  const goNext = useCallback(() => {
    setCurrentSlide(prev => {
      const max = slideCountRef.current - 1
      return prev < max ? prev + 1 : prev
    })
  }, [])

  const goPrev = useCallback(() => {
    setCurrentSlide(prev => prev > 0 ? prev - 1 : prev)
  }, [])

  // Idle timer
  const resetIdle = useCallback(() => {
    setControlsVisible(true)
    if (idleTimerRef.current) clearTimeout(idleTimerRef.current)
    idleTimerRef.current = setTimeout(() => setControlsVisible(false), 3000)
  }, [])

  // Keyboard
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (showQA && e.key === 'Escape') { setShowQA(false); return }
      switch (e.key) {
        case 'ArrowRight': case ' ':
          e.preventDefault(); goNext(); resetIdle(); break
        case 'ArrowLeft':
          e.preventDefault(); goPrev(); resetIdle(); break
        case 'f': case 'F':
          if (!document.fullscreenElement) document.documentElement.requestFullscreen()
          else document.exitFullscreen()
          break
        case 'q': case 'Q': setShowQA(p => !p); break
        case 's': case 'S':
          window.open(`/present/${week}/speaker`, '_blank', 'width=800,height=600'); break
        case 'Escape':
          if (document.fullscreenElement) document.exitFullscreen(); break
      }
    }
    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [goNext, goPrev, showQA, week, resetIdle])

  useEffect(() => {
    const h = () => setIsFullscreen(!!document.fullscreenElement)
    document.addEventListener('fullscreenchange', h)
    return () => document.removeEventListener('fullscreenchange', h)
  }, [])

  useEffect(() => {
    window.addEventListener('mousemove', resetIdle)
    return () => window.removeEventListener('mousemove', resetIdle)
  }, [resetIdle])

  // Current state
  const isConnectionSlide = ready && metadata?.connections?.nextWeek && currentSlide === totalSlides - 1
  const currentSection = hasMetadata ? sections[currentSlide] : null
  const currentImage = currentSection?.image?.path

  // Metadata-driven slide content
  const renderMetadataSlide = () => {
    if (!currentSection) return null
    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
        <h2 style={{ fontSize: '36px', fontWeight: 700, margin: 0, lineHeight: 1.3 }}>
          {currentSection.heading}
        </h2>
        {currentSection.type === 'summary' && !currentImage && (
          <div style={{ fontSize: '18px', color: '#a1a1aa', lineHeight: 1.8 }}>
            {currentSection.speakerNote}
          </div>
        )}
      </div>
    )
  }

  return (
    <div
      className="slide-presenter"
      style={{
        position: 'fixed', inset: 0, zIndex: 50,
        background: '#09090b', color: '#e4e4e7',
        display: 'flex', flexDirection: 'column', overflow: 'hidden',
      }}
    >
      {isStale && (
        <div style={{
          position: 'absolute', top: '8px', left: '50%', transform: 'translateX(-50%)',
          background: '#78350f', color: '#fde68a', padding: '6px 16px',
          borderRadius: '8px', fontSize: '13px', zIndex: 70, border: '1px solid #92400e',
        }}>
          메타데이터 갱신 필요 — npx tsx scripts/gen-slide-meta.ts {week}
        </div>
      )}

      <div style={{ flex: 1, display: 'flex', overflow: 'hidden', padding: '48px', paddingBottom: '16px' }}>
        {isConnectionSlide ? (
          <ConnectionMap connections={metadata!.connections!} week={week} />
        ) : hasMetadata ? (
          /* Metadata mode: clean, concise slides */
          <>
            <div style={{
              flex: currentImage ? '0 0 55%' : '1',
              display: 'flex', alignItems: 'center',
              justifyContent: currentImage ? 'flex-start' : 'center',
              paddingRight: currentImage ? '32px' : 0,
            }}>
              {renderMetadataSlide()}
            </div>
            {currentImage && (
              <div style={{ flex: '0 0 45%', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <div style={{
                  background: '#27272a', borderRadius: '16px',
                  border: '1px solid #3f3f46', padding: '24px',
                  maxHeight: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center',
                }}>
                  <img
                    src={currentImage}
                    alt={currentSection?.heading || ''}
                    style={{ maxWidth: '100%', maxHeight: '60vh', objectFit: 'contain' }}
                  />
                </div>
              </div>
            )}
          </>
        ) : (
          /* Fallback: MDX DOM-based rendering */
          <div style={{ flex: 1, overflowY: 'auto' }}>
            <div ref={contentRef} className="slide-content prose prose-invert">
              {children}
            </div>
          </div>
        )}
      </div>

      {/* Hidden MDX for metadata mode (not rendered but keeps React tree happy) */}
      {hasMetadata && (
        <div style={{ display: 'none' }}>
          <div ref={contentRef}>{children}</div>
        </div>
      )}

      {showQA && <QAPanel questions={qa} onClose={() => setShowQA(false)} />}

      <SlideControls
        current={currentSlide} total={totalSlides}
        onNext={goNext} onPrev={goPrev}
        onToggleQA={() => setShowQA(p => !p)}
        onToggleFullscreen={() => {
          if (!document.fullscreenElement) document.documentElement.requestFullscreen()
          else document.exitFullscreen()
        }}
        onOpenSpeaker={() => window.open(`/present/${week}/speaker`, '_blank', 'width=800,height=600')}
        visible={controlsVisible} isFullscreen={isFullscreen} showQA={showQA}
      />
    </div>
  )
}
