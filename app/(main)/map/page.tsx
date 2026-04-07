import { ConceptMap } from '@/components/ConceptMap'
import { loadCurriculumGraph } from '@/lib/load-content'
import Link from 'next/link'

export default function MapPage() {
  const graph = loadCurriculumGraph()

  return (
    <div className="max-w-6xl mx-auto">
      <div className="mb-5">
        <div className="flex items-center gap-3 mb-1">
          <Link
            href="/"
            className="text-sm font-medium hover:underline"
            style={{ color: 'var(--muted)' }}
          >
            홈
          </Link>
          <span style={{ color: 'var(--muted)' }}>/</span>
          <span className="text-sm font-medium" style={{ color: 'var(--foreground)' }}>
            개념 지도
          </span>
        </div>
        <h1 className="text-2xl font-bold" style={{ color: 'var(--foreground)' }}>
          개념 연결 지도
        </h1>
        <p className="mt-1 text-sm" style={{ color: 'var(--muted)' }}>
          위에서 아래로 학습 순서를 따라가며, 개념 간 연결을 탐색할 수 있습니다.
          노드에 마우스를 올리면 관련 개념 다리가 강조됩니다.
        </p>
      </div>

      <ConceptMap
        graphNodes={graph.nodes}
        graphEdges={graph.edges}
        domains={graph.domains}
        conceptBridges={graph.conceptBridges || []}
      />
    </div>
  )
}
