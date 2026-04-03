import { notFound } from 'next/navigation'
import Link from 'next/link'
import { loadCurriculumGraph } from '@/lib/load-content'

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

  let Content: React.ComponentType
  try {
    Content = (await import(`@/content/weeks/week-${week}/${slug}.mdx`)).default
  } catch {
    return (
      <div className="max-w-3xl mx-auto">
        <div className="mb-4">
          <Link href={`/week/${week}`} className="text-sm text-blue-500 hover:underline">
            ← {week}주차로 돌아가기
          </Link>
        </div>
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white mb-4">
          {topic.label}
        </h1>
        <div className="p-6 bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-800 rounded-lg">
          <p className="text-yellow-700 dark:text-yellow-300">
            이 토픽의 콘텐츠가 아직 준비되지 않았습니다.
          </p>
          <p className="text-sm text-yellow-600 dark:text-yellow-400 mt-1">
            곧 업데이트될 예정입니다.
          </p>
        </div>
      </div>
    )
  }

  return (
    <div className="max-w-3xl mx-auto">
      <div className="mb-4">
        <Link href={`/week/${week}`} className="text-sm text-blue-500 hover:underline">
          ← {week}주차로 돌아가기
        </Link>
      </div>
      <article className="prose prose-gray dark:prose-invert max-w-none">
        <Content />
      </article>
    </div>
  )
}

export function generateStaticParams() {
  const graph = loadCurriculumGraph()
  return graph.nodes
    .filter((n) => n.type === 'topic' && n.slug)
    .map((n) => ({ weekNum: String(n.week), slug: n.slug! }))
}
