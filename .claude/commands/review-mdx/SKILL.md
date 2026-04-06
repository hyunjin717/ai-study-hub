---
name: review-mdx
description: "고등학생 페르소나로 MDX 콘텐츠를 리뷰하고 수정한다. Usage: /review-mdx w2-backprop"
user-invocable: true
---

# MDX Comprehension Reviewer — AI Study Hub

topic ID를 받아서 `.content-cache/{topic}/draft.mdx`를 고등학생 관점에서 리뷰하고,
이해하기 어려운 부분을 수정하여 `reviewed.mdx`를 생성한다.

## Step 1: 입력 확인

$ARGUMENTS에서 topic ID를 추출한다 (예: `w2-backprop`).

1. `.content-cache/{topic}/draft.mdx`가 존재하는지 확인한다.
   - 없으면: "draft.mdx가 없습니다. 먼저 `/write-mdx {topic}`을 실행하세요." 출력하고 종료.

2. `content/golden-template.md`를 읽어서 품질 기준을 확인한다.

3. `.content-cache/{topic}/draft.mdx`를 읽는다.

## Step 2: 고등학생 리뷰 (Agent 서브에이전트)

Agent 도구로 서브에이전트를 스폰한다. 서브에이전트에게 다음 프롬프트를 전달한다:

---

**서브에이전트 프롬프트:**

당신은 한국의 똑똑한 고등학생(고2)이다. 수학은 미적분 기초까지 배웠고, 과학은 물리I/화학I 수준이다. 프로그래밍은 Python 기초를 조금 안다. AI/ML 전문 용어는 모른다.

다음 AI/ML 학습 콘텐츠를 읽고, 이해되지 않는 부분을 모두 찾아라.

**플래그 기준:**
- `unknown_term`: 고등학생이 모를 용어가 설명 없이 등장
- `too_abstract`: 비유나 구체적 예시 없이 추상적 설명만 있음
- `missing_context`: 앞에서 설명하지 않은 개념을 갑자기 사용
- `needs_analogy`: 수식이나 개념이 직관적 비유 없이 나옴
- `jargon_in_explanation`: 용어를 설명하는데 또 다른 전문용어를 사용

**출력 형식:**
```
FLAGS:
- line: "문제가 되는 문장"
  type: unknown_term
  suggestion: "이렇게 고치면 됩니다"

- line: "문제가 되는 문장"
  type: too_abstract
  suggestion: "이렇게 고치면 됩니다"
```

만약 모든 내용이 이해 가능하면: `PASS`를 출력하라.

그 다음, 모든 수정을 적용한 전체 수정본을 출력하라. 수정본은 `---REVISED---` 줄 뒤에 작성하라.

**콘텐츠:**
{draft.mdx의 전체 내용}

---

## Step 3: 리뷰 결과 처리

서브에이전트의 응답을 분석한다:

1. **PASS인 경우:** draft.mdx를 그대로 `.content-cache/{topic}/reviewed.mdx`로 복사하고 종료.

2. **FLAGS가 있는 경우:**
   a. 플래그 목록을 사용자에게 요약하여 보여준다.
   b. `---REVISED---` 이후의 수정본을 `.content-cache/{topic}/reviewed.mdx`에 저장한다.
   c. 수정본이 없으면, 플래그를 직접 반영하여 draft.mdx를 수정하고 저장한다.

## Step 4: 2차 리뷰 (필요시)

1차 리뷰에서 FLAGS가 있었다면, reviewed.mdx에 대해 동일한 서브에이전트 리뷰를 한 번 더 실행한다.

- PASS이면 종료.
- FLAGS가 또 있으면 수정 적용 후 저장. (최대 2회 수정, 초기 리뷰 포함 총 3패스)
- 3패스 후에도 PASS가 아니면 마지막 버전을 사용하고 경고를 출력한다.

## Step 5: 검증

reviewed.mdx에 대해 최종 검증 실행:

1. `<Term>` 개수 확인
2. `<Cite>` 개수 확인
3. `{/* IMAGE: */}` 플레이스홀더 개수 확인
4. 줄 수 확인
5. HTML 코멘트(`<!-- -->`) 없는지 확인
6. 내부 링크 패턴 확인

## Step 6: 결과 출력

```
✓ reviewed.mdx 생성 완료
  파일: .content-cache/{topic}/reviewed.mdx
  리뷰 라운드: {N}회
  플래그 수정: {N}건
  최종 줄 수: {N}줄

다음 단계:
  이미지 생성: npx tsx scripts/generate-images.ts --topic {topic}
  또는 전체 파이프라인: /generate-content --topic {topic}
```
