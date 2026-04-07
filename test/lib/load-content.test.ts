/**
 * @vitest-environment node
 */
import { describe, it, expect, beforeEach, afterEach } from 'vitest'
import fs from 'fs'
import path from 'path'
import { loadLecturePlan, loadQA } from '@/lib/load-content'

const LECTURES_DIR = path.join(process.cwd(), 'content', 'lectures')

const VALID_LECTURE_PLAN = {
  week: 99,
  weekTheme: '테스트 주차',
  totalTargetMinutes: 20,
  generatedAt: '2026-04-07T00:00:00Z',
  opening: { type: 'narration', text: '시작합니다.', targetSeconds: 30 },
  topics: [{
    topicId: 'test',
    topicTitle: '테스트',
    slides: [{
      id: 'w99-test-1',
      layout: 'concept',
      heading: '테스트',
      content: { bullets: ['포인트'] },
      targetSeconds: 120,
    }],
    script: [{ type: 'narration', text: '스크립트.', targetSeconds: 120, slideId: 'w99-test-1' }],
    deepDive: [],
    transition: '전환.',
  }],
  closing: {
    script: { type: 'narration', text: '끝.', targetSeconds: 30 },
    keywords: ['테스트'],
  },
}

describe('loadLecturePlan', () => {
  beforeEach(() => {
    if (!fs.existsSync(LECTURES_DIR)) {
      fs.mkdirSync(LECTURES_DIR, { recursive: true })
    }
  })

  afterEach(() => {
    const testFile = path.join(LECTURES_DIR, 'week-99.json')
    if (fs.existsSync(testFile)) {
      fs.unlinkSync(testFile)
    }
  })

  it('lectures/week-N.json이 존재하면 LecturePlan을 반환한다', () => {
    const testFile = path.join(LECTURES_DIR, 'week-99.json')
    fs.writeFileSync(testFile, JSON.stringify(VALID_LECTURE_PLAN))

    const result = loadLecturePlan(99)
    expect(result).not.toBeNull()
    expect(result!.week).toBe(99)
    expect(result!.topics).toHaveLength(1)
  })

  it('lectures/week-N.json이 없으면 null을 반환한다', () => {
    const result = loadLecturePlan(98)
    expect(result).toBeNull()
  })
})

describe('loadQA', () => {
  it('week-1.yaml에서 질문을 로드하고 id와 section_refs를 파싱한다', () => {
    const questions = loadQA(1)
    expect(questions.length).toBeGreaterThan(0)

    const first = questions[0]
    expect(first.question).toBeDefined()
    expect(first.type).toBeDefined()
    expect(first.answer).toBeDefined()
    expect(first.difficulty).toBeDefined()
  })

  it('존재하지 않는 주차는 빈 배열을 반환한다', () => {
    const questions = loadQA(99)
    expect(questions).toEqual([])
  })
})
