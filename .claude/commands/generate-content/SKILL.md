---
name: generate-content
description: "콘텐츠 생성 전체 파이프라인 실행. Usage: /generate-content --topic w2-backprop 또는 --week 2"
user-invocable: true
---

# Content Generation Pipeline — AI Study Hub

토픽 또는 주차를 지정하면 리서치→작성→리뷰→이미지→검증 전체 파이프라인을 실행한다.

## 인자 파싱

$ARGUMENTS 문자열에서 다음을 추출한다:

- `--topic {id}`: 단일 토픽 (예: `--topic w2-backprop`)
- `--week {N}`: 해당 주차의 모든 토픽 (예: `--week 2`)
- `--from {stepN}`: 특정 단계부터 시작 (예: `--from step2`)
- 인자 없이 토픽 ID만: `/generate-content w2-backprop`도 지원

`content/topic-definitions.yaml`을 읽어서 대상 토픽 목록을 추출한다.

## 각 토픽에 대해 순차 실행

### Step 0-1: Research (--from step2 이상이면 스킵)

캐시 확인: `.content-cache/{topic}/research.yaml`이 이미 있으면 스킵.

없으면 리서치를 수행한다:

1. `content/topic-definitions.yaml`에서 토픽 정의 읽기
2. `content/curriculum-graph.json`에서 선수 관계 읽기
3. plan.yaml 생성 → `.content-cache/{topic}/plan.yaml`에 저장
4. WebSearch 도구로 3+라운드 리서치 수행
5. research.yaml 생성 → `.content-cache/{topic}/research.yaml`에 저장

리서치 상세 지침은 `/research` 스킬과 동일하다:
- Round 1: 개요 + 기초
- Round 2: 원논문 + 역사적 맥락
- Round 3: 실무 + 2024-2026 트렌드
- 품질 자기 평가 포함

### Step 2: Write MDX (--from step3 이상이면 스킵)

1. `.content-cache/{topic}/plan.yaml`과 `research.yaml` 읽기
2. `content/golden-template.md` 읽기
3. `content/topic-definitions.yaml` 읽기 (내부 링크용 slug 참조)
4. MDX 콘텐츠 작성 (golden-template.md 구조를 따른다)

**필수 규칙:**
- "왜" 서사 구조: 문제→시도→한계→해결→트렌드
- `<Term id="...">용어</Term>` + 괄호 설명
- `<Cite id="..."/>` 원논문 인용
- KaTeX 수식 (텍스트 수식 금지)
- `{/* IMAGE: 설명 */}` 플레이스홀더
- 내부 링크: `/week/{N}/{slug}` 패턴
- JSX 코멘트만 사용 (HTML 코멘트 `<!-- -->` 금지)
- 분량: deep=300줄, standard=200줄, overview=100줄 이상

5. `.content-cache/{topic}/draft.mdx`에 저장

### Step 3: Review (--from step4 이상이면 스킵)

1. `.content-cache/{topic}/draft.mdx` 읽기
2. Agent 서브에이전트를 스폰하여 고등학생 관점 리뷰 실행

서브에이전트 프롬프트:
"당신은 한국의 똑똑한 고등학생(고2)이다. 수학은 미적분 기초까지, 과학은 물리I/화학I 수준. AI/ML 전문 용어는 모른다. 다음 콘텐츠에서 이해되지 않는 부분을 모두 찾아 수정하라."

3. 플래그를 반영하여 수정
4. 최대 2회 수정 반복 (초기 리뷰 포함 총 3패스)
5. `.content-cache/{topic}/reviewed.mdx`에 저장

### Step 4: Image Generation

Bash 도구로 이미지 생성 스크립트를 실행한다:

```bash
npx tsx scripts/generate-images.ts --topic {topic_id}
```

GOOGLE_API_KEY가 설정되어 있어야 한다. 미설정 시 경고만 출력하고 진행.

### Step 5: Metadata Validation

reviewed.mdx (또는 이미지 교체 후의 최종 MDX)에서:
1. `<Term id="...">` 추출 → `content/glossary.yaml`에서 ID 존재 확인
2. `<Cite id="..."/>` 추출 → `content/bibliography.yaml`에서 ID 존재 확인
3. 누락된 ID가 있으면 경고 출력 (자동 생성하지 않음)

### Step 6: Build Validation

```bash
npm run validate
npm run build
```

실패 시 에러 내용 출력하고 중단. `--from step` 옵션으로 수정 후 재실행 가이드.

### Step 7: Quality Check

```bash
npx tsx scripts/check-content-quality.ts --file content/weeks/week-{N}/{slug}.mdx
```

점수가 7.0 미만이면 경고.

### Step 8: HTML Export (외부 공유용)

완성된 MDX 파일을 이미지·수식 포함 standalone HTML로 변환한다:

```bash
python3 scripts/mdx-to-html.py --week {N}
```

이 스크립트는 `content/weeks/week-{N}/` 의 모든 MDX를 `content/presentations/week-{N}-lectures/` 에 HTML로 변환한다:
- 이미지를 base64 data URI로 임베딩 (외부 파일 참조 없이 단일 파일로 공유 가능)
- KaTeX CDN으로 수식 렌더링
- `<Term>`, `<Cite>` 등 MDX 컴포넌트를 HTML로 변환
- 다크 테마 스타일 적용

`--topic` 모드로 단일 토픽만 처리한 경우에도 해당 주차 전체를 재생성한다 (다른 토픽 파일이 이미 존재하므로 빠르게 완료됨).

## 완료 출력

```
═══════════════════════════════════════
✓ DONE: {title}
  파일: content/weeks/week-{N}/{slug}.mdx
  캐시: .content-cache/{topic}/
  품질: {score}/10
  이미지: {N}개 생성
═══════════════════════════════════════
```

여러 토픽을 처리한 경우 전체 요약 출력.

## 컨텍스트 관리

- 각 토픽은 독립적으로 처리한다.
- 이전 토픽의 전체 콘텐츠를 컨텍스트에 유지하지 않는다.
- 토픽 간에는 캐시 파일 경로만 참조한다.
- `--week`로 여러 토픽을 처리할 때, 각 토픽 완료 후 진행 상황을 출력한다.
