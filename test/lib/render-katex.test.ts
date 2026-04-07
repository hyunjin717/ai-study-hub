/**
 * @vitest-environment jsdom
 */
import { describe, it, expect } from 'vitest'
import { renderKaTeXInElement } from '@/lib/render-katex'

function createElementWithText(text: string): HTMLDivElement {
  const el = document.createElement('div')
  el.textContent = text
  return el
}

describe('renderKaTeXInElement', () => {
  it('inline math $...$ 를 KaTeX로 변환한다', () => {
    const el = createElementWithText('함수 $f(x) = x^2$ 입니다.')
    renderKaTeXInElement(el)
    expect(el.querySelector('.katex')).not.toBeNull()
    expect(el.textContent).toContain('f')
  })

  it('block math $$...$$ 를 KaTeX display mode로 변환한다', () => {
    const el = createElementWithText('수식: $$E = mc^2$$')
    renderKaTeXInElement(el)
    const katexDisplay = el.querySelector('.katex-display')
    expect(katexDisplay).not.toBeNull()
  })

  it('수식이 없는 텍스트는 변경하지 않는다', () => {
    const el = createElementWithText('일반 텍스트입니다.')
    const original = el.textContent
    renderKaTeXInElement(el)
    expect(el.textContent).toBe(original)
  })

  it('null 요소를 전달해도 크래시하지 않는다', () => {
    expect(() => renderKaTeXInElement(null)).not.toThrow()
  })

  it('잘못된 KaTeX 문법은 에러를 표시하되 크래시하지 않는다', () => {
    const el = createElementWithText('잘못된 수식: $\\invalid{$ 입니다.')
    expect(() => renderKaTeXInElement(el)).not.toThrow()
  })

  it('inline과 block math를 동시에 처리한다', () => {
    const el = createElementWithText('inline $x$ 과 block: $$y = mx + b$$')
    renderKaTeXInElement(el)
    const allKatex = el.querySelectorAll('.katex')
    expect(allKatex.length).toBeGreaterThanOrEqual(2)
  })

  it('빈 delimiters $$ 를 처리해도 크래시하지 않는다', () => {
    const el = createElementWithText('빈 수식: $$ $$ 입니다.')
    expect(() => renderKaTeXInElement(el)).not.toThrow()
  })
})
