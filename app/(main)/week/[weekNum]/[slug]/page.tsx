import { notFound } from 'next/navigation'
import Link from 'next/link'
import { loadCurriculumGraph, getAnchorsForTopic, getLearningPath } from '@/lib/load-content'
import { LearningJourney } from '@/components/LearningJourney'
import { LeadsTo } from '@/components/LeadsTo'
import { AnchorProvider } from '@/components/AnchorContext'
import { HashScroll } from '@/components/HashScroll'

interface Props {
  params: Promise<{ weekNum: string; slug: string }>
}

export default async function TopicPage({ params }: Props) {
  const { weekNum, slug } = await params
  const week = parseInt(weekNum, 10)

  const graph = loadCurriculumGraph()
  const topic = graph.nodes.find(
    (n) => n.type === 'topic' && n.week === week && n.slug === slug,
  )

  if (!topic) {
    notFound()
  }

  // Load context anchors for this topic
  const topicAnchors = getAnchorsForTopic(topic.id)
  const learningPath = getLearningPath(topic.id)

  // Find prev/next topics for navigation
  const weekTopics = graph.nodes.filter((n) => n.type === 'topic' && n.week === week && n.slug)
  const currentIndex = weekTopics.findIndex((t) => t.slug === slug)
  const prevTopic = currentIndex > 0 ? weekTopics[currentIndex - 1] : null
  const nextTopic = currentIndex < weekTopics.length - 1 ? weekTopics[currentIndex + 1] : null

  let Content: React.ComponentType
  try {
    Content = (await import(`@/content/weeks/week-${week}/${slug}.mdx`)).default
  } catch {
    return (
      <div>
        <nav className="flex items-center gap-2 text-sm mb-6" style={{ color: 'var(--muted)' }}>
          <Link href="/" className="hover:underline">홈</Link>
          <span>/</span>
          <Link href={`/week/${week}`} className="hover:underline">{week}주차</Link>
          <span>/</span>
          <span style={{ color: 'var(--foreground)' }}>{topic.label}</span>
        </nav>
        <h1 className="text-2xl font-bold mb-4">{topic.label}</h1>
        <div className="p-6 rounded-xl border" style={{ background: 'color-mix(in srgb, var(--week-1) 8%, var(--surface))', borderColor: 'var(--border)' }}>
          <p style={{ color: 'var(--muted)' }}>
            이 토픽의 콘텐츠가 아직 준비되지 않았습니다. 곧 업데이트될 예정입니다.
          </p>
        </div>
      </div>
    )
  }

  return (
    <div>
      <HashScroll />
      {/* Breadcrumb */}
      <nav className="flex items-center gap-2 text-[13px] mb-5" style={{ color: 'var(--muted)' }}>
        <Link href="/" className="hover:underline">홈</Link>
        <span>/</span>
        <Link href={`/week/${week}`} className="hover:underline">{week}주차</Link>
        <span>/</span>
        <span style={{ color: 'var(--foreground)' }}>{topic.label}</span>
      </nav>

      {/* Learning Journey */}
      <LearningJourney
        path={learningPath}
        currentTopicId={topic.id}
        anchors={topicAnchors}
        domains={graph.domains}
      />

      {/* Content with AnchorProvider for margin notes */}
      <AnchorProvider topicId={topic.id} anchors={topicAnchors} nodes={graph.nodes}>
        <div className="content-with-margin">
          <article className="prose prose-gray dark:prose-invert max-w-none prose-col">
            <Content />
          </article>
        </div>
      </AnchorProvider>

      {/* Leads-To Cards */}
      <LeadsTo
        anchors={topicAnchors}
        currentTopicId={topic.id}
        nodes={graph.nodes}
      />

      {/* Prev/Next navigation */}
      <nav className="flex justify-between items-center mt-8 pt-5 border-t" style={{ borderColor: 'var(--border)' }}>
        {prevTopic ? (
          <Link
            href={`/week/${week}/${prevTopic.slug}`}
            className="flex flex-col gap-1 text-sm group"
          >
            <span className="text-xs" style={{ color: 'var(--muted)' }}>← 이전</span>
            <span className="font-medium group-hover:underline" style={{ color: 'var(--accent)' }}>{prevTopic.label}</span>
          </Link>
        ) : <div />}
        {nextTopic ? (
          <Link
            href={`/week/${week}/${nextTopic.slug}`}
            className="flex flex-col gap-1 text-sm text-right group"
          >
            <span className="text-xs" style={{ color: 'var(--muted)' }}>다음 →</span>
            <span className="font-medium group-hover:underline" style={{ color: 'var(--accent)' }}>{nextTopic.label}</span>
          </Link>
        ) : (
          <Link
            href={`/week/${week}`}
            className="flex flex-col gap-1 text-sm text-right group"
          >
            <span className="text-xs" style={{ color: 'var(--muted)' }}>완료 →</span>
            <span className="font-medium group-hover:underline" style={{ color: 'var(--accent)' }}>{week}주차 개요</span>
          </Link>
        )}
      </nav>
    </div>
  )
}

export function generateStaticParams() {
  const graph = loadCurriculumGraph()
  return graph.nodes
    .filter((n) => n.type === 'topic' && n.slug)
    .map((n) => ({ weekNum: String(n.week), slug: n.slug! }))
}
