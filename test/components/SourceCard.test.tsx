import { describe, it, expect, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import { SourceCardDesktop, SourceCardMobile } from '@/components/SourceCard'
import type { SectionRef } from '@/lib/load-content'

vi.mock('next/link', () => ({
  default: ({ href, children, ...props }: { href: string; children: React.ReactNode }) => (
    <a href={href} {...props}>{children}</a>
  ),
}))

const SAMPLE_REFS: SectionRef[] = [
  { slug: 'regression', week: 1, heading: '경사하강법-gradient-descent', label: '경사하강법' },
  { slug: 'regression', week: 1, heading: 'cross-entropy', label: 'Cross-Entropy 손실 함수' },
]

describe('SourceCardDesktop', () => {
  it('section refs가 있으면 링크를 렌더링한다', () => {
    render(<SourceCardDesktop refs={SAMPLE_REFS} />)
    const links = screen.getAllByRole('link')
    expect(links).toHaveLength(2)
    expect(links[0]).toHaveAttribute('href', '/week/1/regression#경사하강법-gradient-descent')
    expect(links[0]).toHaveTextContent('경사하강법')
  })

  it('빈 refs면 아무것도 렌더링하지 않는다', () => {
    const { container } = render(<SourceCardDesktop refs={[]} />)
    expect(container.innerHTML).toBe('')
  })
})

describe('SourceCardMobile', () => {
  it('section refs가 있으면 버튼 링크를 렌더링한다', () => {
    render(<SourceCardMobile refs={SAMPLE_REFS} />)
    const links = screen.getAllByRole('link')
    expect(links).toHaveLength(2)
    expect(links[1]).toHaveAttribute('href', '/week/1/regression#cross-entropy')
  })

  it('빈 refs면 아무것도 렌더링하지 않는다', () => {
    const { container } = render(<SourceCardMobile refs={[]} />)
    expect(container.innerHTML).toBe('')
  })
})
