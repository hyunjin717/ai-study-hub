'use client'

import type { SlidePlan } from '@/lib/lecture-types'

interface Props {
  slide: SlidePlan
}

export function SlideLayout_Diagram({ slide }: Props) {
  const { content } = slide
  const imagePath = content.image?.path

  return (
    <div className="flex flex-1 flex-col gap-6">
      <h2 className="text-2xl font-bold text-zinc-100 text-center">
        {slide.heading}
      </h2>
      <div className="flex-1 flex items-center justify-center">
        {imagePath ? (
          <div className="bg-zinc-800 rounded-2xl border border-zinc-700 p-6 flex items-center justify-center max-h-[70vh]">
            <img
              src={imagePath}
              alt={slide.heading}
              className="max-w-full max-h-[65vh] object-contain"
            />
          </div>
        ) : (
          <div className="bg-zinc-800/30 rounded-2xl border border-dashed border-zinc-600 p-12 text-center">
            <div className="text-zinc-500 text-lg">이미지 생성 필요</div>
            {content.image?.prompt && (
              <div className="text-zinc-600 text-sm mt-2 max-w-md">
                {content.image.prompt}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  )
}
