/**
 * AI Study Hub — Insight Question Generator
 *
 * 4단계 파이프라인:
 *   Step 1: Context Assembly (MDX + research.yaml + curriculum-graph)
 *   Step 2: Gap Analysis + Live Research (WebSearch)
 *   Step 3: Question Generation (Claude API)
 *   Step 4: Quality Review (Claude API, 2nd pass)
 *
 * Usage:
 *   npx tsx scripts/generate-questions.ts --week 2
 *   npx tsx scripts/generate-questions.ts --topic w2-backprop
 *   npx tsx scripts/generate-questions.ts --week 2 --append
 *   npx tsx scripts/generate-questions.ts --week 2 --type counterfactual --append
 */

import Anthropic from "@anthropic-ai/sdk";
import fs from "fs";
import path from "path";
import yaml from "js-yaml";

// ============================================================
// Config
// ============================================================
const ROOT = process.cwd();
const CONTENT_DIR = path.join(ROOT, "content");
const WEEKS_DIR = path.join(CONTENT_DIR, "weeks");
const CACHE_DIR = path.join(ROOT, ".content-cache");
const QA_DIR = path.join(CONTENT_DIR, "qa");

const MODEL = "claude-sonnet-4-20250514";
const MAX_TOKENS = 8192;

const QUESTION_TYPES = ["why", "mechanism", "tradeoff", "connection", "counterfactual"] as const;
type QuestionType = (typeof QUESTION_TYPES)[number];

// ============================================================
// Types
// ============================================================
interface TopicDef {
  id: string;
  week: number;
  slug: string;
  title: string;
  domain: string;
  prerequisites: string[];
  depth: string;
  key_concepts: { name: string; hs_hint: string }[];
}

interface Question {
  id: string;
  question: string;
  type: QuestionType | string;
  difficulty: "basic" | "intermediate" | "advanced";
  topics: string[];
  answer: string;
  sources: string[];
  key_insight: string;
}

interface QAFile {
  metadata: {
    week: number;
    generated_at: string;
    total_questions: number;
    by_type: Record<string, number>;
    by_difficulty: Record<string, number>;
  };
  questions: Question[];
}

// ============================================================
// Helpers
// ============================================================
function log(step: string, msg: string) {
  const ts = new Date().toISOString().slice(11, 19);
  console.log(`[${ts}] [${step}] ${msg}`);
}

function loadTopicDefs(): TopicDef[] {
  const raw = fs.readFileSync(path.join(CONTENT_DIR, "topic-definitions.yaml"), "utf-8");
  return (yaml.load(raw) as { topics: TopicDef[] }).topics;
}

function loadCurriculumGraph() {
  const raw = fs.readFileSync(path.join(CONTENT_DIR, "curriculum-graph.json"), "utf-8");
  return JSON.parse(raw);
}

function loadExistingQuestions(week: number): Question[] {
  const qaPath = path.join(QA_DIR, `week-${week}.yaml`);
  if (!fs.existsSync(qaPath)) return [];
  const raw = fs.readFileSync(qaPath, "utf-8");
  const parsed = yaml.load(raw) as QAFile | null;
  return parsed?.questions || [];
}

function parseArgs() {
  const args = process.argv.slice(2);
  let week: number | null = null;
  let topic: string | null = null;
  let append = false;
  let typeFilter: string | null = null;

  for (let i = 0; i < args.length; i++) {
    if (args[i] === "--week" && args[i + 1]) { week = parseInt(args[i + 1]); i++; }
    else if (args[i] === "--topic" && args[i + 1]) { topic = args[i + 1]; i++; }
    else if (args[i] === "--append") { append = true; }
    else if (args[i] === "--type" && args[i + 1]) { typeFilter = args[i + 1]; i++; }
  }

  if (!week && !topic) {
    console.error("Usage: npx tsx scripts/generate-questions.ts --week <N> [--append] [--type <type>]");
    process.exit(1);
  }

  return { week, topic, append, typeFilter };
}

// ============================================================
// Step 1: Context Assembly
// ============================================================
function step1_context(week: number, topicFilter?: string) {
  log("Step 1", `Assembling context for Week ${week}`);

  const allTopics = loadTopicDefs();
  const topics = allTopics.filter((t) =>
    t.week === week && (!topicFilter || t.id === topicFilter)
  );

  const mdxContents: Record<string, string> = {};
  const researchContents: Record<string, string> = {};

  for (const topic of topics) {
    // Load MDX
    const mdxPath = path.join(WEEKS_DIR, `week-${week}`, `${topic.slug}.mdx`);
    if (fs.existsSync(mdxPath)) {
      mdxContents[topic.id] = fs.readFileSync(mdxPath, "utf-8");
      log("Step 1", `Loaded MDX: ${topic.slug}.mdx (${mdxContents[topic.id].length} chars)`);
    }

    // Load research.yaml if available
    const researchPath = path.join(CACHE_DIR, topic.id, "research.yaml");
    if (fs.existsSync(researchPath)) {
      researchContents[topic.id] = fs.readFileSync(researchPath, "utf-8");
      log("Step 1", `Loaded research: ${topic.id}/research.yaml`);
    }
  }

  const graph = loadCurriculumGraph();
  const existing = loadExistingQuestions(week);

  log("Step 1", `Topics: ${topics.length}, MDX: ${Object.keys(mdxContents).length}, Research: ${Object.keys(researchContents).length}, Existing Q: ${existing.length}`);

  return { topics, mdxContents, researchContents, graph, existing };
}

// ============================================================
// Step 2: Gap Analysis + Live Research
// ============================================================
async function step2_research(
  topics: TopicDef[],
  mdxContents: Record<string, string>,
  client: Anthropic
) {
  log("Step 2", "Running gap analysis + live research");

  const researchResults: Record<string, string> = {};

  for (const topic of topics) {
    const concepts = topic.key_concepts.map((c) => c.name).join(", ");
    log("Step 2", `Researching: ${topic.title} (${concepts})`);

    const searchPrompt = `You are researching deep, insightful questions that a university professor would ask about: ${topic.title}

Key concepts: ${concepts}

Search for:
1. Common misconceptions about these concepts
2. Subtle differences that students often miss
3. Deep connections between these concepts and related ones

For each search, extract the most surprising or insight-revealing findings.`;

    try {
      const response = await client.messages.create({
        model: MODEL,
        max_tokens: 4096,
        system: "You are a research assistant finding deep insights for exam question generation.",
        tools: [{ type: "web_search_20250305", name: "web_search", max_uses: 3 }],
        messages: [{ role: "user", content: searchPrompt }],
      });

      let text = "";
      for (const block of response.content) {
        if (block.type === "text") text += block.text;
      }
      researchResults[topic.id] = text;
      log("Step 2", `Research for ${topic.id}: ${text.length} chars`);
    } catch (err) {
      log("Step 2", `WARNING: Research failed for ${topic.id}: ${err}`);
    }
  }

  return researchResults;
}

// ============================================================
// Step 3: Question Generation
// ============================================================
async function step3_generate(
  week: number,
  topics: TopicDef[],
  mdxContents: Record<string, string>,
  researchContents: Record<string, string>,
  liveResearch: Record<string, string>,
  existing: Question[],
  client: Anthropic,
  typeFilter?: string
): Promise<Question[]> {
  log("Step 3", "Generating questions");

  // Build context
  let context = `# Week ${week} 콘텐츠 요약\n\n`;
  for (const topic of topics) {
    context += `## ${topic.title} (${topic.id})\n`;
    context += `핵심 개념: ${topic.key_concepts.map((c) => `${c.name} — ${c.hs_hint}`).join("; ")}\n\n`;
    if (mdxContents[topic.id]) {
      // Take first 2000 chars of MDX as summary
      context += mdxContents[topic.id].slice(0, 2000) + "\n...\n\n";
    }
    if (researchContents[topic.id]) {
      context += `### 리서치 데이터:\n${researchContents[topic.id].slice(0, 1500)}\n\n`;
    }
    if (liveResearch[topic.id]) {
      context += `### 실시간 조사 결과:\n${liveResearch[topic.id].slice(0, 1500)}\n\n`;
    }
  }

  const existingQs = existing.map((q) => q.question).join("\n- ");

  const typeInstruction = typeFilter
    ? `오직 "${typeFilter}" 유형의 질문만 생성하세요.`
    : `5가지 유형(why, mechanism, tradeoff, connection, counterfactual) 각각 최소 2개씩 생성하세요.`;

  const systemPrompt = `당신은 대학 AI/ML 과목의 교수입니다. 학생의 깊은 이해를 검증하는 통찰력 있는 질문을 만듭니다.

질문 유형:
- WHY: "왜 이것이 필요한가" (예: "신경망은 왜 비선형성이 필요한가?")
- MECHANISM: "이것은 어떻게 작동하는가" (예: "역전파에서 연쇄 법칙이 어떻게 적용되는가?")
- TRADEOFF: "A 대신 B를 쓰는 이유" (예: "Adam이 항상 SGD보다 나은가?")
- CONNECTION: "X와 Y의 관계" (예: "로지스틱 회귀와 신경망의 한 뉴런은 어떤 관계인가?")
- COUNTERFACTUAL: "X가 없다면 어떻게 되는가" (예: "활성화 함수 없이 10층을 쌓으면?")

절대 규칙:
- "X는 무엇인가?" 같은 빈칸 맞추기 질문은 금지
- "Y의 장점 3가지를 나열하시오" 같은 암기 질문은 금지
- 모든 질문은 2개 이상의 개념 연결이 필요해야 함
- 답변은 최소 3문장, "왜 이 답이 맞는지" 설명 포함
- 질문 자체는 고등학생이 이해할 수 있어야 함 (답은 어려워도 됨)

출력 형식: YAML (questions 배열만, metadata 없이)
각 질문: id, question, type, difficulty, topics, answer, sources, key_insight`;

  const userPrompt = `${context}

${typeInstruction}

기존 질문 (중복 금지):
${existingQs || "(없음)"}

Week ${week}에 대한 교수 질문 10-15개를 YAML 형식으로 생성하세요.
id는 w${week}-q01, w${week}-q02... 형식입니다.`;

  const response = await client.messages.create({
    model: MODEL,
    max_tokens: MAX_TOKENS,
    system: systemPrompt,
    messages: [{ role: "user", content: userPrompt }],
  });

  let yamlText = "";
  for (const block of response.content) {
    if (block.type === "text") yamlText += block.text;
  }

  // Clean up
  yamlText = yamlText
    .replace(/^```ya?ml\n?/m, "")
    .replace(/\n?```$/m, "")
    .trim();

  try {
    const questions = yaml.load(yamlText) as Question[];
    log("Step 3", `Generated ${questions.length} questions`);
    return Array.isArray(questions) ? questions : [];
  } catch {
    log("Step 3", `WARNING: YAML parse failed, retrying...`);
    return [];
  }
}

// ============================================================
// Step 4: Quality Review
// ============================================================
async function step4_review(
  questions: Question[],
  client: Anthropic
): Promise<Question[]> {
  log("Step 4", `Reviewing ${questions.length} questions`);

  const reviewPrompt = `당신은 학부생 조교입니다. 아래 교수 질문들을 1-5점으로 평가하세요.

평가 기준:
1. 깊이(depth): 답변에 2개 이상 개념 연결이 필요한가? (3점 미만 → 제거)
2. 명확성(clarity): 고등학생이 질문 자체를 이해할 수 있는가? (3점 미만 → 수정 필요)
3. 답변가능성(answerability): 콘텐츠를 읽으면 답변을 구성할 수 있는가? (3점 미만 → 제거)

각 질문에 대해 JSON 형식으로 출력:
[{"id": "w2-q01", "depth": 4, "clarity": 5, "answerability": 4, "pass": true, "note": ""}]

"pass"가 false인 질문은 제거됩니다.

질문 목록:
${yaml.dump(questions)}`;

  try {
    const response = await client.messages.create({
      model: MODEL,
      max_tokens: 4096,
      system: "학부 조교로서 교수의 시험 질문을 평가합니다. 엄격하게 평가하세요.",
      messages: [{ role: "user", content: reviewPrompt }],
    });

    let reviewText = "";
    for (const block of response.content) {
      if (block.type === "text") reviewText += block.text;
    }

    // Parse review results
    const jsonMatch = reviewText.match(/\[[\s\S]*\]/);
    if (jsonMatch) {
      const reviews = JSON.parse(jsonMatch[0]) as {
        id: string;
        pass: boolean;
        depth: number;
        clarity: number;
        answerability: number;
      }[];

      const passIds = new Set(reviews.filter((r) => r.pass).map((r) => r.id));
      const filtered = questions.filter((q) => passIds.has(q.id));
      const removed = questions.length - filtered.length;

      log("Step 4", `Passed: ${filtered.length}, Removed: ${removed}`);
      return filtered;
    }
  } catch (err) {
    log("Step 4", `WARNING: Review failed: ${err}. Keeping all questions.`);
  }

  return questions;
}

// ============================================================
// Output
// ============================================================
function writeOutput(week: number, questions: Question[], append: boolean) {
  const qaPath = path.join(QA_DIR, `week-${week}.yaml`);

  let allQuestions = questions;
  if (append && fs.existsSync(qaPath)) {
    const existing = loadExistingQuestions(week);
    // Re-number new questions
    const lastNum = existing.length > 0
      ? parseInt(existing[existing.length - 1].id.split("-q")[1]) || existing.length
      : 0;
    questions.forEach((q, i) => {
      q.id = `w${week}-q${String(lastNum + i + 1).padStart(2, "0")}`;
    });
    allQuestions = [...existing, ...questions];
  }

  // Compute metadata
  const byType: Record<string, number> = {};
  const byDifficulty: Record<string, number> = {};
  for (const q of allQuestions) {
    byType[q.type] = (byType[q.type] || 0) + 1;
    byDifficulty[q.difficulty] = (byDifficulty[q.difficulty] || 0) + 1;
  }

  const output: QAFile = {
    metadata: {
      week,
      generated_at: new Date().toISOString().slice(0, 10),
      total_questions: allQuestions.length,
      by_type: byType,
      by_difficulty: byDifficulty,
    },
    questions: allQuestions,
  };

  fs.writeFileSync(qaPath, yaml.dump(output, { lineWidth: 120, noRefs: true }));
  log("Output", `Written: ${qaPath} (${allQuestions.length} questions)`);
}

// ============================================================
// Main
// ============================================================
async function main() {
  const { week: weekArg, topic, append, typeFilter } = parseArgs();
  const allTopics = loadTopicDefs();

  let week = weekArg;
  if (!week && topic) {
    const t = allTopics.find((t) => t.id === topic);
    if (!t) { console.error(`Topic not found: ${topic}`); process.exit(1); }
    week = t.week;
  }
  if (!week) { console.error("Week required"); process.exit(1); }

  console.log(`\nInsight Question Generator`);
  console.log(`Week: ${week} | Append: ${append} | Type: ${typeFilter || "all"}\n`);

  const { topics, mdxContents, researchContents, existing } = step1_context(week, topic || undefined);

  const client = new Anthropic();

  const liveResearch = await step2_research(topics, mdxContents, client);
  const questions = await step3_generate(
    week, topics, mdxContents, researchContents, liveResearch, existing, client, typeFilter || undefined
  );

  if (questions.length === 0) {
    console.error("No questions generated. Check API responses.");
    process.exit(1);
  }

  const reviewed = await step4_review(questions, client);
  writeOutput(week, reviewed, append);

  console.log(`\nDone: ${reviewed.length} questions for Week ${week}`);
}

main().catch((err) => {
  console.error("Fatal error:", err);
  process.exit(1);
});
