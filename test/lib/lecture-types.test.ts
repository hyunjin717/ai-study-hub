/**
 * @vitest-environment node
 */
import { describe, it, expect } from 'vitest'
import { LecturePlanSchema } from '@/lib/lecture-types'

function makeValidTopicPlan(overrides = {}) {
  return {
    topicId: 'test-topic',
    topicTitle: '테스트 토픽',
    slides: [
      {
        id: 'w1-test-1',
        layout: 'concept',
        heading: '테스트 슬라이드',
        content: { bullets: ['포인트 1', '포인트 2'] },
        targetSeconds: 120,
      },
    ],
    script: [
      { type: 'narration', text: '테스트 스크립트입니다.', targetSeconds: 120, slideId: 'w1-test-1' },
    ],
    deepDive: [
      { question: 'Q?', answer: 'A.' },
    ],
    transition: '다음 토픽으로 넘어가겠습니다.',
    ...overrides,
  }
}

function makeValidLecturePlan(overrides = {}) {
  return {
    week: 1,
    weekTheme: 'ML 기초',
    totalTargetMinutes: 20,
    generatedAt: '2026-04-07T00:00:00Z',
    opening: { type: 'narration', text: '오늘 수업을 시작합니다.', targetSeconds: 30 },
    topics: [makeValidTopicPlan()],
    closing: {
      script: { type: 'narration', text: '오늘 수업을 마칩니다.', targetSeconds: 30 },
      keywords: ['ML', '회귀', '분류'],
    },
    ...overrides,
  }
}

describe('LecturePlanSchema', () => {
  it('유효한 LecturePlan을 파싱한다', () => {
    const result = LecturePlanSchema.safeParse(makeValidLecturePlan())
    expect(result.success).toBe(true)
  })

  it('슬라이드 0장이면 검증 실패', () => {
    const plan = makeValidLecturePlan({
      topics: [makeValidTopicPlan({ slides: [] })],
    })
    const result = LecturePlanSchema.safeParse(plan)
    expect(result.success).toBe(false)
  })

  it('슬라이드 4장이면 검증 실패', () => {
    const slide = {
      id: 's1', layout: 'concept', heading: 'H',
      content: { bullets: ['a'] }, targetSeconds: 60,
    }
    const plan = makeValidLecturePlan({
      topics: [makeValidTopicPlan({
        slides: [slide, { ...slide, id: 's2' }, { ...slide, id: 's3' }, { ...slide, id: 's4' }],
      })],
    })
    const result = LecturePlanSchema.safeParse(plan)
    expect(result.success).toBe(false)
  })

  it('concept 레이아웃에 bullets 없으면 검증 실패', () => {
    const plan = makeValidLecturePlan({
      topics: [makeValidTopicPlan({
        slides: [{
          id: 's1', layout: 'concept', heading: 'H',
          content: {}, // bullets 없음
          targetSeconds: 60,
        }],
      })],
    })
    const result = LecturePlanSchema.safeParse(plan)
    expect(result.success).toBe(false)
  })

  it('diagram 레이아웃에 image 없으면 검증 실패', () => {
    const plan = makeValidLecturePlan({
      topics: [makeValidTopicPlan({
        slides: [{
          id: 's1', layout: 'diagram', heading: 'H',
          content: {}, // image 없음
          targetSeconds: 60,
        }],
      })],
    })
    const result = LecturePlanSchema.safeParse(plan)
    expect(result.success).toBe(false)
  })

  it('comparison 레이아웃에 comparison 없으면 검증 실패', () => {
    const plan = makeValidLecturePlan({
      topics: [makeValidTopicPlan({
        slides: [{
          id: 's1', layout: 'comparison', heading: 'H',
          content: {}, // comparison 없음
          targetSeconds: 60,
        }],
      })],
    })
    const result = LecturePlanSchema.safeParse(plan)
    expect(result.success).toBe(false)
  })

  it('title 레이아웃은 content 제약 없이 통과', () => {
    const plan = makeValidLecturePlan({
      topics: [makeValidTopicPlan({
        slides: [{
          id: 's1', layout: 'title', heading: '제목',
          subtitle: '부제',
          content: {},
          targetSeconds: 30,
        }],
      })],
    })
    const result = LecturePlanSchema.safeParse(plan)
    expect(result.success).toBe(true)
  })

  it('topics가 비어있으면 검증 실패', () => {
    const plan = makeValidLecturePlan({ topics: [] })
    const result = LecturePlanSchema.safeParse(plan)
    expect(result.success).toBe(false)
  })
})
