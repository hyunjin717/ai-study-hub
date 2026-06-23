---
name: gen-slide-meta
description: "MDX 콘텐츠를 분석하여 발표 슬라이드 메타데이터 JSON을 생성한다. Usage: /gen-slide-meta 1"
user-invocable: true
---

# Slide Metadata Generator — AI Study Hub

주차 번호를 받아서 해당 주차의 모든 토픽 MDX를 분석하고,
발표 슬라이드 메타데이터 JSON을 `content/slides/week-{N}.json` **단일 파일**로 생성한다.

> 출력 경로는 `app/(present)/present/[week]/page.tsx`와 `lib/load-content.ts`의 `loadSlideMetadata()`가 읽는 규약(`content/slides/week-${week}.json`)을 따른다. 토픽별 파일로 나누지 않는다.

## Step 1: 입력 확인

`$ARGUMENTS`에서 주차 번호를 추출한다 (예: `3` 또는 `--week 3`).

1. `content/curriculum-graph.json`을 읽어서 해당 주차의 토픽 목록을 가져온다.
   - `nodes`에서 `type === "topic"` && `slug`가 있고 && `week === N`인 것 필터
   - `nodes` 배열의 원래 순서를 보존해서 슬라이드 순서의 기준으로 삼는다.
2. 토픽이 없으면 에러 출력 후 종료.

## Step 2: 입력 자원 수집

각 토픽마다 다음을 읽는다:

1. `content/weeks/week-{N}/{slug}.mdx` — 섹션 분할의 원본
2. `content/qa/week-{N}.yaml` — 있으면 질문 후보, 없으면 MDX에서 직접 도출
3. `public/diagrams/week-{N}/` — 기존 다이어그램 파일명 목록 (있는 이미지는 재사용)

## Step 3: 통합 슬라이드 메타데이터 생성

모든 토픽의 섹션을 **하나의 `sections` 배열로 평탄화**하여 주차 단위 JSON을 구성한다.
슬라이드 맨 앞에 주차 전체 타이틀 섹션, 맨 뒤에 정리/다음 주 연결 섹션을 둔다.

```json
{
  "topic": "week-{N}",
  "title": "{N}주차: {주차 부제}",
  "week": {N},
  "generatedAt": "ISO8601 date",
  "sections": [
    {
      "id": "w{N}-... (kebab-case, 파일 전체에서 유일)",
      "heading": "발표용 한글 제목",
      "type": "narrative|concept|diagram|summary",
      "mdxHeading": "MDX의 원본 ## 헤딩 텍스트 (타이틀/정리 섹션은 \"\")",
      "bullets": ["슬라이드에 박힐 짧은 불릿 3~5개 (선택)"],
      "speakerNote": "발표 스크립트 (한국어, ~입니다 발표체)",
      "image": {
        "source": "existing|generate",
        "path": "/diagrams/week-{N}/{filename}.png",
        "prompt": "(source=generate일 때만) 이미지 생성 프롬프트"
      }
    }
  ],
  "connections": {
    "keywords": ["키워드1", "키워드2", "키워드3"],
    "nextWeek": {
      "week": {N+1},
      "topics": ["slug-1", "slug-2"],
      "bridge": "이번 주 → 다음 주 연결 문장"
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
```

스키마는 `lib/load-content.ts`의 `SlideMetadataRaw`와 일치해야 한다.
`bullets`·`image`·`connections`·`qa`는 선택 필드이지만, 실제 데이터에서는 모두 채우는 것이 권장된다 (`week-1.json`·`week-2.json` 참고).

### 섹션 분할 규칙
- MDX의 `## 헤딩`을 기본 단위로 하되, 한 헤딩 안에 "문제 → 시도 → 한계 → 해결 → 트렌드"가 길게 이어지면 의미 단위로 2~3개 슬라이드로 쪼갠다. 한 슬라이드가 20줄 이상으로 뚱뚱해지지 않게.
- 각 섹션의 `type`:
  - `narrative` — 서사/문제 제기
  - `concept` — 개념 설명 (기본값)
  - `diagram` — 시각 자료가 중심
  - `summary` — 주차 타이틀, 장/토픽 정리, 다음 주 연결
- `id`는 `w{N}-{topic}-{sub}` 같은 형태로 **파일 전체에서 유일**해야 한다.

### Speaker Note 규칙
- 한국어 발표체(`~입니다`). 2~4문장, 핵심 논리만.
- MDX 본문을 그대로 읽지 말고, 발표자가 "말로 풀" 분량으로 압축한다.
- 수식·기호가 들어갈 때는 그대로 써도 된다 (KaTeX 렌더 대상 아님).

### Bullets 규칙
- 3~5개, 한 줄에 한 개. 슬라이드에 붙는 하이라이트.
- 수식은 인라인 `$...$`로. 대시·콜론으로 축약해 박자감 있게.

### 이미지 규칙
- `public/diagrams/week-{N}/`에 매칭되는 파일이 있으면 `source: "existing"` + `path`만 지정.
- 없으면 `source: "generate"` + 구체적인 `prompt` 작성. `path`는 생성 예정 경로(`/diagrams/week-{N}/{slug}-{n}.png`)를 미리 기입해 후속 스크립트가 바로 쓸 수 있게 한다.
- MDX의 `{/* IMAGE: ... */}` 주석을 이미지 후보 신호로 활용.

### Q&A 선별
- `content/qa/week-{N}.yaml`이 있으면 `type: professor`를 우선해서 3~6개 선별.
- 없으면 MDX 본문에서 "왜 / 어떻게 / 트레이드오프" 축으로 직접 문항을 만든다.
- `difficulty` 분포는 basic 1~2 / intermediate 2~3 / advanced 1~2.

## Step 4: 저장

Write 도구로 **`content/slides/week-{N}.json` 한 파일에** 저장한다.
기존 파일이 있으면 덮어쓴다 (MDX 수정 시 재생성 가능).

## Step 5: 결과 출력

```
✓ 슬라이드 메타데이터 생성 완료
  주차: Week {N}
  토픽: {topicCount}개 ({slug1}, {slug2}, ...)
  섹션: {sectionCount}개
  이미지: existing {E}개 / generate {G}개
  Q&A: {qaCount}개 (basic/intermediate/advanced 분포)
  파일: content/slides/week-{N}.json
```

이미지가 `generate`인 경우 후속 단계 안내:
`npx tsx scripts/generate-images.ts --week {N}` (`GOOGLE_API_KEY` 필요)
