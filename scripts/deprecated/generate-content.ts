/**
 * AI Study Hub — Content Generation Pipeline
 *
 * 7단계 파이프라인:
 *   Step 0: Curriculum Planner (로컬)
 *   Step 1: Deep Researcher (Claude API + WebSearch)
 *   Step 2: MDX Writer (Claude API)
 *   Step 3: Comprehension Reviewer (Claude API, 고등학생 페르소나)
 *   Step 4: Image Generator (Gemini API)
 *   Step 5: Metadata Updater (로컬)
 *   Step 6: Validator (npm run validate && build)
 *
 * Usage:
 *   npx tsx scripts/generate-content.ts --topic w2-backprop
 *   npx tsx scripts/generate-content.ts --topic w2-backprop --from step2
 *   npx tsx scripts/generate-content.ts --week 2
 *   npx tsx scripts/generate-content.ts --all
 */

import Anthropic from "@anthropic-ai/sdk";
import fs from "fs";
import path from "path";
import yaml from "js-yaml";
import { execSync } from "child_process";

// Load .env file
const envPath = path.join(process.cwd(), ".env");
if (fs.existsSync(envPath)) {
  for (const line of fs.readFileSync(envPath, "utf-8").split("\n")) {
    const match = line.match(/^([^#=]+)=(.*)$/);
    if (match && !process.env[match[1].trim()]) {
      process.env[match[1].trim()] = match[2].trim();
    }
  }
}

// ============================================================
// Config
// ============================================================
const ROOT = process.cwd();
const CONTENT_DIR = path.join(ROOT, "content");
const CACHE_DIR = path.join(ROOT, ".content-cache");
const WEEKS_DIR = path.join(CONTENT_DIR, "weeks");
const DIAGRAMS_BASE = path.join(ROOT, "public/diagrams");

const MODEL = "claude-sonnet-4-20250514";
const MAX_TOKENS = 8192;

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
  depth: "overview" | "standard" | "deep";
  why_matters: string;
  key_concepts: { name: string; hs_hint: string }[];
  cross_week_connections: {
    from: string;
    concept: string;
    how: string;
  }[];
  diagrams_needed: string[];
}

interface CurriculumGraph {
  nodes: { id: string; type: string; label: string; week: number; slug?: string }[];
  edges: { source: string; target: string }[];
  domains: { id: string; label: string }[];
}

// ============================================================
// Helpers
// ============================================================
function loadTopicDefs(): TopicDef[] {
  const raw = fs.readFileSync(path.join(CONTENT_DIR, "topic-definitions.yaml"), "utf-8");
  const parsed = yaml.load(raw) as { topics: TopicDef[] };
  return parsed.topics;
}

function loadCurriculumGraph(): CurriculumGraph {
  const raw = fs.readFileSync(path.join(CONTENT_DIR, "curriculum-graph.json"), "utf-8");
  return JSON.parse(raw);
}

function loadGoldenTemplate(): string {
  return fs.readFileSync(path.join(CONTENT_DIR, "golden-template.md"), "utf-8");
}

function ensureDir(dir: string) {
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
}

function topicCacheDir(topicId: string): string {
  const dir = path.join(CACHE_DIR, topicId);
  ensureDir(dir);
  return dir;
}

function log(step: string, msg: string) {
  const ts = new Date().toISOString().slice(11, 19);
  console.log(`[${ts}] [${step}] ${msg}`);
}

function parseArgs(): { topics: string[]; fromStep: number } {
  const args = process.argv.slice(2);
  let topics: string[] = [];
  let fromStep = 0;

  const allTopics = loadTopicDefs();

  for (let i = 0; i < args.length; i++) {
    if (args[i] === "--topic" && args[i + 1]) {
      topics.push(args[i + 1]);
      i++;
    } else if (args[i] === "--week" && args[i + 1]) {
      const week = parseInt(args[i + 1]);
      topics = allTopics.filter((t) => t.week === week).map((t) => t.id);
      i++;
    } else if (args[i] === "--all") {
      topics = allTopics.map((t) => t.id);
    } else if (args[i] === "--from" && args[i + 1]) {
      const stepStr = args[i + 1].replace("step", "");
      fromStep = parseInt(stepStr);
      i++;
    }
  }

  if (topics.length === 0) {
    console.error("Usage: npx tsx scripts/generate-content.ts --topic <id> [--from stepN]");
    console.error("       npx tsx scripts/generate-content.ts --week <N>");
    console.error("       npx tsx scripts/generate-content.ts --all");
    process.exit(1);
  }

  return { topics, fromStep };
}

// ============================================================
// Step 0: Curriculum Planner (local)
// ============================================================
function step0_plan(topic: TopicDef, allTopics: TopicDef[], graph: CurriculumGraph): string {
  log("Step 0", `Planning: ${topic.title}`);

  const prereqs = allTopics.filter((t) => topic.prerequisites.includes(t.id));
  const dependents = allTopics.filter((t) => t.prerequisites.includes(topic.id));

  const plan = {
    topic_id: topic.id,
    title: topic.title,
    week: topic.week,
    depth: topic.depth,
    why_matters: topic.why_matters,
    prerequisite_topics: prereqs.map((p) => ({
      id: p.id,
      title: p.title,
      key_concepts: p.key_concepts.map((c) => c.name),
    })),
    dependent_topics: dependents.map((d) => ({
      id: d.id,
      title: d.title,
    })),
    cross_week_connections: topic.cross_week_connections,
    key_concepts: topic.key_concepts,
    diagrams_needed: topic.diagrams_needed,
    min_lines: topic.depth === "deep" ? 300 : topic.depth === "standard" ? 200 : 100,
    min_images: topic.depth === "deep" ? 4 : 2,
    min_cites: topic.depth === "deep" ? 5 : 3,
  };

  const planPath = path.join(topicCacheDir(topic.id), "plan.yaml");
  fs.writeFileSync(planPath, yaml.dump(plan, { lineWidth: 120 }));
  log("Step 0", `Plan saved: ${planPath}`);
  return planPath;
}

// ============================================================
// Step 1: Deep Researcher (Claude API + WebSearch)
// ============================================================
async function step1_research(topic: TopicDef, client: Anthropic): Promise<string> {
  log("Step 1", `Researching: ${topic.title}`);

  const planPath = path.join(topicCacheDir(topic.id), "plan.yaml");
  const plan = fs.readFileSync(planPath, "utf-8");

  const systemPrompt = `You are a deep research assistant for an AI/ML educational content project.
Your job: conduct thorough multi-step research on the given topic and produce a structured YAML research document.

RESEARCH STRATEGY:
- Round 1: Broad overview of the topic — core concepts, terminology
- Round 2: Original papers, historical development, who invented what and when
- Round 3: Practical applications, current trends (2024-2026), alternatives

OUTPUT FORMAT: A YAML document with this structure:
\`\`\`yaml
sections:
  - title: "Section Title"
    narrative_beat: problem|attempt|limitation|solution|current_trend
    key_facts:
      - "Fact 1"
      - "Fact 2"
    terms_to_define:
      - term: "Term"
        hs_definition: "Explanation a high school student would understand"
    sources:
      - id: author_year
        title: "Paper/Book Title"
        authors: "Authors"
        year: YYYY
        url: "https://..."
\`\`\`

IMPORTANT:
- Every technical term beyond high school level MUST have an hs_definition
- Include original papers with URLs when possible
- Cover the historical narrative: who tried what, what failed, what replaced it
- Research at least 3 rounds of web search with increasingly specific queries
- Output ONLY the YAML — no markdown wrapping, no explanation`;

  const userPrompt = `Research the following topic thoroughly.

TOPIC: ${topic.title}
CURRICULUM CONTEXT:
${plan}

Conduct multi-step web research:
1. Search for overview and fundamentals
2. Search for original papers and historical context
3. Search for practical applications and 2024-2026 trends

Produce a comprehensive research.yaml document.`;

  const response = await client.messages.create({
    model: MODEL,
    max_tokens: MAX_TOKENS,
    system: systemPrompt,
    tools: [
      {
        type: "web_search_20250305",
        name: "web_search",
        max_uses: 10,
      },
    ],
    messages: [{ role: "user", content: userPrompt }],
  });

  // Extract text from response
  let researchContent = "";
  for (const block of response.content) {
    if (block.type === "text") {
      researchContent += block.text;
    }
  }

  // Clean up: remove yaml code fences if present
  researchContent = researchContent
    .replace(/^```ya?ml\n?/m, "")
    .replace(/\n?```$/m, "")
    .trim();

  const researchPath = path.join(topicCacheDir(topic.id), "research.yaml");
  fs.writeFileSync(researchPath, researchContent);
  log("Step 1", `Research saved: ${researchPath} (${researchContent.length} chars)`);
  return researchPath;
}

// ============================================================
// Step 2: MDX Writer (Claude API)
// ============================================================
async function step2_write(topic: TopicDef, client: Anthropic): Promise<string> {
  log("Step 2", `Writing MDX: ${topic.title}`);

  const cache = topicCacheDir(topic.id);
  const plan = fs.readFileSync(path.join(cache, "plan.yaml"), "utf-8");
  const research = fs.readFileSync(path.join(cache, "research.yaml"), "utf-8");
  const template = loadGoldenTemplate();

  const systemPrompt = `You are an expert educational content writer for an AI/ML study hub.
You write MDX content that is SO clear and well-structured that a high school student can understand deep technical concepts.

ABSOLUTE RULES:
1. Every section follows the narrative arc: Problem → Attempt → Limitation → Solution → Current Trend
2. Every technical term beyond high school level is explained inline in plain Korean
3. Use <Term id="term-id">용어</Term> for glossary terms
4. Use <Cite id="source-id" /> for citations
5. Math formulas use KaTeX: inline $formula$ or block $$formula$$
6. NEVER use text-based math (SUM_i, x^2). Always KaTeX.
11. Internal links MUST use route paths, NOT file paths:
    - WRONG: [회귀](/weeks/week-1/regression)
    - CORRECT: [회귀](/week/1/regression)
    - Pattern: /week/{weekNumber}/{slug}
7. Image placeholders: {/* IMAGE: description */}
8. Start with "## 이 토픽을 공부하는 이유" connecting to prerequisite topics
9. End with "## 정리: 다음 단계로" connecting to dependent topics
10. Write in Korean. Technical terms in original English with Korean translation.

TONE: Like a brilliant tutor who explains complex ideas with everyday analogies.
Use "~이다" formal style but keep it approachable.`;

  const userPrompt = `Write a complete MDX file for this topic.

TOPIC: ${topic.title}
DEPTH: ${topic.depth} (minimum ${topic.depth === "deep" ? 300 : 200} lines)

CURRICULUM PLAN:
${plan}

RESEARCH DATA:
${research}

GOLDEN TEMPLATE (follow this structure):
${template}

Generate the full MDX content. Do NOT include frontmatter or title heading — just the content starting from "## 이 토픽을 공부하는 이유".`;

  const response = await client.messages.create({
    model: MODEL,
    max_tokens: MAX_TOKENS,
    system: systemPrompt,
    messages: [{ role: "user", content: userPrompt }],
  });

  let mdxContent = "";
  for (const block of response.content) {
    if (block.type === "text") {
      mdxContent += block.text;
    }
  }

  // Clean up code fences if present
  mdxContent = mdxContent
    .replace(/^```mdx?\n?/m, "")
    .replace(/\n?```$/m, "")
    .trim();

  const draftPath = path.join(cache, "draft.mdx");
  fs.writeFileSync(draftPath, mdxContent);
  log("Step 2", `Draft saved: ${draftPath} (${mdxContent.split("\n").length} lines)`);
  return draftPath;
}

// ============================================================
// Step 3: Comprehension Reviewer (Claude API, HS persona)
// ============================================================
async function step3_review(topic: TopicDef, client: Anthropic): Promise<string> {
  log("Step 3", `Reviewing: ${topic.title}`);

  const cache = topicCacheDir(topic.id);
  const draft = fs.readFileSync(path.join(cache, "draft.mdx"), "utf-8");

  const MAX_ITERATIONS = 2;
  let currentContent = draft;

  for (let i = 0; i < MAX_ITERATIONS; i++) {
    log("Step 3", `Review iteration ${i + 1}/${MAX_ITERATIONS}`);

    const reviewResponse = await client.messages.create({
      model: MODEL,
      max_tokens: MAX_TOKENS,
      system: `You are a smart Korean high school student (고등학생) reading an AI/ML study guide.
You do NOT know any technical terms beyond what's taught in Korean high school math and science.

Your job:
1. Read the content carefully
2. Flag EVERY sentence or term you don't understand
3. For each flag, suggest a fix (add explanation, add analogy, simplify)

Output format:
FLAGS:
- line: "the problematic sentence"
  type: unknown_term | too_abstract | missing_context | needs_image
  suggestion: "how to fix it"

If you find NO issues, output: PASS

Then output the FULL REVISED content with all fixes applied.
Start the revised content after a line that says "---REVISED---"`,
      messages: [
        {
          role: "user",
          content: `Review this AI/ML educational content. Flag anything a Korean high school student wouldn't understand.\n\n${currentContent}`,
        },
      ],
    });

    let reviewText = "";
    for (const block of reviewResponse.content) {
      if (block.type === "text") {
        reviewText += block.text;
      }
    }

    // Check if PASS
    if (reviewText.includes("PASS") && !reviewText.includes("---REVISED---")) {
      log("Step 3", `PASS on iteration ${i + 1}`);
      break;
    }

    // Extract revised content
    const revisedIdx = reviewText.indexOf("---REVISED---");
    if (revisedIdx !== -1) {
      currentContent = reviewText
        .slice(revisedIdx + "---REVISED---".length)
        .trim()
        .replace(/^```mdx?\n?/m, "")
        .replace(/\n?```$/m, "")
        .trim();
      log("Step 3", `Revised content: ${currentContent.split("\n").length} lines`);
    } else {
      log("Step 3", `No revised content found, keeping current version`);
      break;
    }
  }

  const reviewedPath = path.join(cache, "reviewed.mdx");
  fs.writeFileSync(reviewedPath, currentContent);
  log("Step 3", `Reviewed saved: ${reviewedPath}`);
  return reviewedPath;
}

// ============================================================
// Step 4: Image Generator (Gemini API)
// ============================================================
async function step4_images(topic: TopicDef): Promise<void> {
  log("Step 4", `Generating images: ${topic.title}`);

  const cache = topicCacheDir(topic.id);
  const content = fs.readFileSync(path.join(cache, "reviewed.mdx"), "utf-8");
  const outputDir = path.join(DIAGRAMS_BASE, `week-${topic.week}`);
  ensureDir(outputDir);

  // Extract IMAGE placeholders
  const imageRegex = /\{\/\* IMAGE: (.+?) \*\/\}/g;
  const matches = [...content.matchAll(imageRegex)];

  if (matches.length === 0) {
    log("Step 4", "No image placeholders found");
    return;
  }

  const API_KEY = process.env.GOOGLE_API_KEY;
  if (!API_KEY) {
    log("Step 4", "WARNING: GOOGLE_API_KEY not set, skipping image generation");
    return;
  }

  let updatedContent = content;

  for (let i = 0; i < matches.length; i++) {
    const description = matches[i][1];
    const filename = `${topic.slug}-${i + 1}.png`;
    const filepath = path.join(outputDir, filename);
    const mdPath = `/diagrams/week-${topic.week}/${filename}`;

    log("Step 4", `Generating ${i + 1}/${matches.length}: ${filename}`);

    try {
      const geminiPrompt = `다음 교육용 다이어그램을 생성해주세요: ${description}

스타일 요구사항:
- 깔끔한 밝은 배경, 모던 플랫 디자인
- 설명 텍스트는 한국어, 핵심 기술 용어(Loss, Sigmoid, ReLU, Adam, Epoch 등)는 영어 원문 유지
- 수식은 수학 표기법으로 (분수, 편미분 기호 등)
- y축 레이블은 세로로 쓰지 않고 그래프 옆에 가로로 표기
- 교과서 수준의 전문적이고 읽기 쉬운 다이어그램
- 파란/보라 계열 기본 색상, 빨간/주황 강조 색상`;

      const resp = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-3-pro-image-preview:generateContent?key=${API_KEY}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            contents: [{ parts: [{ text: geminiPrompt }] }],
            generationConfig: {
              responseModalities: ["TEXT", "IMAGE"],
            },
          }),
        }
      );

      if (!resp.ok) {
        log("Step 4", `WARNING: Gemini API error (${resp.status}), keeping placeholder`);
        continue;
      }

      const data = await resp.json();
      const imagePart = data.candidates?.[0]?.content?.parts?.find(
        (p: { inlineData?: { data: string } }) => p.inlineData
      );

      if (imagePart?.inlineData?.data) {
        fs.writeFileSync(filepath, Buffer.from(imagePart.inlineData.data, "base64"));
        // Replace placeholder with image reference
        updatedContent = updatedContent.replace(
          matches[i][0],
          `![${description}](${mdPath})`
        );
        log("Step 4", `Saved: ${filepath}`);
      } else {
        log("Step 4", `WARNING: No image data returned for ${filename}`);
      }
    } catch (err) {
      log("Step 4", `WARNING: Image generation failed for ${filename}: ${err}`);
    }

    // Rate limit: wait 2s between Gemini calls
    if (i < matches.length - 1) {
      await new Promise((r) => setTimeout(r, 2000));
    }
  }

  // Save updated content
  fs.writeFileSync(path.join(cache, "reviewed.mdx"), updatedContent);

  // Also write to final location
  const weekDir = path.join(WEEKS_DIR, `week-${topic.week}`);
  ensureDir(weekDir);
  const finalPath = path.join(weekDir, `${topic.slug}.mdx`);
  fs.writeFileSync(finalPath, updatedContent);
  log("Step 4", `Final MDX: ${finalPath}`);
}

// ============================================================
// Step 5: Metadata Updater (local)
// ============================================================
function step5_metadata(topic: TopicDef): void {
  log("Step 5", `Updating metadata: ${topic.title}`);

  const cache = topicCacheDir(topic.id);
  const content = fs.readFileSync(path.join(cache, "reviewed.mdx"), "utf-8");

  // Extract Term IDs used in content
  const termRegex = /<Term id="([^"]+)">/g;
  const usedTermIds = new Set([...content.matchAll(termRegex)].map((m) => m[1]));

  // Extract Cite IDs used in content
  const citeRegex = /<Cite id="([^"]+)"/g;
  const usedCiteIds = new Set([...content.matchAll(citeRegex)].map((m) => m[1]));

  // Load existing glossary and bibliography
  const glossaryPath = path.join(CONTENT_DIR, "glossary.yaml");
  const bibPath = path.join(CONTENT_DIR, "bibliography.yaml");

  const glossary = yaml.load(fs.readFileSync(glossaryPath, "utf-8")) as {
    id: string;
    term: string;
    definition: string;
    weeks: number[];
  }[];
  const bib = yaml.load(fs.readFileSync(bibPath, "utf-8")) as {
    id: string;
    type: string;
    title: string;
  }[];

  const existingTermIds = new Set(glossary.map((g) => g.id));
  const existingBibIds = new Set(bib.map((b) => b.id));

  // Report missing entries (don't auto-add to avoid corruption)
  const missingTerms = [...usedTermIds].filter((id) => !existingTermIds.has(id));
  const missingCites = [...usedCiteIds].filter((id) => !existingBibIds.has(id));

  if (missingTerms.length > 0) {
    log("Step 5", `WARNING: Missing glossary entries: ${missingTerms.join(", ")}`);
    log("Step 5", `Add these to content/glossary.yaml manually or in the next iteration`);
  }

  if (missingCites.length > 0) {
    log("Step 5", `WARNING: Missing bibliography entries: ${missingCites.join(", ")}`);
    log("Step 5", `Add these to content/bibliography.yaml manually or in the next iteration`);
  }

  if (missingTerms.length === 0 && missingCites.length === 0) {
    log("Step 5", "All Term and Cite references are valid");
  }
}

// ============================================================
// Step 6: Validator
// ============================================================
function step6_validate(): boolean {
  log("Step 6", "Running validation...");

  try {
    execSync("npm run validate", { cwd: ROOT, stdio: "pipe" });
    log("Step 6", "validate: PASS");
  } catch (err) {
    log("Step 6", `validate: FAIL — ${err}`);
    return false;
  }

  try {
    execSync("npm run build", { cwd: ROOT, stdio: "pipe", timeout: 120000 });
    log("Step 6", "build: PASS");
  } catch (err) {
    log("Step 6", `build: FAIL — ${err}`);
    return false;
  }

  return true;
}

// ============================================================
// Main Pipeline
// ============================================================
async function runPipeline(topicId: string, fromStep: number) {
  const allTopics = loadTopicDefs();
  const topic = allTopics.find((t) => t.id === topicId);

  if (!topic) {
    console.error(`Topic not found: ${topicId}`);
    process.exit(1);
  }

  const graph = loadCurriculumGraph();
  const client = new Anthropic();

  console.log(`\n${"=".repeat(60)}`);
  console.log(`GENERATING: ${topic.title} (${topic.id})`);
  console.log(`Depth: ${topic.depth} | Week: ${topic.week} | From: step${fromStep}`);
  console.log(`${"=".repeat(60)}\n`);

  const startTime = Date.now();

  try {
    // Step 0: Plan
    if (fromStep <= 0) {
      step0_plan(topic, allTopics, graph);
    }

    // Step 1: Research
    if (fromStep <= 1) {
      await step1_research(topic, client);
    }

    // Step 2: Write MDX
    if (fromStep <= 2) {
      await step2_write(topic, client);
    }

    // Step 3: Comprehension Review
    if (fromStep <= 3) {
      await step3_review(topic, client);
    }

    // Step 4: Images
    if (fromStep <= 4) {
      await step4_images(topic);
    }

    // Step 5: Metadata
    if (fromStep <= 5) {
      step5_metadata(topic);
    }

    // Step 6: Validate
    if (fromStep <= 6) {
      const valid = step6_validate();
      if (!valid) {
        log("Step 6", "WARNING: Validation failed. Check errors above.");
      }
    }

    const elapsed = ((Date.now() - startTime) / 1000).toFixed(1);
    console.log(`\n✓ DONE: ${topic.title} in ${elapsed}s`);
    console.log(`  Output: content/weeks/week-${topic.week}/${topic.slug}.mdx`);
    console.log(`  Cache:  .content-cache/${topic.id}/\n`);
  } catch (err) {
    const elapsed = ((Date.now() - startTime) / 1000).toFixed(1);
    console.error(`\n✗ FAILED: ${topic.title} after ${elapsed}s`);
    console.error(`  Error: ${err}`);
    console.error(`  Resume: npx tsx scripts/generate-content.ts --topic ${topic.id} --from step<N>\n`);
    process.exit(1);
  }
}

// ============================================================
// Entry
// ============================================================
async function main() {
  const { topics, fromStep } = parseArgs();

  console.log(`\nAI Study Hub Content Generator`);
  console.log(`Topics: ${topics.length} | Starting from: step${fromStep}\n`);

  for (const topicId of topics) {
    await runPipeline(topicId, fromStep);
  }

  console.log(`\n${"=".repeat(60)}`);
  console.log(`ALL DONE: ${topics.length} topic(s) generated`);
  console.log(`${"=".repeat(60)}\n`);
}

main().catch((err) => {
  console.error("Fatal error:", err);
  process.exit(1);
});
