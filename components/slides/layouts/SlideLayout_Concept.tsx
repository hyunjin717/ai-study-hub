'use client'

import type { SlidePlan } from '@/lib/lecture-types'

interface Props {
  slide: SlidePlan
}

export function SlideLayout_Concept({ slide }: Props) {
  const { content } = slide
  const hasVisual = content.image?.path || content.equation

  return (
    <div className="flex flex-1 items-center gap-8" style={{ display: 'grid', gridTemplateColumns: '60% 40%' }}>
      {/* Left: text content */}
      <div className="flex flex-col gap-6">
        <h2 className="text-4xl font-bold text-zinc-100 leading-tight">
          {slide.heading}
        </h2>
        {content.bullets && content.bullets.length > 0 && (
          <ul className="flex flex-col gap-4">
            {content.bullets.map((bullet, i) => (
              <li key={i} className="text-[22px] leading-relaxed text-zinc-300 pl-6 relative">
                <span className="absolute left-0 top-[2px] text-blue-500 font-bold">•</span>
                {bullet}
              </li>
            ))}
          </ul>
        )}
      </div>

      {/* Right: visual */}
      <div className="flex items-center justify-center">
        {content.image?.path ? (
          <div className="bg-zinc-800 rounded-2xl border border-zinc-700 p-6 flex items-center justify-center">
            <img
              src={content.image.path}
              alt={slide.heading}
              className="max-w-full max-h-[60vh] object-contain"
            />
          </div>
        ) : content.equation ? (
          <div className="bg-zinc-800/50 rounded-2xl border border-zinc-700 p-8 text-center">
            <div className="text-2xl text-zinc-200 font-mono">{content.equation}</div>
          </div>
        ) : hasVisual ? null : (
          <div className="bg-zinc-800/30 rounded-2xl border border-zinc-700/50 p-8 text-center">
            <div className="text-zinc-500 text-lg">핵심 개념</div>
            <div className="text-3xl font-bold text-blue-400 mt-4">{slide.heading}</div>
          </div>
        )}
      </div>
    </div>
  )
}
