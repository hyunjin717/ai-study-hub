---
name: gen-slide-meta
description: "MDX 콘텐츠를 분석하여 발표 슬라이드 메타데이터 JSON을 생성한다. Usage: /gen-slide-meta 1"
user-invocable: true
---

# Slide Metadata Generator — AI Study Hub

주차 번호를 받아서 해당 주차의 모든 토픽 MDX를 분석하고,
발표 슬라이드 메타데이터 JSON을 `content/slides/`에 생성한다.

## Step 1: 입력 확인

$ARGUMENTS에서 주차 번호를 추출한다 (예: `1`).

1. `content/curriculum-graph.json`을 읽어서 해당 주차의 토픽 목록을 가져온다.
   - `nodes`에서 `type === "topic"` && `slug`가 있고 && `week === N`인 것 필터
2. 토픽이 없으면 에러 출력 후 종료.

## Step 2: 각 토픽에 대해 메타데이터 생성

각 토픽마다:

1. `content/weeks/week-{N}/{slug}.mdx` 읽기
2. `content/qa/week-{N}.yaml` 읽기 (있으면)
3. `public/diagrams/week-{N}/` 디렉토리에서 기존 다이어그램 파일 목록 확인

MDX를 분석하여 다음 JSON을 생성한다:

```json
{
  "topic": "{slug}",
  "title": "발표용 제목",
  "week": N,
  "generatedAt": "ISO date",
  "sections": [
    {
      "id": "고유 영문 id (kebab-case)",
      "heading": "발표용 한글 제목",
      "type": "narrative|concept|diagram|summary",
      "mdxHeading": "MDX의 원본 ## 헤딩 텍스트",
      "speakerNote": "발표 스크립트 2-3문장 (한국어)",
      "image": {
        "source": "existing|generate",
        "path": "/diagrams/week-N/filename.png",
        "prompt": "이미지 생성 프롬프트 (generate일 때)"
      }
    }
  ],
  "connections": {
    "keywords": ["키워드1", "키워드2", "키워드3"],
    "nextWeek": {
      "week": N,
      "topics": ["topic-slug-1"],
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
```

### 섹션 분할 규칙
- MDX의 `## 헤딩`을 기준으로 섹션을 나눈다.
- 한 섹션이 20줄 이상이면 서브 섹션으로 분할하여 여러 슬라이드로 나눈다.
- 각 섹션의 type: narrative(서사), concept(개념 설명), diagram(시각 자료 중심), summary(정리)

### Speaker Note 규칙
- 2-3문장 한국어 발표 스크립트
- "~입니다" 형식의 발표체
- 핵심 포인트만 간결하게

### 이미지 규칙
- 기존 다이어그램이 있으면: `"source": "existing"`, `"path"` 지정
- 없으면: `"source": "generate"`, `"prompt"` 작성

### Q&A 선별
- `content/qa/week-{N}.yaml`에서 이 토픽과 관련된 질문 3-5개 선별
- type: professor 질문을 우선
- difficulty 분포: basic/intermediate/advanced 골고루

## Step 3: 저장

Write 도구로 `content/slides/week-{N}/{slug}.json`에 저장한다.

## Step 4: 결과 출력

```
✓ 슬라이드 메타데이터 생성 완료
  주차: Week {N}
  토픽: {N}개
  파일:
    content/slides/week-{N}/{slug1}.json
    content/slides/week-{N}/{slug2}.json
    ...
```
