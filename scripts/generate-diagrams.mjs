/**
 * Gemini Image Generation for ai-ml-dl-basics.mdx diagrams
 * Uses Gemini 2.0 Flash with image generation capability
 */

import fs from "fs";
import path from "path";

const API_KEY = process.env.GOOGLE_API_KEY;
const OUTPUT_DIR = path.join(process.cwd(), "public/diagrams/week-1");

const DIAGRAMS = [
  {
    filename: "ai-ml-dl-concentric.png",
    prompt: `Create a clean, modern educational diagram showing the concentric circle (nested set) relationship between AI, ML, DL, and GenAI concepts.

Requirements:
- Use concentric circles (largest to smallest): AI (Artificial Intelligence) → ML (Machine Learning) → DL (Deep Learning) → Foundation Models / GenAI
- Each circle should have a distinct soft color: AI=light blue, ML=light green, DL=light orange, GenAI=light purple
- Label each circle clearly in both English and Korean:
  - Outermost: "AI (인공지능)" with subtitle "규칙 기반, 탐색, 최적화"
  - Second: "ML (머신러닝)" with subtitle "데이터에서 패턴 학습"
  - Third: "DL (딥러닝)" with subtitle "다층 신경망 학습"
  - Innermost: "GenAI" with subtitle "GPT, BERT, Diffusion"
- Clean white background, professional flat design style
- No 3D effects, keep it minimal and clean
- Size: landscape orientation suitable for a textbook diagram
- Use sans-serif font`,
  },
  {
    filename: "ml-vs-dl-performance.png",
    prompt: `Create a clean educational chart comparing ML vs DL performance as data increases.

Requirements:
- X-axis: "데이터 양 (Amount of Data)" from small to large
- Y-axis: "성능 (Performance)" from low to high
- Two curves:
  1. "고전 ML (Traditional ML)" - blue line that rises quickly then plateaus/saturates early
  2. "딥러닝 (Deep Learning)" - red/orange line that starts slower but keeps rising with more data, eventually surpassing ML
- Mark the crossover point where DL surpasses ML with a subtle dotted vertical line
- Add annotation: "데이터 적음: ML 유리" on the left side, "데이터 많음: DL 유리" on the right side
- Clean white background, minimal flat design
- Professional textbook-quality chart style
- Use sans-serif font, landscape orientation`,
  },
  {
    filename: "reinforcement-learning-loop.png",
    prompt: `Create a clean educational diagram showing the Reinforcement Learning agent-environment interaction loop.

Requirements:
- Two main boxes: "Agent (에이전트)" on the left, "Environment (환경)" on the right
- Arrows forming a cycle:
  - Top arrow (left to right): labeled "Action (행동) a_t"
  - Bottom arrows (right to left): labeled "State (상태) s_{t+1}" and "Reward (보상) r_{t+1}"
- Inside Agent box: "Policy π(a|s)"
- Inside Environment box: "P(s'|s, a)"
- Below the diagram, show the MDP tuple: "MDP = (S, A, P, R, γ)"
- Color scheme: Agent in blue tones, Environment in green tones
- Clean white background, professional flat design
- Arrows should be thick and clearly visible
- Use sans-serif font, landscape orientation`,
  },
  {
    filename: "chatgpt-training-pipeline.png",
    prompt: `Create a clean educational diagram showing ChatGPT's 3-step training pipeline as a horizontal flow.

Requirements:
- Three stages connected by arrows (left to right):
  1. "Step 1: 자기지도학습 (Self-Supervised)" - Purple box
     Subtitle: "대규모 텍스트 → 다음 토큰 예측"
  2. "Step 2: 지도학습 (SFT)" - Blue box
     Subtitle: "(질문, 답변) 쌍으로 미세조정"
  3. "Step 3: 강화학습 (RLHF)" - Green box
     Subtitle: "인간 피드백 → PPO 최적화"
- Large arrows between each step
- Below each step, show a small icon or visual:
  Step 1: document/text icon
  Step 2: Q&A chat bubble icon
  Step 3: thumbs up/down icon
- Clean white background, professional modern design
- Use sans-serif font, landscape orientation
- Add a title at top: "ChatGPT 학습 파이프라인"`,
  },
];

async function generateImage(diagram) {
  console.log(`Generating: ${diagram.filename}...`);

  const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-3-pro-image-preview:generateContent?key=${API_KEY}`;

  const body = {
    contents: [
      {
        parts: [
          {
            text: diagram.prompt,
          },
        ],
      },
    ],
    generationConfig: {
      responseModalities: ["TEXT", "IMAGE"],
    },
  };

  try {
    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });

    if (!res.ok) {
      const errText = await res.text();
      console.error(`API error for ${diagram.filename}: ${res.status} ${errText}`);
      return false;
    }

    const data = await res.json();

    // Find image part in response
    const candidates = data.candidates || [];
    for (const candidate of candidates) {
      const parts = candidate.content?.parts || [];
      for (const part of parts) {
        if (part.inlineData) {
          const imageData = part.inlineData.data;
          const outputPath = path.join(OUTPUT_DIR, diagram.filename);
          fs.writeFileSync(outputPath, Buffer.from(imageData, "base64"));
          console.log(`  ✓ Saved: ${outputPath}`);
          return true;
        }
      }
    }

    console.error(`  ✗ No image in response for ${diagram.filename}`);
    console.error(`  Response structure:`, JSON.stringify(data, null, 2).slice(0, 500));
    return false;
  } catch (err) {
    console.error(`  ✗ Error for ${diagram.filename}:`, err.message);
    return false;
  }
}

async function main() {
  console.log("=== Gemini Diagram Generation ===\n");

  let success = 0;
  let fail = 0;

  for (const diagram of DIAGRAMS) {
    const ok = await generateImage(diagram);
    if (ok) success++;
    else fail++;
    // Small delay between requests
    await new Promise((r) => setTimeout(r, 2000));
  }

  console.log(`\nDone: ${success} success, ${fail} failed`);
}

main();
