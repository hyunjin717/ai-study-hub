---
name: write-mdx
description: "캐시된 리서치 데이터로 MDX 콘텐츠를 생성한다. Usage: /write-mdx w2-backprop"
user-invocable: true
---

# MDX Writer — AI Study Hub 콘텐츠 생성

topic ID를 받아서 `.content-cache/{topic}/`의 리서치 데이터를 읽고,
golden-template.md 품질 기준에 맞는 MDX 파일을 생성한다.

## Step 1: 입력 확인

$ARGUMENTS에서 topic ID를 추출한다 (예: `w2-backprop`).

1. `content/topic-definitions.yaml`을 읽어서 해당 topic ID가 존재하는지 확인한다.
   - 없으면: "Topic ID '{id}'를 찾을 수 없습니다. `content/topic-definitions.yaml`에서 유효한 ID를 확인하세요." 출력하고 종료.

2. `.content-cache/{topic}/plan.yaml`과 `.content-cache/{topic}/research.yaml`이 존재하는지 확인한다.
   - 없으면: "캐시 파일이 없습니다. 먼저 `/research {topic}`을 실행하세요." 출력하고 종료.

3. 다음 파일들을 Read 도구로 읽는다:
   - `.content-cache/{topic}/plan.yaml` — 토픽 플랜 (depth, prerequisites, key_concepts 등)
   - `.content-cache/{topic}/research.yaml` — 리서치 결과 (sections, sources, terms 등)
   - `content/golden-template.md` — 품질 기준 + 템플릿 구조
   - `content/topic-definitions.yaml` — 전체 토픽 정의 (내부 링크용 slug 참조)

## Step 2: MDX 콘텐츠 작성

Read한 데이터를 바탕으로 MDX 콘텐츠를 직접 작성한다. Write 도구로 `.content-cache/{topic}/draft.mdx`에 저장한다.

### 필수 구조 (golden-template.md를 따른다)

1. `## 이 토픽을 공부하는 이유`로 시작
   - 2-3문장. 선행 토픽에서 배운 것이 여기서 어떻게 확장되는지 명시.
   - plan.yaml의 `prerequisite_topics`와 research.yaml의 `cross_week_connections.backward` 참조.

2. 각 핵심 개념 섹션: research.yaml의 `sections` 순서를 따른다.
   - 모든 섹션에 "왜" 서사 구조를 적용한다:
     - `### 문제:` — 이 개념이 없던 시절의 불편함
     - `### 시도:` — 첫 번째 접근법 (수식 + 직관적 비유)
     - `### 한계:` — 왜 부족한지 (구체적 수치/사례)
     - `### 해결:` — 현재 표준 방법 (수식 + 직관 + 이미지)
     - `### 현재 트렌드` — 실무 적용, 최신 변형
   - research.yaml의 `narrative_beat`에 따라 적절히 변형 가능.

3. `## 정리: 다음 단계로`로 마무리
   - 핵심 요약 2-3줄 + 다음 토픽 연결.
   - plan.yaml의 `dependent_topics`와 research.yaml의 `cross_week_connections.forward` 참조.

### 컴포넌트 규칙

- **Term:** 고등학생이 모를 수 있는 모든 용어에 `<Term id="term-id">용어</Term>` 사용.
  - research.yaml의 `terms_to_define`에 있는 용어는 반드시 포함.
  - Term 바로 뒤에 괄호로 고등학생 수준 설명 추가.
  - 예: `<Term id="partial-derivative">편미분</Term>(여러 변수 중 하나만 살짝 바꿨을 때 결과가 얼마나 변하는지 측정하는 것)`

- **Cite:** research.yaml의 `sources`를 `<Cite id="source-id" />` 로 인용.
  - 최소 인용 수: plan.yaml의 `min_cites` 참조.
  - 원논문은 해당 개념이 처음 소개되는 곳에 인용.

- **KaTeX 수식:** 모든 수식은 KaTeX 문법 사용.
  - 인라인: `$수식$`
  - 블록: `$$수식$$`
  - **텍스트 수식 절대 금지:** `SUM_i`, `x^2`, `1/n` 같은 텍스트는 절대 사용하지 않는다. 반드시 KaTeX.
  - 수식 후 반드시 직관적 설명 1줄 이상 추가.

- **이미지 플레이스홀더:** 다이어그램이 필요한 곳에 `{/* IMAGE: 설명 */}` 형태로 배치.
  - research.yaml의 `diagrams` 참조.
  - plan.yaml의 `min_images` 이상.

- **내부 링크:** 다른 토픽 참조 시 라우트 경로 사용.
  - 패턴: `/week/{weekNumber}/{slug}`
  - topic-definitions.yaml에서 slug 확인.
  - **절대 파일 경로 사용 금지:** `/weeks/week-1/regression` (X) → `/week/1/regression` (O)

### 코멘트 규칙

- **JSX 코멘트만 사용:** `{/* 코멘트 */}`
- **HTML 코멘트 절대 금지:** `<!-- 코멘트 -->` 사용하면 MDX 파싱 에러 발생.

### 분량 기준

plan.yaml의 `depth`와 `min_lines` 참조:
- overview: 최소 100줄, 목표 150줄
- standard: 최소 200줄, 목표 300줄
- deep: 최소 300줄, 목표 450줄

### 톤

- 한국어로 작성. 기술 용어는 영어 원문 병기.
- "~이다" 형식의 격식체, 하지만 친근하게.
- 일상 비유를 적극 활용하되, 비유만으로 끝내지 않고 반드시 정확한 설명도 포함.

## Step 3: 검증

draft.mdx 작성 후:

1. `<Term id="...">` 사용 개수 확인. research.yaml의 terms_to_define에 있는 용어가 모두 포함되었는지.
2. `<Cite id="..."/>` 사용 개수 확인. min_cites 이상인지.
3. `{/* IMAGE: ... */}` 플레이스홀더 개수 확인. min_images 이상인지.
4. 줄 수가 min_lines 이상인지.
5. `<!-- -->` HTML 코멘트가 없는지.
6. 텍스트 수식(`SUM_i`, `x^2` 등)이 없는지.
7. 내부 링크가 `/week/{N}/{slug}` 패턴을 따르는지.

문제가 있으면 draft.mdx를 수정한다.

## Step 4: 결과 출력

완료 시 출력:
```
✓ draft.mdx 생성 완료
  파일: .content-cache/{topic}/draft.mdx
  줄 수: {N}줄
  Term: {N}개
  Cite: {N}개
  이미지 플레이스홀더: {N}개

다음 단계: /review-mdx {topic}
```
