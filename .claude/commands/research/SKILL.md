---
name: research
description: "토픽에 대한 딥 리서치를 수행하고 결과를 캐시에 저장한다. Usage: /research w2-backprop"
user-invocable: true
---

# Deep Researcher — AI Study Hub 콘텐츠 리서치

topic ID를 받아서 WebSearch 도구로 딥 리서치를 수행하고,
`.content-cache/{topic}/`에 plan.yaml과 research.yaml을 생성한다.

## Step 0: 입력 확인

$ARGUMENTS에서 topic ID를 추출한다 (예: `w2-backprop`).

1. `content/topic-definitions.yaml`을 읽어서 해당 topic의 정의를 가져온다.
2. `content/curriculum-graph.json`을 읽어서 선수 관계를 파악한다.
3. topic ID가 없으면 에러 출력 후 종료.

## Step 1: Plan 생성

topic-definitions.yaml의 토픽 정의를 바탕으로 plan.yaml을 생성한다.

```yaml
topic_id: {id}
title: {title}
week: {week}
depth: {depth}
why_matters: {why_matters}
prerequisite_topics:
  - id: {prereq_id}
    title: {prereq_title}
    key_concepts: [...]
dependent_topics:
  - id: {dep_id}
    title: {dep_title}
cross_week_connections: [...]
key_concepts:
  - name: {concept_name}
    hs_hint: {hs_hint}
diagrams_needed: [...]
min_lines: {300 for deep, 200 for standard, 100 for overview}
min_images: {4 for deep, 2 otherwise}
min_cites: {5 for deep, 3 otherwise}
```

Write 도구로 `.content-cache/{topic}/plan.yaml`에 저장한다.

## Step 2: Deep Research (WebSearch 3+ 라운드)

WebSearch 도구를 사용하여 3라운드 이상의 리서치를 수행한다.

### Round 1: 개요 + 기초
- "{topic title} 개념 설명"
- "{topic title} tutorial fundamentals"
검색 결과에서 핵심 개념, 용어, 기본 구조를 정리한다.

### Round 2: 원논문 + 역사적 맥락
- "{topic title} original paper"
- "{key_concept} who invented history"
원논문의 저자, 연도, URL을 확보한다. 발전 과정(누가 시도→한계→해결)을 정리한다.

### Round 3: 실무 + 2024-2026 트렌드
- "{topic title} practical applications 2025"
- "{topic title} recent advances alternatives"
현재 실무에서 어떻게 쓰이는지, 최신 변형/대안을 정리한다.

### 추가 라운드 (필요시)
검색 결과가 피상적이면 더 구체적인 쿼리로 추가 라운드를 실행한다.
최대 5라운드.

## Step 3: research.yaml 생성

리서치 결과를 다음 구조로 정리하여 Write 도구로 저장한다.

```yaml
topic_id: {id}
title: {title}
researched_at: {YYYY-MM-DD}
search_rounds: {N}

narrative_arc:
  - "서사 흐름 1줄 요약"
  - "서사 흐름 2줄 요약"
  ...

cross_week_connections:
  backward:
    - concept: {concept_name}
      from_topic: {topic_id}
      connection: {어떻게 연결되는지}
  forward:
    - concept: {concept_name}
      to_topic: {topic_id}
      connection: {어떻게 연결되는지}

sections:
  - title: "섹션 제목"
    narrative_beat: problem | attempt | limitation | solution | current_trend
    key_facts:
      - "핵심 사실 1"
      - "핵심 사실 2"
    terms_to_define:
      - term: "용어"
        hs_definition: "고등학생 수준 설명"
    diagrams:
      - id: diagram-id
        description: "다이어그램 설명"
    sources:
      - id: author_year
        title: "논문/책 제목"
        authors: "저자"
        year: YYYY
        url: "https://..."
        note: "참고 사항"

quality_assessment:
  historical_depth: N
  original_papers: N
  practical_context: N
  narrative_flow: N
  cross_week: N
  terms_coverage: N
  overall: N
  verdict: "PASS/NEEDS_MORE_RESEARCH"
```

## Step 4: 품질 자기 평가

research.yaml의 quality_assessment를 정직하게 작성한다:
- overall이 7.0 미만이면: "NEEDS_MORE_RESEARCH — 추가 리서치가 필요합니다."
- 7.0 이상이면: "PASS — MDX 생성 진행 가능."

## Step 5: 결과 출력

```
✓ 리서치 완료
  토픽: {title}
  검색 라운드: {N}회
  섹션: {N}개
  출처: {N}개
  용어: {N}개
  품질: {overall}/10

  파일:
    .content-cache/{topic}/plan.yaml
    .content-cache/{topic}/research.yaml

다음 단계: /write-mdx {topic}
```
