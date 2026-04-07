import fs from 'fs'
import path from 'path'
import yaml from 'js-yaml'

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

export interface QAEntry {
  question: string
  type: string
  answer: string
  sources?: string[]
  difficulty: 'basic' | 'intermediate' | 'advanced'
  key_insight?: string
  topics?: string[]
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
