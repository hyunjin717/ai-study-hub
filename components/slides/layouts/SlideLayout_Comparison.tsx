'use client'

import type { SlidePlan } from '@/lib/lecture-types'

interface Props {
  slide: SlidePlan
}

export function SlideLayout_Comparison({ slide }: Props) {
  const { comparison } = slide.content
  if (!comparison) return null

  return (
    <div className="flex flex-1 flex-col gap-8 items-center justify-center">
      <h2 className="text-4xl font-bold text-zinc-100 text-center">
        {slide.heading}
      </h2>
      <div className="grid grid-cols-2 gap-8 w-full max-w-4xl">
        {/* Left column */}
        <div className="bg-zinc-800/50 rounded-2xl border border-blue-500/30 p-8">
          <h3 className="text-xl font-bold text-blue-400 mb-6">{comparison.left.title}</h3>
          <ul className="flex flex-col gap-3">
            {comparison.left.points.map((point, i) => (
              <li key={i} className="text-lg text-zinc-300 pl-5 relative">
                <span className="absolute left-0 top-[2px] text-blue-500 font-bold">•</span>
                {point}
              </li>
            ))}
          </ul>
        </div>
        {/* Right column */}
        <div className="bg-zinc-800/50 rounded-2xl border border-purple-500/30 p-8">
          <h3 className="text-xl font-bold text-purple-400 mb-6">{comparison.right.title}</h3>
          <ul className="flex flex-col gap-3">
            {comparison.right.points.map((point, i) => (
              <li key={i} className="text-lg text-zinc-300 pl-5 relative">
                <span className="absolute left-0 top-[2px] text-purple-500 font-bold">•</span>
                {point}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  )
}
