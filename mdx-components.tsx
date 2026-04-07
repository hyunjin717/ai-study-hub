import type { MDXComponents } from 'mdx/types'
import { Term } from '@/components/Term'
import { Cite } from '@/components/Cite'
import { HeadingWithMargin } from '@/components/HeadingWithMargin'
import { loadGlossary, loadBibliography } from '@/lib/load-content'

const glossary = loadGlossary()
const bibliography = loadBibliography()

function BoundTerm(props: { id: string; children: React.ReactNode }) {
  return <Term {...props} glossary={glossary} />
}

function BoundCite(props: { id: string }) {
  return <Cite {...props} bibliography={bibliography} />
}

export function useMDXComponents(components: MDXComponents): MDXComponents {
  return {
    Term: BoundTerm,
    Cite: BoundCite,
    h2: (props: React.ComponentPropsWithoutRef<'h2'>) => <HeadingWithMargin level={2} {...props} />,
    h3: (props: React.ComponentPropsWithoutRef<'h3'>) => <HeadingWithMargin level={3} {...props} />,
    ...components,
  }
}
