@AGENTS.md

# AI Study Hub

6주차 AI/ML 커리큘럼 학습 사이트. Next.js 16 + MDX + KaTeX + Tailwind CSS v4.

## Quick start

```bash
npm run dev      # 개발 서버
npm run build    # 프로덕션 빌드
npm run validate # Term/Cite 참조 검증
npm run check-quality # 콘텐츠 품질 점수
```

## Project structure

```
content/
  topic-definitions.yaml  # 토픽 정의 (파이프라인 입력)
  curriculum-graph.json   # 커리큘럼 그래프 (선수관계)
  golden-template.md      # MDX 품질 기준 + 템플릿
  glossary.yaml           # 용어 사전
  bibliography.yaml       # 출처 DB
  weeks/week-{N}/         # MDX 콘텐츠
  slides/                 # 슬라이드 메타데이터 JSON
  qa/                     # Q&A YAML

.content-cache/           # 파이프라인 중간 산출물 (git 무시)
  {topic-id}/plan.yaml
  {topic-id}/research.yaml
  {topic-id}/draft.mdx
  {topic-id}/reviewed.mdx

scripts/
  generate-images.ts      # Gemini API 이미지 생성 (GOOGLE_API_KEY 필요)
  validate-terms.ts       # Term/Cite 참조 검증
  check-content-quality.ts # 콘텐츠 품질 점수

scripts/deprecated/       # 스킬로 대체된 기존 스크립트 (롤백용)
```

## Content generation (스킬 시스템)

콘텐츠 생성은 Claude Code 스킬로 실행한다. API 키 불필요 (Gemini 이미지 제외).

| 스킬 | 용도 |
|------|------|
| `/research {topic}` | WebSearch로 딥 리서치 → research.yaml |
| `/write-mdx {topic}` | 캐시된 리서치로 MDX 생성 → draft.mdx |
| `/review-mdx {topic}` | 고등학생 페르소나 리뷰 → reviewed.mdx |
| `/generate-content --topic {id}` | 전체 파이프라인 (리서치→작성→리뷰→이미지→검증) |
| `/gen-slide-meta {week}` | 슬라이드 메타데이터 JSON 생성 |
| `/generate-questions --week {N}` | Q&A 질문 생성 |

이미지 생성만 별도: `npx tsx scripts/generate-images.ts --topic {id}` (GOOGLE_API_KEY 필요)

## MDX 규칙

- **서사 구조 필수:** 모든 섹션에 문제→시도→한계→해결→트렌드
- **코멘트:** `{/* JSX 코멘트 */}` 만 사용. `<!-- HTML 코멘트 -->` 금지 (파싱 에러)
- **수식:** KaTeX만. 텍스트 수식(`SUM_i`, `x^2`) 금지
- **용어:** `<Term id="term-id">용어</Term>` + 고등학생 수준 괄호 설명
- **인용:** `<Cite id="source-id" />`
- **내부 링크:** `/week/{N}/{slug}` (파일 경로 아님)
- **이미지 플레이스홀더:** `{/* IMAGE: 설명 */}`
- 품질 상세 기준: `content/golden-template.md` 참조

## Tech notes

- Next.js 16 + Turbopack: remark/rehype 플러그인은 문자열로 지정 (`"remark-gfm"`, import 아님)
- Tailwind v4: `@plugin "@tailwindcss/typography"` in globals.css
- Route Groups: `app/(main)/` 기본 UI, `app/(present)/` 슬라이드 UI
- MDX 컴포넌트 데이터 주입: `mdx-components.tsx`에서 래퍼 함수로 바인딩

## Skill routing

When the user's request matches an available skill, ALWAYS invoke it using the Skill
tool as your FIRST action. Do NOT answer directly, do NOT use other tools first.
The skill has specialized workflows that produce better results than ad-hoc answers.

Key routing rules:
- Product ideas, "is this worth building", brainstorming → invoke office-hours
- Bugs, errors, "why is this broken", 500 errors → invoke investigate
- Ship, deploy, push, create PR → invoke ship
- QA, test the site, find bugs → invoke qa
- Code review, check my diff → invoke review
- Update docs after shipping → invoke document-release
- Weekly retro → invoke retro
- Design system, brand → invoke design-consultation
- Visual audit, design polish → invoke design-review
- Architecture review → invoke plan-eng-review
- Save progress, checkpoint, resume → invoke checkpoint
- Code quality, health check → invoke health
