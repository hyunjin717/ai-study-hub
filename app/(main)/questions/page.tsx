import { loadQA } from '@/lib/load-content'
import { QAAccordion } from '@/components/QAAccordion'

export default function QuestionsPage() {
  const weeks = [1, 2, 3, 4, 5, 6]
  const qaByWeek = weeks.map((w) => ({ week: w, questions: loadQA(w) })).filter((w) => w.questions.length > 0)

  const totalQuestions = qaByWeek.reduce((sum, w) => sum + w.questions.length, 0)

  const WEEK_TITLES: Record<number, string> = {
    1: 'AI / ML / DL 기초',
    2: '신경망 구조 & 학습 원리',
    3: 'Vision AI 기초',
    4: 'Vision AI 심화',
    5: 'NLP 기초 & Attention',
    6: 'Transformer 원리',
  }

  return (
    <div className="max-w-3xl mx-auto">
      <h1 className="text-2xl font-bold mb-2" style={{ color: 'var(--foreground)' }}>
        예상 질문
      </h1>
      <p className="text-sm mb-6" style={{ color: 'var(--muted)' }}>
        전체 {totalQuestions}개 질문. 교수님이 물어볼 만한 통찰력 있는 질문과 모범 답변입니다.
      </p>

      {/* Quick nav */}
      <div className="flex flex-wrap gap-2 mb-8">
        {qaByWeek.map(({ week, questions }) => (
          <a
            key={week}
            href={`#week-${week}`}
            className="px-3 py-1.5 rounded-lg text-sm font-medium transition-colors hover:opacity-80"
            style={{
              background: `color-mix(in srgb, var(--week-${week}, var(--accent)) 15%, transparent)`,
              color: `var(--week-${week}, var(--accent))`,
            }}
          >
            {week}주차 ({questions.length})
          </a>
        ))}
      </div>

      {/* Questions by week */}
      {qaByWeek.map(({ week, questions }) => (
        <section key={week} id={`week-${week}`} className="mb-10">
          <div className="flex items-baseline gap-3 mb-4">
            <h2 className="text-lg font-semibold" style={{ color: 'var(--foreground)' }}>
              {week}주차
            </h2>
            <span className="text-sm" style={{ color: 'var(--muted)' }}>
              {WEEK_TITLES[week]} · {questions.length}개
            </span>
          </div>
          <QAAccordion questions={questions} />
        </section>
      ))}

      {qaByWeek.length === 0 && (
        <p style={{ color: 'var(--muted)' }}>아직 생성된 질문이 없습니다.</p>
      )}
    </div>
  )
}
