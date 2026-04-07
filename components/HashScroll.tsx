'use client'

import { useEffect } from 'react'
import { usePathname } from 'next/navigation'

export function HashScroll() {
  const pathname = usePathname()

  useEffect(() => {
    const hash = window.location.hash.slice(1)
    if (hash) {
      requestAnimationFrame(() => {
        const el = document.getElementById(decodeURIComponent(hash))
        el?.scrollIntoView({ behavior: 'smooth', block: 'start' })
      })
    }
  }, [pathname])

  return null
}
