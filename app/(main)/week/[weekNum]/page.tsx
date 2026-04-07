import Link from 'next/link'
import { loadCurriculumGraph, loadQA } from '@/lib/load-content'
import { QAAccordion } from '@/components/QAAccordion'
import { WeekConnectionMap } from '@/components/WeekConnectionMap'

interface Props {
  params: Promise<{ weekNum: string }>
}

const WEEK_COLORS = [
  '#3b82f6', '#8b5cf6', '#ec4899', '#f97316', '#22c55e', '#eab308',
]

export default async function WeekPage({ params }: Props) {
  const { weekNum } = await params
  const week = parseInt(weekNum, 10)
  const graph = loadCurriculumGraph()
  const qa = loadQA(week)

  const weekNode = graph.nodes.find((n) => n.id === `w${week}`)
  const topics = graph.nodes.filter((n) => n.type === 'topic' && n.week === week)
  const color = WEEK_COLORS[(week - 1) % 6]

  if (!weekNode) {
    return <div style={{ color: 'var(--muted)' }}>주차를 찾을 수 없습니다.</div>
  }

  return (
    <div>
      {/* Breadcrumb */}
      <nav className="flex items-center gap-2 text-sm mb-6" style={{ color: 'var(--muted)' }}>
        <Link href="/" className="hover:underline">홈</Link>
        <span>/</span>
        <span style={{ color: 'var(--foreground)' }}>{weekNode.label}</span>
      </nav>

      {/* Week header */}
      <div className="mb-8">
        <div className="flex items-center gap-3 mb-2">
          <span
            className="w-3 h-3 rounded-full"
            style={{ backgroundColor: color }}
          />
          <span className="text-sm font-medium" style={{ color }}>
            Week {week}
          </span>
        </div>
        <h1 className="text-3xl font-bold tracking-tight mb-2">
          {weekNode.subtitle}
        </h1>
        <p className="text-sm" style={{ color: 'var(--muted)' }}>
          {topics.length}개 토픽 · {topics.filter((t) => t.required).length}개 필수
        </p>
      </div>

      {/* Connection Map */}
      {graph.conceptBridges && graph.conceptBridges.length > 0 && (
        <WeekConnectionMap
          currentWeek={week}
          nodes={graph.nodes}
          conceptBridges={graph.conceptBridges}
          domains={graph.domains}
        />
      )}

      {/* Topics */}
      <section className="mb-10">
        <h2 className="text-lg font-semibold mb-4">학습 토픽</h2>
        <div className="space-y-2">
          {topics.map((topic, i) => (
            <Link
              key={topic.id}
              href={topic.slug ? `/week/${week}/${topic.slug}` : `/week/${week}`}
              className="flex items-center gap-3 p-4 rounded-xl border transition-all hover:shadow-sm"
              style={{
                background: 'var(--surface)',
                borderColor: 'var(--border)',
              }}
            >
              <span
                className="flex items-center justify-center w-7 h-7 rounded-lg text-xs font-bold text-white shrink-0"
                style={{ backgroundColor: color }}
              >
                {i + 1}
              </span>
              <div className="flex-1 min-w-0">
                <span className="font-medium text-[15px] block truncate">
                  {topic.label}
                </span>
              </div>
              {topic.required && (
                <span
                  className="text-xs font-medium px-2 py-0.5 rounded-full shrink-0"
                  style={{ background: 'var(--accent-light)', color: 'var(--accent)' }}
                >
                  필수
                </span>
              )}
              <span style={{ color: 'var(--muted)' }}>→</span>
            </Link>
          ))}
        </div>
      </section>

      {/* Slides link */}
      <section className="mb-10">
        <h2 className="text-lg font-semibold mb-4">발표자료</h2>
        <Link
          href={`/present/${week}`}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-white text-sm font-medium transition-opacity hover:opacity-90"
          style={{ backgroundColor: color }}
        >
          📊 {week}주차 발표자료 보기
        </Link>
      </section>

      {/* Q&A */}
      {qa.length > 0 && (
        <section>
          <h2 className="text-lg font-semibold mb-4">
            예상 질문
            <span className="ml-2 text-sm font-normal" style={{ color: 'var(--muted)' }}>
              {qa.length}개
            </span>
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
