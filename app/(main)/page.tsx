import { DomainClusterMap } from '@/components/DomainClusterMap'
import { ConceptBridgeCards } from '@/components/ConceptBridgeCards'
import { loadCurriculumGraph } from '@/lib/load-content'

export default function HomePage() {
  const graph = loadCurriculumGraph()

  return (
    <div className="max-w-5xl mx-auto">
      <div className="mb-6">
        <h1 className="text-2xl font-bold" style={{ color: 'var(--foreground)' }}>
          AI / ML / DL 학습 지도
        </h1>
        <p className="mt-1" style={{ color: 'var(--muted)' }}>
          4개 도메인으로 보는 전체 그림. 토픽을 클릭하면 학습 페이지로 이동합니다.
        </p>
      </div>

      <DomainClusterMap
        domains={graph.domains}
        domainEdges={graph.domainEdges}
        nodes={graph.nodes}
      />

      <ConceptBridgeCards
        bridges={graph.conceptBridges || []}
        nodes={graph.nodes}
        domains={graph.domains}
      />
    </div>
  )
}
