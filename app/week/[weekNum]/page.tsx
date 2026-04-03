import Link from 'next/link'
import { loadCurriculumGraph, loadQA } from '@/lib/load-content'
import { QAAccordion } from '@/components/QAAccordion'

interface Props {
  params: Promise<{ weekNum: string }>
}

export default async function WeekPage({ params }: Props) {
  const { weekNum } = await params
  const week = parseInt(weekNum, 10)
  const graph = loadCurriculumGraph()
  const qa = loadQA(week)

  const weekNode = graph.nodes.find((n) => n.id === `w${week}`)
  const topics = graph.nodes.filter((n) => n.type === 'topic' && n.week === week)

  if (!weekNode) {
    return <div className="text-red-500">주차를 찾을 수 없습니다.</div>
  }

  return (
    <div className="max-w-3xl mx-auto">
      <div className="mb-8">
        <div className="text-sm text-gray-400 mb-1">Week {week}</div>
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
          {weekNode.subtitle}
        </h1>
      </div>

      {/* Topics */}
      <section className="mb-8">
        <h2 className="text-lg font-semibold text-gray-800 dark:text-gray-200 mb-3">학습 토픽</h2>
        <div className="space-y-2">
          {topics.map((topic) => (
            <Link
              key={topic.id}
              href={`/week/${week}/${topic.slug}`}
              className="block p-4 bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 hover:border-blue-300 transition-colors"
            >
              <div className="flex items-center gap-2">
                {topic.required && (
                  <span className="text-xs bg-blue-100 dark:bg-blue-900 text-blue-700 dark:text-blue-300 px-2 py-0.5 rounded">필수</span>
                )}
                <span className="font-medium text-gray-900 dark:text-white">{topic.label}</span>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* Slides link */}
      <section className="mb-8">
        <h2 className="text-lg font-semibold text-gray-800 dark:text-gray-200 mb-3">발표자료</h2>
        <Link
          href={`/slides/${week}`}
          className="inline-flex items-center gap-2 px-4 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition-colors"
        >
          {week}주차 발표자료 보기
        </Link>
      </section>

      {/* Q&A */}
      {qa.length > 0 && (
        <section>
          <h2 className="text-lg font-semibold text-gray-800 dark:text-gray-200 mb-3">
            예상 질문 ({qa.length}개)
          </h2>
          <QAAccordion questions={qa} />
        </section>
      )}
    </div>
  )
}

export function generateStaticParams() {
  return [1, 2, 3, 4, 5, 6].map((weekNum) => ({ weekNum: String(weekNum) }))
}
