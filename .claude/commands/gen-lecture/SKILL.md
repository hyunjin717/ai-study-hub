---
name: gen-lecture
description: MDX 콘텐츠를 분석하여 LecturePlan (슬라이드 + 발표 스크립트 + 딥다이브 노트)을 생성한다.
user_invocable: true
---

# /gen-lecture

MDX 콘텐츠를 분석하여 주차별 LecturePlan JSON, Notion 공유용 마크다운, Reveal.js HTML 슬라이드를 생성합니다.

**핵심 원칙: "요약"이 아니라 "추출"이다.** MDX에 있는 "왜" 중심 서사(문제→시도→한계→해결)를 그대로 보존해야 한다. 피상적인 불릿 포인트 나열은 금지. 각 개념을 RnD팀+CTO 앞에서 깊이 있게 설명할 수 있는 수준이어야 한다.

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

### Step 2.5: 토픽 그룹화

curriculum-graph.json의 주차 내 에지와 토픽 라벨, 각 MDX 파일의 섹션 제목(h2)을 보고 관련 토픽을 그룹화한다.

**그룹화 기준:**
- 같은 주차 내 에지로 연결된 토픽은 같은 그룹 후보
- 하나의 MDX 파일이 여러 개념을 포함하면 (예: regression.mdx에 선형+로지스틱+경사하강법) 해당 MDX 내 섹션들이 자연스럽게 한 그룹
- 독립적인 토픽은 단독 그룹
- 그룹당 슬라이드 1~3장 배분

그룹화 초안을 생성한 후, 사용자에게 확인을 요청한다. 수정 요청이 있으면 반영한다.

그룹화 결과는 `.content-cache/week-{N}/groups.yaml`에 저장한다:
```yaml
week: 1
groups:
  - id: "g1-big-picture"
    label: "AI/ML/DL 큰 그림"
    topics: ["w1-ai-ml-dl", "w1-traditional-vs-ml"]
    slide_count: 2
  - id: "g1-preprocessing"
    label: "데이터 전처리"
    topics: ["w1-preprocessing"]
    slide_count: 2
```

**그룹 순서가 곧 발표 순서이다.** 이후 Step 3~4에서 이 순서대로 토픽을 배치한다.

### Step 3: 토픽별 TopicPlan 생성 (Phase 1)

각 토픽에 대해 다음 규칙으로 TopicPlan을 생성한다. **핵심: MDX 콘텐츠의 깊이를 그대로 보존한다. 요약하지 말고 추출하라.**

**슬라이드 규칙:**
- 그룹의 slide_count에 따라 슬라이드 수 결정 (1~3장)
- 모든 슬라이드에 layout 타입 지정: title, concept, diagram, comparison, summary 중 택1
- 첫 번째 슬라이드는 보통 title 또는 concept
- layout별 content 필드 규칙:
  - title: subtitle 사용, content는 최소
  - concept: bullets 필수 (3~5개), image 또는 equation 선택
  - diagram: image 필수 (기존 다이어그램 있으면 source:"existing", 없으면 source:"generate")
  - comparison: comparison 필수 (left/right 각 title + points)
  - summary: bullets 필수, equation 선택
- 각 슬라이드의 targetSeconds를 지정 (전체 25분 기준으로 분배)
- 슬라이드 id는 `w{week}-{topicSlug}-{순번}` 형식 (예: `w1-regression-1`)
- **bullets는 피상적 나열 금지.** 각 bullet에 "왜?"가 담겨야 한다. 예: "MSE를 사용한다" (X) → "MSE를 사용하는 이유: 양음 상쇄 방지 + 미분 가능 + 큰 오차에 강한 페널티" (O)

**스크립트 규칙 (깊이 보존 핵심):**
- script는 ScriptSegmentWithSlide 배열
- 각 segment에 slideId를 연결하여 어떤 슬라이드에 대한 스크립트인지 표시
- slideId가 없는 segment는 슬라이드 전환 내러티브
- 발표체 한국어 사용 ("~입니다", "~해봅시다", "~보겠습니다")
- **각 개념을 3단계로 설명: "왜 필요한가?" → "어떻게 작동하는가?" → "왜 이렇게 작동하는가?"**
- **segment당 5~8문장, targetSeconds 지정** (기존 3~5문장에서 확장)
- MDX에 있는 비유와 직관적 설명을 그대로 활용한다 (예: "마트료시카 인형", "수능 준비 비유")
- MDX의 "문제→시도→한계→해결" 서사 구조가 스크립트에 반영되어야 한다
- **금지: "~입니다" 한 줄로 끝나는 피상적 설명. 반드시 "왜"를 포함할 것**
- **수식은 발표에서 핵심 수식만 언급 (MSE, Cross-Entropy, 경사하강법 업데이트 규칙 등). 유도 과정은 불필요.**

**스크립트 깊이 체크리스트 (각 토픽에서 최소 3개 이상 충족):**
- [ ] "왜 이 개념이 필요한가?" 에 대한 구체적 답변이 있는가
- [ ] 이전 개념에서 어떤 한계가 있어서 이 개념이 등장했는지 설명하는가
- [ ] 핵심 직관/비유가 포함되어 있는가 (MDX에 있는 것 활용)
- [ ] "이것이 다음 개념(또는 다음 주차)으로 어떻게 연결되는가" 설명이 있는가
- [ ] CTO가 "왜 그렇게 하죠?" 라고 물었을 때 답할 수 있는 수준인가

**딥다이브 규칙:**
- deepDive는 DeepDiveNote 배열 (2~3개)
- CTO/전문가가 물어볼 수 있는 실무/이론 연결 질문
- answer는 2~3문단으로 충분히 설명
- relatedConcept는 curriculum-graph의 관련 노드 id
- **MDX의 심화 내용(수학적 배경, 실무 트레이드오프 등)에서 파생한다**

**transition:**
- 다음 토픽으로 넘어가는 전환 문장 (1~2문장)
- **그룹 내 토픽 간 전환은 서사적 연결을 유지한다** (예: "선형 회귀의 출력을 확률로 바꾸면 → 로지스틱 회귀")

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
     "totalTargetMinutes": 25,
     "generatedAt": "ISO 8601 날짜",
     "opening": { ... },
     "topics": [ ... ],
     "closing": { ... }
   }
   ```
   - **topics 배열의 순서는 Step 2.5의 그룹 순서를 따른다.**
2. Zod 스키마로 검증한다 (`LecturePlanSchema.parse()` 기준)
3. 검증 실패 시 에러 필드를 확인하고 해당 부분을 수정한다
4. **깊이 검증:** 각 TopicPlan의 script segments를 확인한다:
   - 모든 segment가 5문장 이상인가?
   - "왜"에 해당하는 내용이 최소 1곳 이상 포함되어 있는가?
   - deepDive의 answer가 2문단 이상인가?
   - 부족하면 해당 TopicPlan을 보강한다

### Step 6: 파일 저장

**6-1. LecturePlan JSON:**
Write 도구로 `content/lectures/week-{N}.json`에 저장.

**6-2. 발표 스크립트 마크다운 (Notion 공유용):**
Write 도구로 `content/presentations/week-{N}-script.md`에 저장.

```markdown
# Week {N}: {weekTheme}

## Opening
{opening.text}

---

## {그룹 1 라벨}

### 슬라이드: {slide.heading}
{script segment text — 5~8문장, "왜?" 포함}

### 슬라이드: {slide.heading}
{script segment text}

### CTO 질문 대비
**Q: {question}**
{answer — 2~3문단}

---

## {그룹 2 라벨}
...

---

## Closing
{closing.script.text}

### 다음 주차 연결
{closing.nextWeek.bridge}
핵심 키워드: {keywords.join(', ')}
```

**6-3. Notion 공유용 마크다운 (슬라이드 내용 포함):**
Write 도구로 `content/presentations/week-{N}-notion.md`에 저장.
스크립트와 달리, 슬라이드의 내용(bullets, equations, comparison)도 포함한다. Notion에 임포트하면 발표자료 전체를 볼 수 있는 형태.

**6-4. Reveal.js HTML 슬라이드:**
Write 도구로 `content/presentations/week-{N}-slides.html`에 저장.

기존 `week-1-slides.html`의 스타일을 참조하여 Reveal.js 5.x 기반 HTML을 생성한다.

**HTML 생성 규칙:**
- Reveal.js CDN 사용: `https://cdn.jsdelivr.net/npm/reveal.js@5.1.0/`
- 다크 테마 (night theme 기반, 기존 커스텀 CSS 재활용)
- 각 슬라이드는 `<section>` 태그
- speaker notes는 `<aside class="notes">` 태그에 포함
- 그룹 전환 시 구분 슬라이드 추가 (그룹 라벨 + 키워드)
- 수식은 KaTeX CDN으로 렌더링
- 이미지는 `/diagrams/week-{N}/` 경로 참조
- **스타일 클래스:** `.formula-box` (수식), `.insight-box` (인사이트/왜?), `.warning-box` (주의사항)

**기존 week-1-slides.html의 CSS를 읽어서 동일한 스타일을 적용한다.** 새로 만들지 말고 기존 스타일을 복사한다.

### Step 7: 결과 출력

생성 결과를 출력한다:
- 그룹 수 및 그룹별 토픽
- 토픽별 슬라이드 수
- 전체 슬라이드 수
- 예상 발표 시간 (25분 기준)
- 생성된 파일 경로:
  - `content/lectures/week-{N}.json` (LecturePlan JSON)
  - `content/presentations/week-{N}-script.md` (발표 스크립트)
  - `content/presentations/week-{N}-notion.md` (Notion 공유용)
  - `content/presentations/week-{N}-slides.html` (Reveal.js 슬라이드)
  - `.content-cache/week-{N}/groups.yaml` (그룹화 데이터)
