'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { loadProgress } from '@/lib/progress'
import type { CurriculumNode, DomainInfo, CurriculumEdge } from '@/lib/load-content'

interface DomainClusterMapProps {
  domains: DomainInfo[]
  domainEdges: CurriculumEdge[]
  nodes: CurriculumNode[]
}

function DomainArrow({ from, to, layout }: { from: string; to: string; layout: 'right' | 'down-left' | 'down-right' | 'cross' }) {
  const arrowColor = 'var(--border)'
  if (layout === 'right') {
    return (
      <div className="hidden md:flex items-center justify-center px-2">
        <svg width="40" height="24" viewBox="0 0 40 24">
          <path d="M0 12 L30 12" stroke={arrowColor} strokeWidth="2" fill="none" />
          <path d="M26 6 L34 12 L26 18" stroke={arrowColor} strokeWidth="2" fill="none" />
        </svg>
      </div>
    )
  }
  return null
}

function TopicItem({ node, completed, isCurrent, domainColor }: {
  node: CurriculumNode
  completed: boolean
  isCurrent: boolean
  domainColor: string
}) {
  const isDone = completed

  return (
    <Link
      href={`/week/${node.week}/${node.slug}`}
      className="group flex items-center gap-2.5 px-3 py-2 rounded-lg transition-all text-sm"
      style={{
        background: isCurrent
          ? `color-mix(in srgb, ${domainColor} 12%, transparent)`
          : isDone
            ? 'color-mix(in srgb, #22c55e 8%, transparent)'
            : 'transparent',
        border: isCurrent
          ? `1.5px solid ${domainColor}`
          : isDone
            ? '1.5px solid color-mix(in srgb, #22c55e 30%, transparent)'
            : '1.5px solid transparent',
      }}
    >
      {/* Status indicator */}
      <span
        className="w-5 h-5 rounded-full flex items-center justify-center shrink-0 text-[10px] font-bold"
        style={{
          background: isDone
            ? '#22c55e'
            : isCurrent
              ? domainColor
              : 'var(--surface-hover)',
          color: isDone || isCurrent ? 'white' : 'var(--muted)',
        }}
      >
        {isDone ? '✓' : isCurrent ? '▶' : ''}
      </span>

      {/* Topic label */}
      <span
        className="truncate font-medium group-hover:underline"
        style={{
          color: isDone
            ? 'var(--success)'
            : isCurrent
              ? domainColor
              : 'var(--foreground)',
        }}
      >
        {node.label}
      </span>

      {/* Week badge */}
      <span
        className="ml-auto shrink-0 text-[10px] font-semibold px-1.5 py-0.5 rounded-full"
        style={{
          background: 'var(--surface-hover)',
          color: 'var(--muted)',
        }}
      >
        W{node.week}
      </span>
    </Link>
  )
}

function DomainCard({ domain, topics, weekNodeMap, completed, currentTopic, isStart }: {
  domain: DomainInfo
  topics: CurriculumNode[]
  weekNodeMap: Map<number, CurriculumNode>
  completed: string[]
  currentTopic: string | null
  isStart?: boolean
}) {
  const completedCount = topics.filter(t => completed.includes(t.id)).length
  const progress = topics.length > 0 ? completedCount / topics.length : 0

  return (
    <div
      className="rounded-2xl border overflow-hidden transition-shadow hover:shadow-lg"
      style={{
        borderColor: isStart
          ? `color-mix(in srgb, ${domain.color} 50%, var(--border))`
          : `color-mix(in srgb, ${domain.color} 30%, var(--border))`,
        background: 'var(--surface)',
        boxShadow: isStart ? `0 0 0 1px color-mix(in srgb, ${domain.color} 20%, transparent), 0 4px 12px color-mix(in srgb, ${domain.color} 10%, transparent)` : undefined,
      }}
    >
      {/* Domain header */}
      <div
        className="px-5 py-4 flex items-center gap-3"
        style={{
          background: `color-mix(in srgb, ${domain.color} 8%, var(--surface))`,
          borderBottom: `1px solid color-mix(in srgb, ${domain.color} 20%, var(--border))`,
        }}
      >
        <span className="text-2xl">{domain.icon}</span>
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <h3 className="font-bold text-base" style={{ color: domain.color }}>
              {domain.label}
            </h3>
            {isStart && completedCount === 0 && (
              <span
                className="text-[10px] font-bold px-2 py-0.5 rounded-full animate-pulse"
                style={{
                  background: domain.color,
                  color: 'white',
                }}
              >
                여기서 시작
              </span>
            )}
          </div>
          <p className="text-xs truncate" style={{ color: 'var(--muted)' }}>
            {domain.subtitle}
          </p>
        </div>
        <div className="ml-auto text-right shrink-0">
          <span className="text-xs font-semibold" style={{ color: domain.color }}>
            {completedCount}/{topics.length}
          </span>
        </div>
      </div>

      {/* Topics list grouped by week */}
      <div className="px-3 py-2">
        {domain.weeks.map(weekNum => {
          const weekNode = weekNodeMap.get(weekNum)
          const weekTopics = topics.filter(t => t.week === weekNum)
          if (weekTopics.length === 0) return null
          return (
            <div key={weekNum}>
              <Link
                href={`/week/${weekNum}`}
                className="flex items-center gap-2 px-3 py-2 rounded-lg mb-0.5 transition-colors group"
                style={{
                  background: `color-mix(in srgb, ${domain.color} 5%, transparent)`,
                }}
              >
                <span
                  className="text-[10px] font-bold px-1.5 py-0.5 rounded shrink-0"
                  style={{ background: domain.color, color: 'white' }}
                >
                  {weekNum}주차
                </span>
                <span
                  className="text-xs font-medium truncate group-hover:underline"
                  style={{ color: domain.color }}
                >
                  {weekNode?.subtitle || ''}
                </span>
                <span
                  className="ml-auto text-[10px] shrink-0 opacity-0 group-hover:opacity-100 transition-opacity"
                  style={{ color: 'var(--muted)' }}
                >
                  개요 →
                </span>
              </Link>
              <div className="space-y-0.5 mb-1">
                {weekTopics.map(topic => (
                  <TopicItem
                    key={topic.id}
                    node={topic}
                    completed={completed.includes(topic.id)}
                    isCurrent={currentTopic === topic.id}
                    domainColor={domain.color}
                  />
                ))}
              </div>
            </div>
          )
        })}
      </div>

      {/* Progress bar */}
      <div className="px-5 pb-4 pt-2">
        <div
          className="h-1.5 rounded-full overflow-hidden"
          style={{ background: 'var(--surface-hover)' }}
        >
          <div
            className="h-full rounded-full transition-all duration-700 ease-out"
            style={{
              width: `${progress * 100}%`,
              background: domain.color,
            }}
          />
        </div>
      </div>
    </div>
  )
}

export function DomainClusterMap({ domains, domainEdges, nodes }: DomainClusterMapProps) {
  const [completed, setCompleted] = useState<string[]>([])
  const [currentTopic, setCurrentTopic] = useState<string | null>(null)

  useEffect(() => {
    const state = loadProgress()
    setCompleted(state.completed)
    setCurrentTopic(state.current)
  }, [])

  const topics = nodes.filter(n => n.type === 'topic')
  const weekNodeMap = new Map(
    nodes.filter(n => n.type === 'week').map(n => [n.week, n])
  )
  const totalTopics = topics.length
  const totalCompleted = topics.filter(t => completed.includes(t.id)).length
  const overallProgress = totalTopics > 0 ? totalCompleted / totalTopics : 0

  const getTopicsForDomain = (domainId: string) =>
    topics.filter(t => t.domain === domainId)

  return (
    <div>
      {/* Overall progress */}
      <div
        className="mb-6 p-4 rounded-xl flex items-center gap-4"
        style={{ background: 'var(--surface)', border: '1px solid var(--border)' }}
      >
        <div className="min-w-0">
          <span className="text-sm font-semibold" style={{ color: 'var(--foreground)' }}>
            전체 진행률
          </span>
          <span className="text-sm ml-2" style={{ color: 'var(--muted)' }}>
            {totalCompleted}/{totalTopics} 토픽 완료
          </span>
        </div>
        <div className="flex-1 min-w-[120px]">
          <div className="h-2 rounded-full overflow-hidden" style={{ background: 'var(--surface-hover)' }}>
            <div
              className="h-full rounded-full transition-all duration-700"
              style={{
                width: `${overallProgress * 100}%`,
                background: 'linear-gradient(90deg, #3b82f6, #8b5cf6, #ec4899, #22c55e)',
              }}
            />
          </div>
        </div>
        <span className="text-sm font-bold shrink-0" style={{ color: 'var(--accent)' }}>
          {Math.round(overallProgress * 100)}%
        </span>
      </div>

      {/* Domain cluster grid */}
      <div className="grid grid-cols-1 md:grid-cols-[1fr_auto_1fr] gap-4 items-start relative">
        {/* Row 1: ML 기초 → 신경망 원리 */}
        <DomainCard
          domain={domains[0]}
          topics={getTopicsForDomain(domains[0].id)}
          weekNodeMap={weekNodeMap}
          completed={completed}
          currentTopic={currentTopic}
          isStart
        />

        {/* Horizontal flow arrow: ML기초 → 신경망 */}
        <div className="hidden md:flex items-center justify-center self-center">
          <svg width="48" height="32" viewBox="0 0 48 32">
            <defs>
              <marker id="ah-right" markerWidth="8" markerHeight="6" refX="8" refY="3" orient="auto">
                <polygon points="0 0, 8 3, 0 6" fill="#8b5cf6" opacity="0.6" />
              </marker>
            </defs>
            <path d="M4 16 L36 16" stroke="#8b5cf6" strokeWidth="2" fill="none" opacity="0.5" markerEnd="url(#ah-right)" />
          </svg>
        </div>
        {/* Mobile: down arrow */}
        <div className="md:hidden flex justify-center">
          <svg width="24" height="28" viewBox="0 0 24 28">
            <path d="M12 2 L12 20 M7 16 L12 24 L17 16" stroke="var(--muted)" strokeWidth="1.5" fill="none" opacity="0.5" />
          </svg>
        </div>

        <DomainCard
          domain={domains[1]}
          topics={getTopicsForDomain(domains[1].id)}
          weekNodeMap={weekNodeMap}
          completed={completed}
          currentTopic={currentTopic}
        />

        {/* Branching flow arrows: 신경망 → Vision + NLP */}
        <div className="hidden md:block md:col-span-3 py-1">
          <svg width="100%" height="40" viewBox="0 0 800 40" preserveAspectRatio="xMidYMid meet" className="overflow-visible">
            <defs>
              <marker id="ah-pink" markerWidth="8" markerHeight="6" refX="8" refY="3" orient="auto">
                <polygon points="0 0, 8 3, 0 6" fill="#ec4899" opacity="0.6" />
              </marker>
              <marker id="ah-green" markerWidth="8" markerHeight="6" refX="8" refY="3" orient="auto">
                <polygon points="0 0, 8 3, 0 6" fill="#22c55e" opacity="0.6" />
              </marker>
            </defs>
            <path d="M520 0 C520 20, 250 20, 250 40" stroke="#ec4899" strokeWidth="2" fill="none" opacity="0.4" markerEnd="url(#ah-pink)" />
            <path d="M520 0 C520 20, 570 20, 570 40" stroke="#22c55e" strokeWidth="2" fill="none" opacity="0.4" markerEnd="url(#ah-green)" />
            <text x="400" y="22" textAnchor="middle" fill="var(--muted)" fontSize="10" fontWeight="500" opacity="0.7">선행 지식 흐름</text>
          </svg>
        </div>

        {/* Mobile: down arrows for branching */}
        <div className="md:hidden flex justify-center">
          <svg width="24" height="28" viewBox="0 0 24 28">
            <path d="M12 2 L12 20 M7 16 L12 24 L17 16" stroke="var(--muted)" strokeWidth="1.5" fill="none" opacity="0.5" />
          </svg>
        </div>

        {/* Row 2: Vision AI, NLP & Transformer */}
        <DomainCard
          domain={domains[2]}
          topics={getTopicsForDomain(domains[2].id)}
          weekNodeMap={weekNodeMap}
          completed={completed}
          currentTopic={currentTopic}
        />

        {/* Cross-connection: Vision ↔ NLP */}
        <div className="hidden md:flex items-center justify-center self-center">
          <svg width="48" height="32" viewBox="0 0 48 32">
            <path d="M4 16 L44 16" stroke="var(--muted)" strokeWidth="1" fill="none" opacity="0.3" strokeDasharray="3 3" />
          </svg>
        </div>

        <DomainCard
          domain={domains[3]}
          topics={getTopicsForDomain(domains[3].id)}
          weekNodeMap={weekNodeMap}
          completed={completed}
          currentTopic={currentTopic}
        />
      </div>

      {/* Cross-domain connections note */}
      <div
        className="mt-4 px-4 py-3 rounded-lg text-xs"
        style={{ background: 'var(--surface-hover)', color: 'var(--muted)' }}
      >
        <span className="font-semibold">💡 도메인 간 연결:</span>{' '}
        신경망의 역전파 → NLP의 RNN, Vision의 ResNet → Transformer의 Residual Connection 등
        도메인을 넘나드는 개념적 연결이 있습니다.
      </div>
    </div>
  )
}
