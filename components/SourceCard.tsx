'use client'

import Link from 'next/link'
import type { SectionRef } from '@/lib/load-content'

interface SourceCardProps {
  refs: SectionRef[]
}

export function SourceCardDesktop({ refs }: SourceCardProps) {
  if (refs.length === 0) return null

  return (
    <aside className="w-48 shrink-0 sticky top-20 self-start">
      <div
        className="rounded-lg border p-3 text-sm"
        style={{
          background: 'color-mix(in srgb, var(--accent) 4%, var(--surface))',
          borderColor: 'var(--border)',
        }}
      >
        <h4 className="text-xs font-semibold mb-2" style={{ color: 'var(--muted)' }}>
          관련 콘텐츠
        </h4>
        <ul className="space-y-1.5">
          {refs.map((ref) => (
            <li key={`${ref.week}-${ref.slug}-${ref.heading}`}>
              <Link
                href={`/week/${ref.week}/${ref.slug}#${ref.heading}`}
                className="block px-2 py-1 rounded text-xs font-medium transition-colors hover:opacity-80"
                style={{
                  color: 'var(--accent)',
                  background: 'color-mix(in srgb, var(--accent) 8%, transparent)',
                }}
              >
                {ref.label}
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </aside>
  )
}

export function SourceCardMobile({ refs }: SourceCardProps) {
  if (refs.length === 0) return null

  return (
    <div className="flex flex-wrap gap-1.5 mt-3 pt-3 border-t" style={{ borderColor: 'var(--border)' }}>
      <span className="text-xs w-full mb-1" style={{ color: 'var(--muted)' }}>
        관련 콘텐츠
      </span>
      {refs.map((ref) => (
        <Link
          key={`m-${ref.week}-${ref.slug}-${ref.heading}`}
          href={`/week/${ref.week}/${ref.slug}#${ref.heading}`}
          className="inline-flex items-center px-2.5 py-1 rounded-md text-xs font-medium transition-colors hover:opacity-80"
          style={{
            color: 'var(--accent)',
            background: 'color-mix(in srgb, var(--accent) 10%, transparent)',
          }}
        >
          {ref.label} &rarr;
        </Link>
      ))}
    </div>
  )
}
