import { CurriculumMap } from '@/components/CurriculumMap'
import { loadCurriculumGraph } from '@/lib/load-content'

export default function HomePage() {
  const graph = loadCurriculumGraph()

  return (
    <div className="max-w-6xl mx-auto">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
          AI / ML / DL 학습 지도
        </h1>
        <p className="text-gray-500 dark:text-gray-400 mt-1">
          6주 커리큘럼의 전체 그림. 노드를 클릭하면 해당 학습 페이지로 이동합니다.
        </p>
      </div>

      <CurriculumMap
        graphNodes={graph.nodes}
        graphEdges={graph.edges}
      />

      <div className="mt-6 grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
        {[1, 2, 3, 4, 5, 6].map((week) => {
          const weekNode = graph.nodes.find((n) => n.id === `w${week}`)
          const topicCount = graph.nodes.filter((n) => n.type === 'topic' && n.week === week).length
          return (
            <a
              key={week}
              href={`/week/${week}`}
              className="block p-4 bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 hover:border-blue-300 transition-colors"
            >
              <div className="text-sm font-semibold text-gray-900 dark:text-white">
                {weekNode?.label}
              </div>
              <div className="text-xs text-gray-500 mt-1">
                {weekNode?.subtitle}
              </div>
              <div className="text-xs text-gray-400 mt-2">
                {topicCount}개 토픽
              </div>
            </a>
          )
        })}
      </div>
    </div>
  )
}
