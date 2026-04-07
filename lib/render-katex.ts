'use client'

import renderMathInElement from 'katex/contrib/auto-render'

const KATEX_OPTIONS = {
  delimiters: [
    { left: '$$', right: '$$', display: true },
    { left: '$', right: '$', display: false },
  ],
  throwOnError: false,
}

export function renderKaTeXInElement(element: HTMLElement | null) {
  if (!element) return
  renderMathInElement(element, KATEX_OPTIONS)
}
