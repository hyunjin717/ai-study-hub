# 콘텐츠 생성 시스템 구축 브리프

## 목표

MDX 학습 콘텐츠를 **수동으로 하나씩 고치는 것이 아니라**, 토픽 정의를 입력하면
일관된 품질의 콘텐츠가 자동 생성되는 **시스템을 만드는 것**이 목표다.

## 배경: 현재 상태

- 1주차 5개 토픽이 존재하지만 품질이 들쭉날쭉
- `regression.mdx`만 레퍼런스 수준으로 재작성됨 (84줄 → 320줄)
- 나머지 4개 파일과 2~6주차는 아직 "개념 나열" 수준
- KaTeX 수식 렌더링, Gemini 이미지 생성은 이미 세팅 완료

## 콘텐츠 품질 기준 (절대 타협 불가)

모든 콘텐츠는 아래 기준을 충족해야 한다. **R&D 팀 신입이 대학 수준을 집약적으로 공부하되,
큰 그림을 잃지 않으면서 필요 시 딥다이브할 수 있는 수준.**

### 1. "왜" 서사 구조 (모든 섹션에 필수)

단순 정의 나열 금지. 모든 개념은 아래 흐름을 따른다:

```
문제(Problem)
  → "이런 문제가 있었다"
시도(Attempt)  
  → "그래서 이 방법을 시도했다"
한계(Limitation)
  → "그런데 이런 한계가 있었다"
해결(Solution)
  → "이를 보완하기 위해 이 방법이 등장했다"
현재 트렌드(Current)
  → "현재는 이렇게 발전했고, 실무에서는 이렇게 쓴다"
```

**나쁜 예:** "경사하강법은 손실 함수의 기울기를 따라 파라미터를 업데이트한다."
**좋은 예:** "모델의 파라미터를 어떻게 최적화할 것인가? 해석적 해(정규방정식)가 존재하지만
O(n³) 복잡도로 대규모 데이터에서 불가능하다. 그래서 반복적 근사법인 경사하강법이 등장했다.
전체 데이터를 쓰는 Batch GD는 메모리 문제가 있어 SGD가 나왔고, SGD의 불안정성을
보완한 Mini-batch가 표준이 되었다. 현재는 Adam이 사실상 기본값이며..."

### 2. 수식은 KaTeX로 렌더링

- 인라인: `$\alpha$`, `$\frac{1}{n}\sum$`
- 블록: `$$\mathcal{L} = -\frac{1}{n}\sum_{i=1}^{n}[y_i\log\hat{y}_i]$$`
- 텍스트 코드블록으로 수식을 쓰지 말 것 (SUM_i, x^2 같은 표현 금지)

### 3. 이미지가 필요한 곳에 Gemini 이미지 생성

- 텍스트 다이어그램(ASCII art) 대신 이미지
- `.env`의 `GOOGLE_API_KEY`로 `gemini-3-pro-image-preview` 모델 호출
- `scripts/generate-diagrams-v2.mjs` 참조
- 시각적으로 설명해야 더 명확한 개념: 그래프, 흐름도, 구조 비교, 수학 함수 플롯

### 4. 컴포넌트 활용

- `<Term id="...">용어</Term>` — glossary.yaml에 정의된 용어 참조
- `<Cite id="..." />` — bibliography.yaml에 정의된 출처 참조
- 새 Term/Cite 추가 시 yaml 파일도 함께 업데이트

### 5. 검증 필수

- `npm run validate` — Term/Cite ID 일관성
- `npm run build` — 빌드 에러 없음

## 만들어야 할 시스템

### 입력: 토픽 정의 파일

`content/topic-definitions.yaml` 같은 형태로, 각 토픽의 메타데이터를 정의:

```yaml
- id: w2-backprop
  week: 2
  slug: backprop
  title: "순전파·역전파·경사하강법"
  domain: neural-networks
  prerequisites: [w1-regression]  # 선행 토픽
  key_concepts:
    - 순전파 (Forward Pass)
    - 역전파 (Backpropagation) 
    - 연쇄 법칙 (Chain Rule)
    - 계산 그래프 (Computational Graph)
  why_matters: "신경망이 어떻게 학습하는가의 핵심 메커니즘"
  depth: deep  # overview | standard | deep
  diagrams_needed:
    - "순전파 계산 그래프"
    - "역전파 기울기 흐름"
    - "학습률에 따른 수렴 비교"
```

### 출력: 완성된 MDX + 이미지 + 검증 통과

토픽 정의를 입력하면 다음이 자동 생성되어야 한다:
1. MDX 파일 (품질 기준 충족)
2. 필요한 이미지들 (Gemini API 호출)
3. glossary.yaml, bibliography.yaml 업데이트
4. curriculum-graph.json 업데이트 (노드/엣지 추가)
5. validate + build 통과

### 파이프라인 단계

```
1. 토픽 정의 읽기
   ↓
2. WebSearch로 최신 자료 조사
   - 해당 개념의 원 논문
   - 최신 트렌드/대안
   - 실무 사례
   ↓
3. 콘텐츠 생성 (템플릿 기반)
   - "왜" 서사 구조 적용
   - KaTeX 수식
   - 교수 질의 포인트
   - 실무 체크리스트
   ↓
4. 이미지 생성 (Gemini API)
   - diagrams_needed에 정의된 다이어그램
   - public/diagrams/week-{N}/ 에 저장
   ↓
5. 메타데이터 업데이트
   - glossary.yaml에 새 용어 추가
   - bibliography.yaml에 새 출처 추가
   - curriculum-graph.json에 노드/엣지 추가
   ↓
6. 검증
   - npm run validate
   - npm run build
   ↓
7. 품질 체크 (자동화 가능한 부분)
   - "왜" 키워드 밀도 체크 (각 섹션에 "왜", "문제", "한계", "해결" 포함 여부)
   - KaTeX 수식 사용 여부 ($$가 있는지)
   - 이미지 존재 여부 (![가 있는지)
   - Cite 참조 존재 여부
   - 최소 줄 수 체크 (deep 토픽은 200줄 이상)
```

### 품질 체크 스크립트 (새로 만들어야 함)

`scripts/check-content-quality.ts` — 각 MDX 파일을 분석하여:

```
✓ regression.mdx
  - 서사 구조: 8/10 (7개 섹션 중 6개에 "왜" 설명 있음)
  - 수식: KaTeX 15개 사용
  - 이미지: 3개 참조
  - 출처: Cite 6개
  - 분량: 320줄 (deep 기준 충족)

✗ traditional-vs-ml.mdx
  - 서사 구조: 4/10 ("왜" 설명 부족)
  - 수식: KaTeX 0개 (수식 필요 없는 토픽이면 OK)
  - 이미지: 1개
  - 출처: Cite 4개
  - 분량: 98줄 (standard 기준 미달)
```

## 레퍼런스 구현

`content/weeks/week-1/regression.mdx`가 목표 품질의 레퍼런스다.
이 파일의 구조, 서사 방식, 수식 사용, 이미지 배치를 참고하여 시스템을 설계할 것.

## 우선순위

1. 품질 체크 스크립트 (`scripts/check-content-quality.ts`) — 현재 상태 진단
2. 토픽 정의 파일 (`content/topic-definitions.yaml`) — 전체 커리큘럼 구조화
3. 콘텐츠 생성 템플릿 — MDX 생성 규칙을 코드화
4. 이미지 생성 자동화 — 토픽 정의의 diagrams_needed 기반
5. 파이프라인 통합 — npm script로 실행 가능하게
