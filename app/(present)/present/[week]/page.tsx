import fs from 'fs'
import path from 'path'
import { notFound } from 'next/navigation'
import { loadCurriculumGraph, loadQA } from '@/lib/load-content'
import { SlidePresenter } from '@/components/slides/SlidePresenter'
import type { SlideMetadataRaw } from '@/lib/load-content'

interface Props {
  params: Promise<{ week: string }>
}

export default async function PresentWeekPage({ params }: Props) {
  const { week: weekStr } = await params
  const week = parseInt(weekStr, 10)

  const graph = loadCurriculumGraph()
  const weekTopics = graph.nodes
    .filter((n) => n.type === 'topic' && n.week === week && n.slug)
    .sort((a, b) => {
      const order = graph.nodes.filter(n => n.type === 'topic' && n.week === week).map(n => n.id)
      return order.indexOf(a.id) - order.indexOf(b.id)
    })

  if (weekTopics.length === 0) notFound()

  // Import all MDX components for this week
  const mdxComponents: Array<{ slug: string; label: string; Component: React.ComponentType }> = []
  for (const topic of weekTopics) {
    try {
      const mod = await import(`@/content/weeks/week-${week}/${topic.slug}.mdx`)
      mdxComponents.push({ slug: topic.slug!, label: topic.label, Component: mod.default })
    } catch {
      // Skip topics without MDX content
    }
  }

  if (mdxComponents.length === 0) notFound()

  // Load week-level slide metadata
  let metadata: SlideMetadataRaw | null = null
  try {
    const jsonPath = path.join(process.cwd(), 'content', 'slides', `week-${week}.json`)
    if (fs.existsSync(jsonPath)) {
      metadata = JSON.parse(fs.readFileSync(jsonPath, 'utf-8'))
    }
  } catch { /* no metadata */ }

  const qa = loadQA(week)

  // Stale check
  let isStale = false
  try {
    const jsonPath = path.join(process.cwd(), 'content', 'slides', `week-${week}.json`)
    if (fs.existsSync(jsonPath)) {
      const jsonMtime = fs.statSync(jsonPath).mtimeMs
      for (const topic of weekTopics) {
        const mdxPath = path.join(process.cwd(), 'content', 'weeks', `week-${week}`, `${topic.slug}.mdx`)
        if (fs.existsSync(mdxPath) && fs.statSync(mdxPath).mtimeMs > jsonMtime) {
          isStale = true
          break
        }
      }
    }
  } catch { /* ignore */ }

  return (
    <SlidePresenter metadata={metadata} qa={qa} week={week} topic={`week-${week}`} isStale={isStale}>
      {mdxComponents.map(({ slug, label, Component }) => (
        <div key={slug} data-topic-boundary={slug}>
          <h1 className="slide-topic-title">{label}</h1>
          <Component />
        </div>
      ))}
    </SlidePresenter>
  )
}

export function generateStaticParams() {
  return [1, 2, 3, 4, 5, 6].map((w) => ({ week: String(w) }))
}
