'use client'

interface SlideControlsProps {
  current: number
  total: number
  onNext: () => void
  onPrev: () => void
  onToggleQA: () => void
  onToggleFullscreen: () => void
  onOpenSpeaker: () => void
  visible: boolean
  isFullscreen: boolean
  showQA: boolean
}

export function SlideControls({
  current,
  total,
  onNext,
  onPrev,
  onToggleQA,
  onToggleFullscreen,
  onOpenSpeaker,
  visible,
  isFullscreen,
  showQA,
}: SlideControlsProps) {
  return (
    <div
      style={{
        position: 'fixed',
        bottom: 0,
        left: 0,
        right: 0,
        height: '56px',
        background: 'rgba(24, 24, 27, 0.8)',
        backdropFilter: 'blur(12px)',
        borderTop: '1px solid #3f3f46',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: '0 24px',
        zIndex: 60,
        opacity: visible ? 1 : 0.3,
        transition: 'opacity 300ms ease',
      }}
      onMouseEnter={() => {/* parent handles */}}
    >
      {/* Left: slide counter */}
      <div style={{ color: '#a1a1aa', fontSize: '14px', minWidth: '80px' }}>
        {current + 1} / {total}
      </div>

      {/* Center: progress dots + nav */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
        <button
          onClick={onPrev}
          disabled={current === 0}
          style={{
            minWidth: '44px',
            minHeight: '44px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            background: 'transparent',
            border: 'none',
            color: current === 0 ? '#3f3f46' : '#e4e4e7',
            cursor: current === 0 ? 'default' : 'pointer',
            fontSize: '20px',
            borderRadius: '8px',
          }}
          aria-label="이전 슬라이드"
        >
          ‹
        </button>

        {/* Progress dots */}
        <div style={{ display: 'flex', gap: '6px', alignItems: 'center' }}>
          {Array.from({ length: Math.min(total, 20) }, (_, i) => (
            <div
              key={i}
              style={{
                width: i === current ? '10px' : '6px',
                height: '6px',
                borderRadius: '3px',
                background: i === current ? '#3b82f6' : '#3f3f46',
                transition: 'all 200ms ease',
              }}
            />
          ))}
          {total > 20 && (
            <span style={{ color: '#a1a1aa', fontSize: '12px' }}>+{total - 20}</span>
          )}
        </div>

        <button
          onClick={onNext}
          disabled={current === total - 1}
          style={{
            minWidth: '44px',
            minHeight: '44px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            background: 'transparent',
            border: 'none',
            color: current === total - 1 ? '#3f3f46' : '#e4e4e7',
            cursor: current === total - 1 ? 'default' : 'pointer',
            fontSize: '20px',
            borderRadius: '8px',
          }}
          aria-label="다음 슬라이드"
        >
          ›
        </button>
      </div>

      {/* Right: action buttons */}
      <div style={{ display: 'flex', gap: '8px', minWidth: '80px', justifyContent: 'flex-end' }}>
        <button
          onClick={onToggleQA}
          style={{
            minWidth: '44px',
            minHeight: '44px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            background: showQA ? '#3b82f6' : 'transparent',
            border: '1px solid #3f3f46',
            color: '#e4e4e7',
            cursor: 'pointer',
            borderRadius: '8px',
            fontSize: '14px',
          }}
          aria-label="Q&A 패널 토글"
          title="Q&A (Q)"
        >
          Q&A
        </button>

        <button
          onClick={onOpenSpeaker}
          style={{
            minWidth: '44px',
            minHeight: '44px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            background: 'transparent',
            border: '1px solid #3f3f46',
            color: '#e4e4e7',
            cursor: 'pointer',
            borderRadius: '8px',
            fontSize: '14px',
          }}
          aria-label="Speaker 뷰 열기"
          title="Speaker (S)"
        >
          🎤
        </button>

        <button
          onClick={onToggleFullscreen}
          style={{
            minWidth: '44px',
            minHeight: '44px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            background: 'transparent',
            border: '1px solid #3f3f46',
            color: '#e4e4e7',
            cursor: 'pointer',
            borderRadius: '8px',
            fontSize: '14px',
          }}
          aria-label={isFullscreen ? '전체화면 종료' : '전체화면'}
          title="Fullscreen (F)"
        >
          {isFullscreen ? '⊡' : '⊞'}
        </button>
      </div>
    </div>
  )
}
