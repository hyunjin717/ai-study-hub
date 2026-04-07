---
name: gen-lecture
description: MDX 콘텐츠를 분석하여 LecturePlan (슬라이드 + 발표 스크립트 + 딥다이브 노트)을 생성한다.
user_invocable: true
---

# /gen-lecture

MDX 콘텐츠를 분석하여 주차별 LecturePlan JSON과 Notion 공유용 마크다운 스크립트를 생성합니다.

## Usage

```
/gen-lecture {week_number}
```

예: `/gen-lecture 1` → Week 1의 LecturePlan 생성

## Process

### Step 1: 입력 확인

1. week 번호를 인자에서 읽는다 (없으면 사용자에게 질문)
2. `content/curriculum-graph.json`을 Read 도구로 읽는다
3. 해당 week의 topic 노드를 추출한다 (type: "topic", slug 존재하는 것만)
4. 각 topic의 MDX 파일 존재 여부를 확인한다: `content/weeks/week-{N}/{slug}.mdx`
5. `lib/lecture-types.ts`를 Read 도구로 읽어서 LecturePlan 스키마를 확인한다

### Step 2: 컨텍스트 수집

각 토픽에 대해:
1. MDX 파일 전체를 Read 도구로 읽는다
2. 기존 다이어그램 목록을 확인한다: `public/diagrams/week-{N}/` 디렉토리의 파일 목록
3. 이전 주차 (week-1)와 다음 주차 (week+1)의 토픽 목록을 curriculum-graph.json에서 확인한다

### Step 3: 토픽별 TopicPlan 생성 (Phase 1)

각 토픽에 대해 다음 규칙으로 TopicPlan을 생성한다:

**슬라이드 규칙:**
- 토픽당 슬라이드 1~3장 엄격 제한
- 모든 슬라이드에 layout 타입 지정: title, concept, diagram, comparison, summary 중 택1
- 첫 번째 슬라이드는 보통 title 또는 concept
- layout별 content 필드 규칙:
  - title: subtitle 사용, content는 최소
  - concept: bullets 필수 (3~5개), image 또는 equation 선택
  - diagram: image 필수 (기존 다이어그램 있으면 source:"existing", 없으면 source:"generate")
  - comparison: comparison 필수 (left/right 각 title + points)
  - summary: bullets 필수, equation 선택
- 각 슬라이드의 targetSeconds를 지정 (전체 20분 기준으로 분배)
- 슬라이드 id는 `w{week}-{topicSlug}-{순번}` 형식 (예: `w1-regression-1`)

**스크립트 규칙:**
- script는 ScriptSegmentWithSlide 배열
- 각 segment에 slideId를 연결하여 어떤 슬라이드에 대한 스크립트인지 표시
- slideId가 없는 segment는 슬라이드 전환 내러티브
- 발표체 한국어 사용 ("~입니다", "~해봅시다", "~보겠습니다")
- 각 토픽의 첫 스크립트는 "왜 이 개념이 필요한가"로 시작
- segment당 3~5문장, targetSeconds 지정

**딥다이브 규칙:**
- deepDive는 DeepDiveNote 배열 (2~3개)
- CTO/전문가가 물어볼 수 있는 실무/이론 연결 질문
- answer는 2~3문단으로 충분히 설명
- relatedConcept는 curriculum-graph의 관련 노드 id

**transition:**
- 다음 토픽으로 넘어가는 전환 문장 (1~2문장)

### Step 4: 전체 연결성 패스 (Phase 2)

모든 TopicPlan이 생성된 후:

1. **opening** 생성: "지난주에 X를 배웠습니다. 오늘은 Y를 다루겠습니다" 형식
   - week 1이면: "오늘 첫 수업에서는..." 형식
   - week 2+면: 이전 주차의 핵심 키워드를 참조
2. **closing** 생성:
   - script: 오늘 배운 내용 요약 + 다음 주차 예고
   - nextWeek: 다음 주차 정보 (curriculum-graph에서)
   - keywords: 이번 주차 핵심 키워드 3개
3. **각 토픽의 transition 검토:** 앞뒤 토픽 컨텍스트를 보고 자연스러운 연결 확인
4. **이전 주차 콜백:** 스크립트 내에서 이전 주차 개념을 참조하는 부분 추가
   - 예: "2주차에서 배운 역전파가 여기서 이렇게 쓰입니다"

### Step 5: LecturePlan 조합 및 검증

1. 전체 LecturePlan 객체를 조합한다:
   ```json
   {
     "week": N,
     "weekTheme": "주차 테마",
     "totalTargetMinutes": 20,
     "generatedAt": "ISO 8601 날짜",
     "opening": { ... },
     "topics": [ ... ],
     "closing": { ... }
   }
   ```
2. Zod 스키마로 검증한다 (`LecturePlanSchema.parse()` 기준)
3. 검증 실패 시 에러 필드를 확인하고 해당 부분을 수정한다

### Step 6: 파일 저장

1. Write 도구로 `content/lectures/week-{N}.json`에 LecturePlan JSON 저장
2. Write 도구로 `content/lectures/week-{N}-script.md`에 Notion 공유용 마크다운 저장

**마크다운 스크립트 포맷:**
```markdown
# Week {N}: {weekTheme}

## Opening
{opening.text}

---

## {토픽 1 제목}

### 슬라이드: {slide.heading}
{script segment text}

### 슬라이드: {slide.heading}
{script segment text}

### 전환
{transition text}

### CTO 질문 대비
**Q: {question}**
{answer}

---

## {토픽 2 제목}
...

---

## Closing
{closing.script.text}

### 다음 주차 연결
{closing.nextWeek.bridge}
핵심 키워드: {keywords.join(', ')}
```

### Step 7: 결과 출력

생성 결과를 출력한다:
- 토픽 수
- 토픽별 슬라이드 수
- 전체 슬라이드 수
- 예상 발표 시간
- 생성된 파일 경로
