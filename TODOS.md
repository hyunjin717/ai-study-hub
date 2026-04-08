# TODOS

## WebSearch Quality Spike
**Priority:** High (blocks /research skill design)
**What:** /research 스킬 구현 전에 Claude Code WebSearch 도구의 결과 품질을 기존 @anthropic-ai/sdk의 web_search_20250305와 비교.
**Why:** WebSearch 품질이 떨어지면 전체 파이프라인 품질이 하락. 하이브리드 방식(Research만 API 유지) 필요 여부 판단 근거.
**How:** 동일 토픽(w2-backprop)에 대해 WebSearch 3라운드 실행. 기존 .content-cache/w2-backprop/research.yaml과 비교. 원논문 URL 발견율, 역사적 맥락 깊이, 최신 트렌드 커버리지 평가.
**Depends on:** 없음 (Writer 구현과 병행 가능)
**Added:** 2026-04-06 via /plan-eng-review

## Content Quality Monitoring
**Priority:** Medium (after orchestrator complete)
**What:** 생성된 콘텐츠 품질을 지속적으로 추적. 오케스트레이터 마지막에 `check-content-quality.ts` 자동 실행 + 결과를 `.content-cache/{topic}/quality-score.json`에 로깅.
**Why:** 스킬 품질 회귀를 즉시 감지할 수 없음. 새 토픽 생성 시마다 자동 품질 체크가 필요.
**How:** /generate-content 오케스트레이터의 validate 단계에 `npm run check-quality -- --file {output}` 추가. 점수가 임계값 미만이면 경고.
**Depends on:** /generate-content 오케스트레이터 완성
**Added:** 2026-04-06 via /plan-eng-review

## Prompt-First vs 2-Pass Narrative Pipeline
**Priority:** High (blocks /gen-lecture improvement)
**What:** /gen-lecture 프롬프트 개선(1-pass)을 Week 1 w1-regression 토픽으로 테스트. 결과가 RnD+CTO 발표 수준에 부족하면 2-pass narrative.yaml 파이프라인 도입.
**Why:** Outside voice 지적: "프롬프트 개선을 시도하지 않고 아키텍처를 도입하는 것은 가정된 문제를 아키텍처로 해결하는 것." 간단한 것부터 시도하는 원칙.
**How:** Step 3 프롬프트에 "요약이 아닌 추출", "왜? 반드시 포함", "segment당 5~8문장" 지시 강화. w1-regression으로 재생성 후 기존 출력물과 비교. 판단 기준: 각 슬라이드에 "왜?" 설명 포함 여부, 스크립트 깊이.
**Depends on:** 없음 (바로 시작 가능)
**Added:** 2026-04-08 via /plan-eng-review
