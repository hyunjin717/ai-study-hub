import fs from 'fs'
import path from 'path'
import yaml from 'js-yaml'
import { LecturePlanSchema, type LecturePlan } from './lecture-types'

const CONTENT_DIR = path.join(process.cwd(), 'content')

export interface GlossaryEntry {
  id: string
  term: string
  definition: string
  weeks: number[]
  related?: string[]
  sources?: Array<{ id: string }>
}

export interface BibliographyEntry {
  id: string
  type: string
  title: string
  authors: string[]
  year: number
  url: string
  accessed?: string
}

export interface SectionRef {
  slug: string
  week: number
  heading: string
  label: string
}

export interface QAEntry {
  id: string
  question: string
  type: string
  answer: string
  sources?: string[]
  difficulty: 'basic' | 'intermediate' | 'advanced'
  key_insight?: string
  topics?: string[]
  section_refs?: SectionRef[]
}

export interface CurriculumNode {
  id: string
  type: 'week' | 'topic'
  label: string
  subtitle?: string
  week: number
  slug?: string
  required?: boolean
  domain?: string
}

export interface CurriculumEdge {
  source: string
  target: string
}

export interface ConceptBridge {
  source: string
  target: string
  concept: string
  how: string
}

export interface DomainInfo {
  id: string
  label: string
  subtitle: string
  color: string
  icon: string
  weeks: number[]
}

export interface CurriculumGraph {
  domains: DomainInfo[]
  domainEdges: CurriculumEdge[]
  nodes: CurriculumNode[]
  edges: CurriculumEdge[]
  conceptBridges?: ConceptBridge[]
}

function loadYaml<T>(filename: string): T {
  const filepath = path.join(CONTENT_DIR, filename)
  const raw = fs.readFileSync(filepath, 'utf-8')
  return yaml.load(raw) as T
}

function loadJson<T>(filename: string): T {
  const filepath = path.join(CONTENT_DIR, filename)
  const raw = fs.readFileSync(filepath, 'utf-8')
  return JSON.parse(raw) as T
}

export function loadGlossary(): GlossaryEntry[] {
  return loadYaml<GlossaryEntry[]>('glossary.yaml')
}

export function loadBibliography(): BibliographyEntry[] {
  return loadYaml<BibliographyEntry[]>('bibliography.yaml')
}

export function loadQA(weekNum: number): QAEntry[] {
  try {
    const raw = loadYaml<QAEntry[] | { questions: QAEntry[] }>(`qa/week-${weekNum}.yaml`)
    if (Array.isArray(raw)) return raw
    if (raw && 'questions' in raw) return raw.questions
    return []
  } catch {
    return []
  }
}

export function loadCurriculumGraph(): CurriculumGraph {
  return loadJson<CurriculumGraph>('curriculum-graph.json')
}

export interface SlideMetadataRaw {
  topic: string
  title: string
  week?: number
  generatedAt?: string
  sections: Array<{
    id: string
    heading: string
    type: string
    mdxHeading: string
    bullets?: string[]
    speakerNote: string
    image?: { source: string; path?: string; prompt?: string }
  }>
  connections?: {
    keywords: string[]
    nextWeek?: { week: number; topics: string[]; bridge: string }
  }
  qa?: Array<{ question: string; answer: string; difficulty: string }>
}

export function loadSlideMetadata(weekNum: number): SlideMetadataRaw | null {
  try {
    return loadJson<SlideMetadataRaw>(`slides/week-${weekNum}.json`)
  } catch {
    return null
  }
}

// === Context Anchors (학습 맥락 시스템) ===

export interface ContextAnchor {
  id: string
  source: { topic: string; section: string }
  target: { topic: string; section: string }
  bridge: string
  direction: 'builds-on' | 'leads-to' | 'parallels'
}

export interface DerivedBridge {
  sourceTopic: string
  targetTopic: string
  summary: string
  anchorCount: number
}

let _anchorCache: ContextAnchor[] | null = null

export function loadContextAnchors(): ContextAnchor[] {
  if (_anchorCache) return _anchorCache
  try {
    const data = loadYaml<{ anchors: ContextAnchor[] }>('context-anchors.yaml')
    _anchorCache = data.anchors || []
    return _anchorCache
  } catch {
    return []
  }
}

export function getAnchorsForTopic(topicId: string): ContextAnchor[] {
  const all = loadContextAnchors()
  return all.filter(a => a.source.topic === topicId || a.target.topic === topicId)
}

export function getAnchorsForSection(topicId: string, sectionSlug: string): ContextAnchor[] {
  const all = loadContextAnchors()
  return all.filter(a =>
    (a.source.topic === topicId && a.source.section === sectionSlug) ||
    (a.target.topic === topicId && a.target.section === sectionSlug)
  )
}

export function getLearningPath(topicId: string): CurriculumNode[] {
  const graph = loadCurriculumGraph()
  const topicNode = graph.nodes.find(n => n.id === topicId)
  if (!topicNode) return []

  // Build adjacency (reverse: find predecessors)
  const predecessors = new Map<string, string[]>()
  for (const edge of graph.edges) {
    const existing = predecessors.get(edge.target) || []
    existing.push(edge.source)
    predecessors.set(edge.target, existing)
  }

  // BFS backwards to find path, prefer same domain, longest path
  const visited = new Set<string>()
  const path: CurriculumNode[] = []

  function findPath(nodeId: string): CurriculumNode[] {
    const node = graph.nodes.find(n => n.id === nodeId)
    if (!node || node.type !== 'topic' || visited.has(nodeId)) return []
    visited.add(nodeId)

    const preds = predecessors.get(nodeId) || []
    const topicPreds = preds
      .map(id => graph.nodes.find(n => n.id === id))
      .filter((n): n is CurriculumNode => !!n && n.type === 'topic')

    if (topicPreds.length === 0) return [node]

    // Prefer same domain, then longest path
    const sameDomain = topicPreds.filter(p => p.domain === topicNode?.domain)
    const candidates = sameDomain.length > 0 ? sameDomain : topicPreds

    let longestPath: CurriculumNode[] = []
    for (const pred of candidates) {
      const p = findPath(pred.id)
      if (p.length > longestPath.length) longestPath = p
    }

    return [...longestPath, node]
  }

  return findPath(topicId)
}

export function getDerivedBridges(): DerivedBridge[] {
  const anchors = loadContextAnchors()
  const pairMap = new Map<string, { summary: string; count: number }>()

  for (const a of anchors) {
    const key = `${a.source.topic}::${a.target.topic}`
    const existing = pairMap.get(key)
    if (existing) {
      existing.count++
    } else {
      pairMap.set(key, { summary: a.bridge, count: 1 })
    }
  }

  return Array.from(pairMap.entries()).map(([key, val]) => {
    const [sourceTopic, targetTopic] = key.split('::')
    return { sourceTopic, targetTopic, summary: val.summary, anchorCount: val.count }
  })
}

export function loadLecturePlan(weekNum: number): LecturePlan | null {
  try {
    const raw = loadJson<unknown>(`lectures/week-${weekNum}.json`)
    return LecturePlanSchema.parse(raw)
  } catch {
    return null
  }
}
