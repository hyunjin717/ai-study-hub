'use client'

import { useEffect, useRef, useState } from 'react'
import type { LecturePlan, SlidePlan } from '@/lib/lecture-types'

interface ScriptPanelProps {
  lecturePlan: LecturePlan
  currentSlideIndex: number
  elapsed: number
}

export function ScriptPanel({ lecturePlan, currentSlideIndex, elapsed }: ScriptPanelProps) {
  const scrollRef = useRef<HTMLDivElement>(null)
  const activeRef = useRef<HTMLDivElement>(null)
  const [showDeepDive, setShowDeepDive] = useState(false)

  const allSlides = lecturePlan.topics.flatMap(t => t.slides)
  const currentSlide = allSlides[currentSlideIndex] as SlidePlan | undefined
  const currentSlideId = currentSlide?.id

  // Find which topic this slide belongs to
  let cumulativeIndex = 0
  let currentTopicIndex = 0
  for (let i = 0; i < lecturePlan.topics.length; i++) {
    const topicSlideCount = lecturePlan.topics[i].slides.length
    if (currentSlideIndex < cumulativeIndex + topicSlideCount) {
      currentTopicIndex = i
      break
    }
    cumulativeIndex += topicSlideCount
  }
  const currentTopic = lecturePlan.topics[currentTopicIndex]

  // Calculate cumulative target time up to current slide
  let targetElapsed = 0
  for (let i = 0; i <= currentSlideIndex && i < allSlides.length; i++) {
    targetElapsed += allSlides[i].targetSeconds
  }

  const timeAhead = targetElapsed - elapsed
  const timeStatus = timeAhead > 30 ? 'ahead' : timeAhead < -30 ? 'behind' : 'on-track'

  // Auto-scroll to active segment
  useEffect(() => {
    if (activeRef.current && scrollRef.current) {
      activeRef.current.scrollIntoView({ behavior: 'smooth', block: 'center' })
    }
  }, [currentSlideIndex])

  return (
    <div className="flex flex-col h-full">
      {/* Timing bar */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-zinc-700 shrink-0">
        <div className="text-sm text-zinc-400">
          토픽: <span className="text-zinc-200 font-medium">{currentTopic?.topicTitle}</span>
        </div>
        <div className={`text-sm font-mono font-bold ${
          timeStatus === 'ahead' ? 'text-green-400' :
          timeStatus === 'behind' ? 'text-red-400' :
          'text-zinc-400'
        }`}>
          {timeStatus === 'ahead' ? `+${Math.abs(timeAhead)}s 여유` :
           timeStatus === 'behind' ? `-${Math.abs(timeAhead)}s 초과` :
           '시간 적절'}
        </div>
      </div>

      {/* Script segments */}
      <div ref={scrollRef} className="flex-1 overflow-y-auto px-4 py-4 space-y-3">
        {/* Opening (only show on first slide) */}
        {currentSlideIndex === 0 && (
          <div className="rounded-lg bg-blue-900/20 border border-blue-800/30 px-4 py-3">
            <div className="text-xs text-blue-400 mb-1 uppercase tracking-wider">Opening</div>
            <div className="text-base text-zinc-200 leading-relaxed">
              {lecturePlan.opening.text}
            </div>
          </div>
        )}

        {currentTopic?.script.map((segment, i) => {
          const isActive = segment.slideId === currentSlideId
          return (
            <div
              key={i}
              ref={isActive ? activeRef : undefined}
              className={`rounded-lg px-4 py-3 transition-colors ${
                isActive
                  ? 'bg-blue-900/30 border border-blue-700/50'
                  : 'bg-zinc-800/30 border border-transparent'
              }`}
            >
              {!segment.slideId && (
                <div className="text-xs text-zinc-500 mb-1 uppercase tracking-wider">전환</div>
              )}
              <div className={`text-base leading-relaxed ${
                isActive ? 'text-zinc-100' : 'text-zinc-400'
              }`}>
                {segment.text}
              </div>
            </div>
          )
        })}

        {/* Transition to next topic */}
        {currentTopic?.transition && (
          <div className="rounded-lg bg-purple-900/20 border border-purple-800/30 px-4 py-3">
            <div className="text-xs text-purple-400 mb-1 uppercase tracking-wider">다음 토픽으로</div>
            <div className="text-base text-zinc-300 leading-relaxed">
              {currentTopic.transition}
            </div>
          </div>
        )}
      </div>

      {/* Deep dive toggle */}
      {currentTopic?.deepDive && currentTopic.deepDive.length > 0 && (
        <div className="border-t border-zinc-700 shrink-0">
          <button
            onClick={() => setShowDeepDive(v => !v)}
            className="w-full px-4 py-3 text-left text-sm text-zinc-400 hover:text-zinc-200 hover:bg-zinc-800/50 transition-colors flex items-center justify-between"
          >
            <span>CTO 질문 대비 ({currentTopic.deepDive.length})</span>
            <span>{showDeepDive ? '▼' : '▶'}</span>
          </button>
          {showDeepDive && (
            <div className="px-4 pb-4 space-y-4 max-h-[40vh] overflow-y-auto">
              {currentTopic.deepDive.map((dd, i) => (
                <div key={i} className="rounded-lg bg-amber-900/20 border border-amber-800/30 px-4 py-3">
                  <div className="text-sm font-bold text-amber-400 mb-2">Q: {dd.question}</div>
                  <div className="text-sm text-zinc-300 leading-relaxed whitespace-pre-wrap">{dd.answer}</div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  )
}
