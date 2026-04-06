/**
 * AI Study Hub — Image Generator (Gemini API)
 *
 * MDX 파일에서 {/* IMAGE: description *\/} 플레이스홀더를 찾아
 * Gemini API로 교육용 다이어그램을 생성하고, 플레이스홀더를 이미지 참조로 교체한다.
 *
 * Usage:
 *   npx tsx scripts/generate-images.ts --topic w2-backprop
 *   npx tsx scripts/generate-images.ts --file .content-cache/w2-backprop/reviewed.mdx --week 2 --slug backprop
 */

import fs from "fs";
import path from "path";
import yaml from "js-yaml";

const ROOT = process.cwd();
const CONTENT_DIR = path.join(ROOT, "content");
const CACHE_DIR = path.join(ROOT, ".content-cache");
const WEEKS_DIR = path.join(CONTENT_DIR, "weeks");
const DIAGRAMS_BASE = path.join(ROOT, "public/diagrams");

interface TopicDef {
  id: string;
  week: number;
  slug: string;
  title: string;
}

function log(msg: string) {
  const ts = new Date().toISOString().slice(11, 19);
  console.log(`[${ts}] [Images] ${msg}`);
}

function ensureDir(dir: string) {
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
}

function loadTopicDefs(): TopicDef[] {
  const raw = fs.readFileSync(
    path.join(CONTENT_DIR, "topic-definitions.yaml"),
    "utf-8"
  );
  const parsed = yaml.load(raw) as { topics: TopicDef[] };
  return parsed.topics;
}

function parseArgs(): { mdxPath: string; week: number; slug: string; topicId: string } {
  const args = process.argv.slice(2);
  let topicId = "";
  let filePath = "";
  let week = 0;
  let slug = "";

  for (let i = 0; i < args.length; i++) {
    if (args[i] === "--topic" && args[i + 1]) {
      topicId = args[i + 1];
      i++;
    } else if (args[i] === "--file" && args[i + 1]) {
      filePath = args[i + 1];
      i++;
    } else if (args[i] === "--week" && args[i + 1]) {
      week = parseInt(args[i + 1]);
      i++;
    } else if (args[i] === "--slug" && args[i + 1]) {
      slug = args[i + 1];
      i++;
    }
  }

  if (topicId) {
    const allTopics = loadTopicDefs();
    const topic = allTopics.find((t) => t.id === topicId);
    if (!topic) {
      console.error(`Topic not found: ${topicId}`);
      process.exit(1);
    }
    const cachePath = path.join(CACHE_DIR, topicId, "reviewed.mdx");
    if (!fs.existsSync(cachePath)) {
      const draftPath = path.join(CACHE_DIR, topicId, "draft.mdx");
      if (!fs.existsSync(draftPath)) {
        console.error(`No MDX found in cache for ${topicId}. Run /write-mdx first.`);
        process.exit(1);
      }
      return { mdxPath: draftPath, week: topic.week, slug: topic.slug, topicId };
    }
    return { mdxPath: cachePath, week: topic.week, slug: topic.slug, topicId };
  }

  if (filePath && week && slug) {
    return { mdxPath: filePath, week, slug, topicId: "" };
  }

  console.error("Usage: npx tsx scripts/generate-images.ts --topic <id>");
  console.error("       npx tsx scripts/generate-images.ts --file <path> --week <N> --slug <slug>");
  process.exit(1);
}

async function generateImages() {
  const { mdxPath, week, slug, topicId } = parseArgs();

  const API_KEY = process.env.GOOGLE_API_KEY;
  if (!API_KEY) {
    log("WARNING: GOOGLE_API_KEY not set, skipping image generation");
    return;
  }

  const content = fs.readFileSync(mdxPath, "utf-8");
  const outputDir = path.join(DIAGRAMS_BASE, `week-${week}`);
  ensureDir(outputDir);

  // Extract IMAGE placeholders
  const imageRegex = /\{\/\* IMAGE: (.+?) \*\/\}/g;
  const matches = [...content.matchAll(imageRegex)];

  if (matches.length === 0) {
    log("No image placeholders found");
    return;
  }

  log(`Found ${matches.length} image placeholder(s)`);

  let updatedContent = content;

  for (let i = 0; i < matches.length; i++) {
    const description = matches[i][1];
    const filename = `${slug}-${i + 1}.png`;
    const filepath = path.join(outputDir, filename);
    const mdPath = `/diagrams/week-${week}/${filename}`;

    log(`Generating ${i + 1}/${matches.length}: ${filename}`);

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
        log(`WARNING: Gemini API error (${resp.status}), keeping placeholder`);
        continue;
      }

      const data = await resp.json();
      const imagePart = data.candidates?.[0]?.content?.parts?.find(
        (p: { inlineData?: { data: string } }) => p.inlineData
      );

      if (imagePart?.inlineData?.data) {
        fs.writeFileSync(
          filepath,
          Buffer.from(imagePart.inlineData.data, "base64")
        );
        updatedContent = updatedContent.replace(
          matches[i][0],
          `![${description}](${mdPath})`
        );
        log(`Saved: ${filepath}`);
      } else {
        log(`WARNING: No image data returned for ${filename}`);
      }
    } catch (err) {
      log(`WARNING: Image generation failed for ${filename}: ${err}`);
    }

    // Rate limit: wait 2s between Gemini calls
    if (i < matches.length - 1) {
      await new Promise((r) => setTimeout(r, 2000));
    }
  }

  // Save updated content back to the source file
  fs.writeFileSync(mdxPath, updatedContent);
  log(`Updated MDX with image references: ${mdxPath}`);

  // Also copy to final location
  const weekDir = path.join(WEEKS_DIR, `week-${week}`);
  ensureDir(weekDir);
  const finalPath = path.join(weekDir, `${slug}.mdx`);
  fs.writeFileSync(finalPath, updatedContent);
  log(`Final MDX: ${finalPath}`);

  console.log(`\n✓ Images: ${matches.length} generated for ${slug}`);
}

generateImages().catch((err) => {
  console.error("Fatal error:", err);
  process.exit(1);
});
