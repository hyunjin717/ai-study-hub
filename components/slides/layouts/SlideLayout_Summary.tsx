'use client'

import type { SlidePlan } from '@/lib/lecture-types'

interface Props {
  slide: SlidePlan
}

export function SlideLayout_Summary({ slide }: Props) {
  const { content } = slide

  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-8 max-w-2xl mx-auto">
      <h2 className="text-4xl font-bold text-zinc-100 text-center">
        {slide.heading}
      </h2>
      {content.bullets && content.bullets.length > 0 && (
        <ul className="flex flex-col gap-4 w-full">
          {content.bullets.map((bullet, i) => (
            <li key={i} className="text-xl leading-relaxed text-zinc-300 pl-6 relative">
              <span className="absolute left-0 top-[2px] text-zinc-500 font-bold">&mdash;</span>
              {bullet}
            </li>
          ))}
        </ul>
      )}
      {content.equation && (
        <div className="bg-zinc-800/50 rounded-xl border border-zinc-700 px-8 py-4 text-center">
          <div className="text-xl text-zinc-200 font-mono">{content.equation}</div>
        </div>
      )}
    </div>
  )
}
