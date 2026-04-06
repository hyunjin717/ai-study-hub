/**
 * AI Study Hub — Content Quality Checker
 *
 * 각 MDX 파일의 품질을 자동 측정하고 점수화한다.
 *
 * Usage:
 *   npx tsx scripts/check-content-quality.ts
 *   npx tsx scripts/check-content-quality.ts --week 1
 *   npx tsx scripts/check-content-quality.ts --file content/weeks/week-1/regression.mdx
 */

import fs from "fs";
import path from "path";
import yaml from "js-yaml";

const ROOT = process.cwd();
const CONTENT_DIR = path.join(ROOT, "content");
const WEEKS_DIR = path.join(CONTENT_DIR, "weeks");

// ============================================================
// Types
// ============================================================
interface TopicDef {
  id: string;
  week: number;
  slug: string;
  title: string;
  depth: "overview" | "standard" | "deep";
}

interface QualityReport {
  file: string;
  topicId: string;
  title: string;
  depth: string;
  scores: {
    narrative: number;
    math: number;
    images: number;
    terms: number;
    cites: number;
    length: number;
    crossWeek: number;
  };
  total: number;
  pass: boolean;
  details: string[];
}

// ============================================================
// Scoring
// ============================================================
const WEIGHTS = {
  narrative: 0.25,
  math: 0.1,
  images: 0.15,
  terms: 0.2,
  cites: 0.1,
  length: 0.1,
  crossWeek: 0.1,
};

const MIN_TOTAL = 7.0;
const MIN_NARRATIVE = 6;
const MIN_TERMS = 7;

function scoreNarrative(content: string): { score: number; details: string[] } {
  const details: string[] = [];
  const sections = content.split(/^## /m).filter(Boolean);

  const narrativeKeywords = ["문제", "왜", "한계", "해결", "등장", "시도", "부족", "대안", "트렌드"];
  let sectionsWithNarrative = 0;

  for (const section of sections) {
    const hasNarrative = narrativeKeywords.some((kw) => section.includes(kw));
    if (hasNarrative) sectionsWithNarrative++;
  }

  const ratio = sections.length > 0 ? sectionsWithNarrative / sections.length : 0;
  const score = Math.min(10, Math.round(ratio * 10 * 1.2)); // 1.2x boost

  const hasIntro = content.includes("이 토픽을 공부하는 이유");
  const hasOutro = content.includes("다음 단계로") || content.includes("정리:");

  if (!hasIntro) details.push("Missing: '이 토픽을 공부하는 이유' section");
  if (!hasOutro) details.push("Missing: '정리: 다음 단계로' section");
  details.push(`Narrative keywords in ${sectionsWithNarrative}/${sections.length} sections`);

  return { score: Math.min(10, score + (hasIntro ? 1 : 0) + (hasOutro ? 1 : 0)), details };
}

function scoreMath(content: string): { score: number; details: string[] } {
  const details: string[] = [];
  const blockMath = (content.match(/\$\$[\s\S]*?\$\$/g) || []).length;
  const inlineMath = (content.match(/(?<!\$)\$(?!\$)[^$]+\$(?!\$)/g) || []).length;
  const textMath = (content.match(/SUM_|x\^2|1\/n|w\*x/g) || []).length;

  const total = blockMath + inlineMath;
  details.push(`KaTeX: ${blockMath} block + ${inlineMath} inline = ${total}`);
  if (textMath > 0) details.push(`WARNING: ${textMath} text-based math expressions found`);

  let score = Math.min(10, total >= 10 ? 10 : total >= 5 ? 8 : total >= 2 ? 6 : total >= 1 ? 4 : 0);
  if (textMath > 0) score = Math.max(0, score - 2);

  return { score, details };
}

function scoreImages(content: string, depth: string): { score: number; details: string[] } {
  const details: string[] = [];
  const images = (content.match(/!\[.*?\]\(.*?\)/g) || []).length;
  const placeholders = (content.match(/\{\/\* IMAGE:.*?\*\/\}/g) || []).length;
  const minImages = depth === "deep" ? 4 : 2;

  details.push(`Images: ${images} rendered + ${placeholders} placeholders (min: ${minImages})`);

  const total = images + placeholders;
  const score = total >= minImages ? 10 : total >= minImages - 1 ? 7 : total >= 1 ? 4 : 0;

  return { score, details };
}

function scoreTerms(content: string): { score: number; details: string[] } {
  const details: string[] = [];
  const terms = (content.match(/<Term id="[^"]+">.*?<\/Term>/g) || []).length;

  details.push(`<Term> components: ${terms}`);

  const score = terms >= 10 ? 10 : terms >= 5 ? 8 : terms >= 3 ? 6 : terms >= 1 ? 4 : 0;

  return { score, details };
}

function scoreCites(content: string, depth: string): { score: number; details: string[] } {
  const details: string[] = [];
  const cites = (content.match(/<Cite id="[^"]+"/g) || []).length;
  const minCites = depth === "deep" ? 5 : 3;

  details.push(`<Cite> references: ${cites} (min: ${minCites})`);

  const score = cites >= minCites ? 10 : cites >= minCites - 1 ? 7 : cites >= 1 ? 4 : 0;

  return { score, details };
}

function scoreLength(content: string, depth: string): { score: number; details: string[] } {
  const details: string[] = [];
  const lines = content.split("\n").length;
  const minLines = depth === "deep" ? 300 : depth === "standard" ? 200 : 100;
  const targetLines = depth === "deep" ? 450 : depth === "standard" ? 300 : 150;

  details.push(`Lines: ${lines} (min: ${minLines}, target: ${targetLines})`);

  const score = lines >= targetLines ? 10 : lines >= minLines ? 7 : lines >= minLines * 0.7 ? 5 : 2;

  return { score, details };
}

function scoreCrossWeek(content: string): { score: number; details: string[] } {
  const details: string[] = [];
  const hasIntroConnection =
    content.includes("주차") && content.includes("이 토픽을 공부하는 이유");
  const hasOutroConnection =
    (content.includes("다음") || content.includes("이후")) &&
    (content.includes("주차") || content.includes("토픽"));

  const weekRefs = (content.match(/\d주차/g) || []).length;
  details.push(`Week references: ${weekRefs}`);

  let score = 0;
  if (hasIntroConnection) score += 4;
  if (hasOutroConnection) score += 4;
  if (weekRefs >= 3) score += 2;
  else if (weekRefs >= 1) score += 1;

  return { score: Math.min(10, score), details };
}

// ============================================================
// Main
// ============================================================
function analyzeFile(filePath: string, topicDef?: TopicDef): QualityReport {
  const content = fs.readFileSync(filePath, "utf-8");
  const depth = topicDef?.depth || "standard";

  const narrative = scoreNarrative(content);
  const math = scoreMath(content);
  const images = scoreImages(content, depth);
  const terms = scoreTerms(content);
  const cites = scoreCites(content, depth);
  const length = scoreLength(content, depth);
  const crossWeek = scoreCrossWeek(content);

  const scores = {
    narrative: narrative.score,
    math: math.score,
    images: images.score,
    terms: terms.score,
    cites: cites.score,
    length: length.score,
    crossWeek: crossWeek.score,
  };

  const total = Number(
    (
      scores.narrative * WEIGHTS.narrative +
      scores.math * WEIGHTS.math +
      scores.images * WEIGHTS.images +
      scores.terms * WEIGHTS.terms +
      scores.cites * WEIGHTS.cites +
      scores.length * WEIGHTS.length +
      scores.crossWeek * WEIGHTS.crossWeek
    ).toFixed(1)
  );

  const pass =
    total >= MIN_TOTAL && scores.narrative >= MIN_NARRATIVE && scores.terms >= MIN_TERMS;

  return {
    file: path.relative(ROOT, filePath),
    topicId: topicDef?.id || "unknown",
    title: topicDef?.title || path.basename(filePath),
    depth,
    scores,
    total,
    pass,
    details: [
      ...narrative.details,
      ...math.details,
      ...images.details,
      ...terms.details,
      ...cites.details,
      ...length.details,
      ...crossWeek.details,
    ],
  };
}

function printReport(report: QualityReport) {
  const icon = report.pass ? "✓" : "✗";
  console.log(`\n${icon} ${report.title} (${report.depth})`);
  console.log(`  File: ${report.file}`);
  console.log(`  서사 구조:  ${report.scores.narrative}/10 (weight: ${WEIGHTS.narrative})`);
  console.log(`  수식:      ${report.scores.math}/10 (weight: ${WEIGHTS.math})`);
  console.log(`  이미지:    ${report.scores.images}/10 (weight: ${WEIGHTS.images})`);
  console.log(`  용어 해설: ${report.scores.terms}/10 (weight: ${WEIGHTS.terms})`);
  console.log(`  출처:      ${report.scores.cites}/10 (weight: ${WEIGHTS.cites})`);
  console.log(`  분량:      ${report.scores.length}/10 (weight: ${WEIGHTS.length})`);
  console.log(`  주차 연결: ${report.scores.crossWeek}/10 (weight: ${WEIGHTS.crossWeek})`);
  console.log(`  TOTAL:     ${report.total}/10 ${report.pass ? "PASS" : "FAIL"}`);

  if (report.details.some((d) => d.startsWith("WARNING") || d.startsWith("Missing"))) {
    console.log(`  Issues:`);
    for (const d of report.details) {
      if (d.startsWith("WARNING") || d.startsWith("Missing")) {
        console.log(`    ⚠ ${d}`);
      }
    }
  }
}

function main() {
  const args = process.argv.slice(2);

  // Load topic definitions
  const topicDefsPath = path.join(CONTENT_DIR, "topic-definitions.yaml");
  let topicDefs: TopicDef[] = [];
  if (fs.existsSync(topicDefsPath)) {
    const parsed = yaml.load(fs.readFileSync(topicDefsPath, "utf-8")) as { topics: TopicDef[] };
    topicDefs = parsed.topics;
  }

  let files: string[] = [];

  if (args.includes("--file") && args[args.indexOf("--file") + 1]) {
    files = [path.resolve(args[args.indexOf("--file") + 1])];
  } else if (args.includes("--week") && args[args.indexOf("--week") + 1]) {
    const week = args[args.indexOf("--week") + 1];
    const weekDir = path.join(WEEKS_DIR, `week-${week}`);
    if (fs.existsSync(weekDir)) {
      files = fs.readdirSync(weekDir).filter((f) => f.endsWith(".mdx")).map((f) => path.join(weekDir, f));
    }
  } else {
    // All weeks
    if (fs.existsSync(WEEKS_DIR)) {
      for (const week of fs.readdirSync(WEEKS_DIR).sort()) {
        const weekDir = path.join(WEEKS_DIR, week);
        if (fs.statSync(weekDir).isDirectory()) {
          for (const file of fs.readdirSync(weekDir).filter((f) => f.endsWith(".mdx"))) {
            files.push(path.join(weekDir, file));
          }
        }
      }
    }
  }

  if (files.length === 0) {
    console.log("No MDX files found.");
    return;
  }

  console.log(`\nAI Study Hub — Content Quality Report`);
  console.log(`${"=".repeat(50)}`);

  const reports: QualityReport[] = [];
  for (const file of files) {
    const slug = path.basename(file, ".mdx");
    const topicDef = topicDefs.find((t) => t.slug === slug);
    const report = analyzeFile(file, topicDef);
    reports.push(report);
    printReport(report);
  }

  // Summary
  const passed = reports.filter((r) => r.pass).length;
  const avg = Number((reports.reduce((s, r) => s + r.total, 0) / reports.length).toFixed(1));

  console.log(`\n${"=".repeat(50)}`);
  console.log(`SUMMARY: ${passed}/${reports.length} passed | Average: ${avg}/10`);
  console.log(`${"=".repeat(50)}\n`);
}

main();
