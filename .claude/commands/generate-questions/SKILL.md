---
name: generate-questions
description: "MDX 콘텐츠 기반 인사이트 질문을 생성한다. Usage: /generate-questions --week 2"
user-invocable: true
---

# Insight Question Generator — AI Study Hub

주차 또는 토픽을 지정하면 MDX 콘텐츠와 리서치 데이터를 분석하여
교수 예상 질문과 심화 질문을 생성하고 `content/qa/`에 저장한다.

## 인자 파싱

$ARGUMENTS에서 다음을 추출한다:
- `--week {N}`: 해당 주차 전체 (예: `--week 2`)
- `--topic {id}`: 특정 토픽만 (예: `--topic w2-backprop`)
- `--append`: 기존 질문에 추가 (기본: 덮어쓰기)
- `--type {type}`: 특정 유형만 생성 (why, mechanism, tradeoff, connection, counterfactual)

## Step 1: Context Assembly

1. `content/topic-definitions.yaml`에서 대상 토픽 목록 추출
2. 각 토픽의 MDX 파일 읽기: `content/weeks/week-{N}/{slug}.mdx`
3. 캐시된 리서치 데이터 읽기: `.content-cache/{topic}/research.yaml` (있으면)
4. `content/curriculum-graph.json`에서 주차 간 연결 관계 파악
5. 기존 질문 읽기: `content/qa/week-{N}.yaml` (--append 모드일 때 중복 방지용)

## Step 2: Gap Analysis + 리서치

MDX 콘텐츠에서 다루지 않았지만 교수가 물어볼 수 있는 영역을 분석한다:

- 개념 간 연결이 명시되지 않은 곳
- "왜" 서사 구조에서 건너뛴 역사적 맥락
- 실무 적용에서 빠진 트레이드오프
- 주차 간 연결에서 언급만 되고 설명이 없는 부분

필요시 WebSearch 도구로 추가 리서치를 수행한다.

## Step 3: Question Generation

### 질문 유형 (5가지)

1. **why**: "왜 X 대신 Y를 사용하는가?" — 설계 결정의 이유
2. **mechanism**: "X가 어떻게 작동하는가?" — 내부 메커니즘
3. **tradeoff**: "X와 Y의 트레이드오프는?" — 장단점 비교
4. **connection**: "X와 Y의 관계는?" — 개념 간/주차 간 연결
5. **counterfactual**: "만약 X가 없었다면?" — 반사실적 사고

### 생성 규칙

- 토픽당 3-5개 질문
- difficulty 분포: basic 1-2개, intermediate 1-2개, advanced 1개
- 각 질문에 answer, sources (Cite ID), key_insight (핵심 통찰 1줄) 포함
- **answer 깊이:** 5-7문장. 마지막 문장은 "**왜 중요한가:**"로 시작하여 다음 주차 연결 또는 실무 의미를 설명
- **수식:** KaTeX 문법 사용. inline: `$...$`, block: `$$...$$`. 텍스트 수식(`SUM_i`, `x^2`) 금지
- **question/key_insight 필드의 수식:** YAML quoted string 안에서는 백슬래시를 이중 이스케이프해야 한다. 예: `"$\\sigma(x)$"`, `"$\\frac{a}{b}$"`. block scalar(`|`) 안에서는 단일 백슬래시 사용: `$\sigma(x)$`
- **절대 금지:** question, answer, key_insight 필드에서 수식을 텍스트로 표기하지 않는다. 예: `σ(wx+b)` → `$\sigma(wx+b)$`, `∂L/∂w` → `$\frac{\partial L}{\partial w}$`, `O(n)` → `$O(n)$`
- **section_refs:** 각 질문에 관련 MDX 섹션 참조를 포함. MDX 콘텐츠의 heading을 읽어 github-slugger 규칙(한글 유지, 공백→하이픈, 소문자)으로 heading id를 파싱하여 매핑
- --type 필터가 있으면 해당 유형만 생성
- --append 모드면 기존 질문과 중복되지 않는 것만 생성

### 출력 형식

```yaml
metadata:
  week: N
  generated_at: "ISO date"
  total_questions: N
  by_type:
    why: N
    mechanism: N
    tradeoff: N
    connection: N
    counterfactual: N
  by_difficulty:
    basic: N
    intermediate: N
    advanced: N

questions:
  - id: "w{N}-{slug}-{type}-{N}"
    question: "질문 텍스트"
    type: why
    difficulty: intermediate
    topics:
      - "{topic_id}"
    section_refs:
      - slug: "{mdx_file_slug}"
        week: N
        heading: "{heading-id}"
        label: "카드에 표시할 텍스트"
    answer: |
      답변 5-7문장. KaTeX 수식 사용: $inline$ 또는 $$block$$.
      마지막 문장은 "**왜 중요한가:**"로 시작.
    sources:
      - "{cite_id}"
    key_insight: "핵심 통찰 1줄 (KaTeX 수식 사용 가능)"
```

## Step 4: Quality Review

생성된 질문에 대해 자기 검증:
1. 질문이 MDX 콘텐츠만으로 답변 가능한지 확인
2. 답변이 정확한지 확인
3. difficulty가 적절한지 확인
4. 중복 질문이 없는지 확인

## Step 5: 저장

Write 도구로 `content/qa/week-{N}.yaml`에 저장한다.
- --append 모드: 기존 질문 뒤에 추가
- 기본 모드: 전체 교체

## Step 6: 결과 출력

```
✓ 질문 생성 완료
  주차: Week {N}
  토픽: {N}개
  질문: {N}개 (why: {N}, mechanism: {N}, tradeoff: {N}, connection: {N}, counterfactual: {N})
  난이도: basic {N} / intermediate {N} / advanced {N}

  파일: content/qa/week-{N}.yaml
```
