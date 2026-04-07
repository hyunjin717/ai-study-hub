'use client'

import type { SlidePlan } from '@/lib/lecture-types'

interface Props {
  slide: SlidePlan
}

export function SlideLayout_Title({ slide }: Props) {
  return (
    <div className="flex flex-1 flex-col items-center justify-center text-center gap-6">
      <h2 className="text-5xl font-bold text-zinc-100 leading-tight">
        {slide.heading}
      </h2>
      {slide.subtitle && (
        <p className="text-xl text-zinc-400 max-w-2xl leading-relaxed">
          {slide.subtitle}
        </p>
      )}
    </div>
  )
}
