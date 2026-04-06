import Link from 'next/link'
import { loadCurriculumGraph } from '@/lib/load-content'

export default function PresentDashboard() {
  const graph = loadCurriculumGraph()

  const weekNodes = graph.nodes
    .filter(n => n.type === 'week')
    .sort((a, b) => a.week - b.week)

  const topicsByWeek: Record<number, typeof graph.nodes> = {}
  for (const node of graph.nodes) {
    if (node.type === 'topic' && node.slug) {
      if (!topicsByWeek[node.week]) topicsByWeek[node.week] = []
      topicsByWeek[node.week].push(node)
    }
  }

  return (
    <div style={{
      minHeight: '100vh',
      background: '#09090b',
      color: '#e4e4e7',
      padding: '48px',
    }}>
      <h1 style={{ fontSize: '36px', fontWeight: 700, marginBottom: '8px' }}>
        발표 자료
      </h1>
      <p style={{ color: '#a1a1aa', marginBottom: '48px', fontSize: '16px' }}>
        주차를 선택하면 해당 주차의 전체 발표 슬라이드로 진입합니다
      </p>

      <div style={{ display: 'flex', flexDirection: 'column', gap: '16px', maxWidth: '600px' }}>
        {weekNodes.map(weekNode => {
          const topics = topicsByWeek[weekNode.week] || []
          return (
            <Link
              key={weekNode.id}
              href={`/present/${weekNode.week}`}
              className="present-topic-link"
              style={{
                display: 'block',
                padding: '20px 24px',
                borderRadius: '12px',
                border: '1px solid #3f3f46',
                color: '#e4e4e7',
                textDecoration: 'none',
              }}
            >
              <div style={{ fontSize: '20px', fontWeight: 700, marginBottom: '6px' }}>
                Week {weekNode.week}
              </div>
              <div style={{ fontSize: '14px', color: '#a1a1aa', marginBottom: '8px' }}>
                {weekNode.subtitle || weekNode.label}
              </div>
              <div style={{ fontSize: '13px', color: '#71717a' }}>
                {topics.map(t => t.label).join(' · ')}
              </div>
            </Link>
          )
        })}
      </div>

      <div style={{ marginTop: '48px', color: '#71717a', fontSize: '13px' }}>
        단축키: ← → 슬라이드 이동 · F 전체화면 · Q Q&A · S Speaker 뷰
      </div>
    </div>
  )
}
