/**
 * 슬라이드 메타데이터 생성 스크립트
 * Claude API를 사용해 MDX 콘텐츠를 분석하고 슬라이드 메타데이터 JSON을 생성
 *
 * Usage: npx tsx scripts/gen-slide-meta.ts [weekNum]
 * Example: npx tsx scripts/gen-slide-meta.ts 1
 */

import Anthropic from '@anthropic-ai/sdk'
import fs from 'fs'
import path from 'path'
import yaml from 'js-yaml'
import { SlideMetadataSchema } from '../../lib/slide-types'

const MODEL = 'claude-sonnet-4-20250514'
const MAX_TOKENS = 8192

const CONTENT_DIR = path.join(process.cwd(), 'content')
const SLIDES_DIR = path.join(CONTENT_DIR, 'slides')

interface TopicInfo {
  week: number
  slug: string
  label: string
}

function getTopics(weekNum?: number): TopicInfo[] {
  const graphPath = path.join(CONTENT_DIR, 'curriculum-graph.json')
  const graph = JSON.parse(fs.readFileSync(graphPath, 'utf-8'))
  return graph.nodes
    .filter((n: { type: string; slug?: string; week: number }) =>
      n.type === 'topic' && n.slug && (weekNum ? n.week === weekNum : true)
    )
    .map((n: { week: number; slug: string; label: string }) => ({
      week: n.week,
      slug: n.slug,
      label: n.label,
    }))
}

function readMdx(week: number, slug: string): string {
  const mdxPath = path.join(CONTENT_DIR, 'weeks', `week-${week}`, `${slug}.mdx`)
  if (!fs.existsSync(mdxPath)) {
    throw new Error(`MDX file not found: ${mdxPath}`)
  }
  return fs.readFileSync(mdxPath, 'utf-8')
}

function readQA(week: number): string {
  const qaPath = path.join(CONTENT_DIR, 'qa', `week-${week}.yaml`)
  if (!fs.existsSync(qaPath)) return ''
  return fs.readFileSync(qaPath, 'utf-8')
}

function listExistingDiagrams(week: number): string[] {
  const diagDir = path.join(process.cwd(), 'public', 'diagrams', `week-${week}`)
  if (!fs.existsSync(diagDir)) return []
  return fs.readdirSync(diagDir).filter(f => f.endsWith('.png'))
}

async function generateMetadata(topic: TopicInfo): Promise<void> {
  const mdx = readMdx(topic.week, topic.slug)
  const qa = readQA(topic.week)
  const diagrams = listExistingDiagrams(topic.week)

  const client = new Anthropic()

  const systemPrompt = `너는 교육 콘텐츠를 발표용 슬라이드로 구조화하는 전문가야. JSON만 출력해.`

  const userPrompt = `다음 MDX 콘텐츠를 분석해서 발표 슬라이드 메타데이터를 생성해줘.

## MDX 콘텐츠

${mdx}

## Q&A YAML

${qa || '(없음)'}

## 기존 다이어그램 파일 (week-${topic.week})
${diagrams.map(d => `- /diagrams/week-${topic.week}/${d}`).join('\n') || '(없음)'}

## 요구사항

1. MDX의 ## 헤딩을 기준으로 섹션을 나눠
2. 각 섹션에 대해: 슬라이드 헤딩(발표용으로 간결하게), 타입(narrative/concept/diagram/summary), speaker note(2-3문장 한국어 발표 스크립트), 이미지 지시(기존 다이어그램 경로 또는 생성 프롬프트) 생성
3. 한 섹션이 슬라이드 한 장에 담기기 어려울 만큼 길면(h2 아래 내용이 20줄 이상) 서브 섹션으로 분할해서 여러 슬라이드로 나눠
4. Q&A YAML에서 이 토픽과 관련된 질문 3-5개를 선별. type: professor 질문을 우선. difficulty 분포를 basic/intermediate/advanced 골고루
5. 다음 주차 토픽과의 연결 포인트를 작성 (키워드 3개 + nextWeek bridge 문장)
6. 기존 다이어그램이 있으면 해당 경로를 image.path에, 없으면 image.source를 "generate"로 하고 prompt를 작성

## JSON 스키마

{
  "topic": "${topic.slug}",
  "title": "발표용 제목",
  "week": ${topic.week},
  "generatedAt": "ISO date",
  "sections": [
    {
      "id": "고유 영문 id",
      "heading": "발표용 한글 제목",
      "type": "narrative|concept|diagram|summary",
      "mdxHeading": "MDX의 원본 ## 헤딩 텍스트",
      "speakerNote": "발표 스크립트 2-3문장",
      "image": {
        "source": "existing|generate",
        "path": "/diagrams/week-N/filename.png (existing일 때)",
        "prompt": "이미지 생성 프롬프트 (generate일 때)"
      }
    }
  ],
  "connections": {
    "keywords": ["키워드1", "키워드2", "키워드3"],
    "nextWeek": {
      "week": N,
      "topics": ["topic-slug-1", "topic-slug-2"],
      "bridge": "연결 설명 문장"
    }
  },
  "qa": [
    {
      "question": "질문",
      "answer": "답변",
      "difficulty": "basic|intermediate|advanced"
    }
  ]
}

JSON만 출력해. 다른 텍스트 없이.`

  console.log(`  Calling Claude API for ${topic.slug}...`)
  const response = await client.messages.create({
    model: MODEL,
    max_tokens: MAX_TOKENS,
    system: systemPrompt,
    messages: [{ role: 'user', content: userPrompt }],
  })

  const text = response.content
    .filter((c): c is Anthropic.TextBlock => c.type === 'text')
    .map(c => c.text)
    .join('')

  // Extract JSON from response (handle markdown code blocks)
  let jsonStr = text.trim()
  if (jsonStr.startsWith('```')) {
    jsonStr = jsonStr.replace(/^```(?:json)?\n?/, '').replace(/\n?```$/, '')
  }

  let parsed: unknown
  try {
    parsed = JSON.parse(jsonStr)
  } catch (e) {
    console.error(`  ✗ Invalid JSON response for ${topic.slug}:`, (e as Error).message)
    console.error(`  Response preview: ${jsonStr.slice(0, 200)}...`)
    return
  }

  // Validate with zod
  const result = SlideMetadataSchema.safeParse(parsed)
  if (!result.success) {
    console.error(`  ✗ Schema validation failed for ${topic.slug}:`)
    for (const issue of result.error.issues) {
      console.error(`    - ${issue.path.join('.')}: ${issue.message}`)
    }
    return
  }

  // Write to file
  fs.mkdirSync(SLIDES_DIR, { recursive: true })
  const outPath = path.join(SLIDES_DIR, `week-${topic.week}.json`)
  fs.writeFileSync(outPath, JSON.stringify(result.data, null, 2))
  console.log(`  ✓ Saved: ${outPath} (${result.data.sections.length} sections)`)
}

async function main() {
  const weekArg = process.argv[2]
  const weekNum = weekArg ? parseInt(weekArg, 10) : undefined

  const topics = getTopics(weekNum)
  if (topics.length === 0) {
    console.error('No topics found.')
    process.exit(1)
  }

  console.log(`=== Generating slide metadata for ${topics.length} topics ===\n`)

  let success = 0
  let fail = 0

  for (const topic of topics) {
    try {
      await generateMetadata(topic)
      success++
    } catch (err) {
      console.error(`  ✗ Error for ${topic.slug}:`, (err as Error).message)
      fail++
    }
  }

  console.log(`\nDone: ${success} success, ${fail} failed`)
}

main()
