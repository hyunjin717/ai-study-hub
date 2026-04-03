/**
 * Gemini Image Generation — comprehensive readability upgrade
 * Generates educational diagrams for all Week 1 MDX files
 */

import fs from "fs";
import path from "path";

const API_KEY = process.env.GOOGLE_API_KEY;
const MODEL = "gemini-3-pro-image-preview";
const OUTPUT_DIR = path.join(process.cwd(), "public/diagrams/week-1");

const DIAGRAMS = [
  {
    filename: "traditional-vs-ml-paradigm.png",
    prompt: `Create a clean educational diagram comparing two programming paradigms side by side.

LEFT SIDE — "전통적 프로그래밍 (Traditional Programming)":
- Show a flow: "Input (입력)" + "Rules (규칙)" → arrow → "Output (출력)"
- Use blue color scheme
- Small icon of a person writing code/rules

RIGHT SIDE — "머신러닝 (Machine Learning)":
- Show a flow: "Input (입력)" + "Output (출력)" → arrow → "Model (모델)"
- Use green color scheme
- Small icon of data/database

Between them, a "VS" divider.
Below each side, a one-line example:
- Left: "if '무료' in email → 스팸"
- Right: "데이터 10만건 → 패턴 학습 → 예측"

Clean white background, modern flat design, Korean and English labels, sans-serif font, landscape orientation. No 3D effects.`,
  },
  {
    filename: "sigmoid-function.png",
    prompt: `Create a clean mathematical graph showing the Sigmoid function.

Requirements:
- X-axis from -6 to 6, labeled "z = wx + b"
- Y-axis from 0 to 1, labeled "σ(z)"
- Draw a smooth S-shaped curve in blue/purple
- Mark the midpoint at (0, 0.5) with a dot
- Show dashed horizontal lines at y=0 and y=1
- Show a dashed vertical line at x=0
- Add annotation: "σ(z) = 1 / (1 + e^(-z))" near the top
- Label regions: left side "음성 (Negative) → 0", right side "양성 (Positive) → 1"
- Mark the decision boundary at 0.5 with a horizontal dashed line labeled "결정 경계 (threshold = 0.5)"
- Clean white background, textbook-quality chart style
- Sans-serif font, landscape orientation`,
  },
  {
    filename: "linear-vs-logistic.png",
    prompt: `Create a side-by-side comparison diagram of Linear Regression vs Logistic Regression.

LEFT GRAPH — "선형 회귀 (Linear Regression)":
- Scatter plot of points trending upward (e.g., house size vs price)
- A straight best-fit line through the points
- X-axis: "면적 (m²)", Y-axis: "가격 (억원)"
- Output range: -∞ to +∞
- Blue color scheme

RIGHT GRAPH — "로지스틱 회귀 (Logistic Regression)":
- Scatter plot of two classes (red dots at 0, blue dots at 1)
- An S-shaped sigmoid curve fitting the data
- X-axis: "종양 크기", Y-axis: "P(악성)"
- Output range: 0 to 1
- Decision boundary at 0.5 shown as dashed line
- Purple/pink color scheme

Between graphs: a connecting arrow or annotation saying "시그모이드 함수 적용"
Clean white background, textbook style, Korean labels, landscape orientation.`,
  },
  {
    filename: "gradient-descent.png",
    prompt: `Create an educational diagram illustrating Gradient Descent optimization.

Show a smooth U-shaped (convex) loss function curve:
- X-axis: "파라미터 w (weight)"
- Y-axis: "손실 L (Loss)"
- A ball or point starting high on the left side of the curve
- Several arrows showing the ball rolling down step by step toward the minimum
- Each step gets smaller as it approaches the minimum (showing convergence)
- Label the minimum point: "최적값 (Optimal)"
- Show the update rule: "w ← w - α · ∂L/∂w"
- Add small annotations: "학습률 α가 크면" with large steps overshooting, "학습률 α가 작으면" with tiny steps (shown as a small inset or side note)
- Colors: orange/red for the curve, blue arrows for steps
- Clean white background, modern flat design, Korean and English labels, landscape`,
  },
  {
    filename: "normalization-comparison.png",
    prompt: `Create an educational diagram comparing Min-Max Normalization vs Z-Score Standardization.

Show THREE distribution plots arranged horizontally:

LEFT — "원본 데이터 (Original)":
- A distribution with values from 0 to 1000 with some outliers
- Label showing "범위: 0 ~ 1000"

CENTER — "Min-Max 정규화":
- Same distribution squeezed into 0 to 1 range
- Formula: "(x - min) / (max - min)"
- Label: "범위: 0 ~ 1"
- Note: "이상치에 민감"
- Green color scheme

RIGHT — "Z-Score 표준화":
- Distribution centered at 0 with standard deviation markers
- Formula: "(x - μ) / σ"
- Label: "평균: 0, 표준편차: 1"
- Note: "이상치에 강건"
- Blue color scheme

Arrows connecting left to center and left to right.
Clean white background, textbook style, Korean labels, landscape orientation.`,
  },
  {
    filename: "one-hot-encoding.png",
    prompt: `Create a clean educational diagram showing One-Hot Encoding transformation.

Show a table transformation:

LEFT TABLE — "범주형 데이터 (Categorical)":
| 색상   |
|--------|
| 빨강   |
| 파랑   |
| 초록   |
| 빨강   |

Arrow labeled "원-핫 인코딩" pointing right to:

RIGHT TABLE — "수치형 데이터 (Numerical)":
| 빨강 | 파랑 | 초록 |
|------|------|------|
|  1   |  0   |  0   |
|  0   |  1   |  0   |
|  0   |  0   |  1   |
|  1   |  0   |  0   |

Use colored cells: red column header, blue column header, green column header matching the category names. 1s highlighted in their respective colors, 0s grayed out.

Below, add a comparison note:
"레이블 인코딩: 빨강=0, 파랑=1, 초록=2 (순서 문제 발생!)"
vs
"원-핫 인코딩: 순서 없는 이진 벡터 (권장)"

Clean white background, modern flat design, Korean labels, landscape orientation.`,
  },
  {
    filename: "train-val-test-split.png",
    prompt: `Create a clean educational diagram showing Train/Validation/Test data split.

Show a long horizontal bar representing the full dataset, divided into 3 colored sections:

- Training Set (학습 셋): 60-80%, blue color, largest section
- Validation Set (검증 셋): 10-20%, orange/amber color, medium section
- Test Set (테스트 셋): 10-20%, red/pink color, smallest section

Below each section, show its role with an icon:
- Training: "모델 학습" with a brain/learning icon
- Validation: "하이퍼파라미터 튜닝" with a tuning/slider icon
- Test: "최종 평가 (1회만!)" with a checkmark/exam icon

Add an analogy at the bottom:
"학습 = 교과서 공부 | 검증 = 모의시험 | 테스트 = 수능 본시험"

Show percentage labels: "60~80%", "10~20%", "10~20%"
Clean white background, modern flat design, Korean labels, landscape orientation.`,
  },
  {
    filename: "k-fold-cross-validation.png",
    prompt: `Create a clean educational diagram showing 5-Fold Cross-Validation.

Show a grid with 5 rows (Fold 1 to Fold 5) and 5 columns (representing data blocks):

Each row represents one fold iteration:
- Fold 1: [Orange/Val][Blue/Train][Blue/Train][Blue/Train][Blue/Train]
- Fold 2: [Blue/Train][Orange/Val][Blue/Train][Blue/Train][Blue/Train]
- Fold 3: [Blue/Train][Blue/Train][Orange/Val][Blue/Train][Blue/Train]
- Fold 4: [Blue/Train][Blue/Train][Blue/Train][Orange/Val][Blue/Train]
- Fold 5: [Blue/Train][Blue/Train][Blue/Train][Blue/Train][Orange/Val]

Orange blocks labeled "검증 (Val)", Blue blocks labeled "학습 (Train)"

Right side of each row: "점수: 0.92", "점수: 0.88", "점수: 0.91", "점수: 0.90", "점수: 0.89"

Bottom: "최종 성능 = 평균 ± 표준편차 = 0.90 ± 0.01"

Arrow showing how the validation block "rotates" through each position.
Clean white background, modern grid design, Korean labels, landscape orientation.`,
  },
  {
    filename: "supervised-learning-flow.png",
    prompt: `Create a clean educational diagram showing two Supervised Learning examples side by side.

LEFT — "분류 (Classification)":
- Show flow: Email icons → "모델 학습" box → "스팸 확률: 92%" → "스팸!" label
- Input: stack of email icons (some red for spam, some green for normal)
- Model box: "Logistic Regression / SVM / Neural Net"
- Output: probability bar showing 92% spam
- Pink/red color scheme

RIGHT — "회귀 (Regression)":
- Show flow: House icons with features → "모델 학습" box → "4.2억원" price tag
- Input: house images with labels (면적, 방수, 위치)
- Model box: "Linear Regression / XGBoost"
- Output: price prediction on a number line
- Blue color scheme

Common element at top: "지도학습 (Supervised Learning): 입력(X) + 정답(Y) → 모델"
Clean white background, modern flat design, icons and illustrations, Korean labels, landscape orientation.`,
  },
];

async function generateImage(diagram) {
  console.log(`Generating: ${diagram.filename}...`);

  const url = `https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent?key=${API_KEY}`;

  const body = {
    contents: [{ parts: [{ text: diagram.prompt }] }],
    generationConfig: { responseModalities: ["TEXT", "IMAGE"] },
  };

  try {
    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });

    if (!res.ok) {
      const errText = await res.text();
      console.error(`  ✗ API error ${res.status}: ${errText.slice(0, 200)}`);
      return false;
    }

    const data = await res.json();
    for (const candidate of data.candidates || []) {
      for (const part of candidate.content?.parts || []) {
        if (part.inlineData) {
          const outputPath = path.join(OUTPUT_DIR, diagram.filename);
          fs.writeFileSync(outputPath, Buffer.from(part.inlineData.data, "base64"));
          console.log(`  ✓ Saved: ${outputPath}`);
          return true;
        }
      }
    }

    console.error(`  ✗ No image in response`);
    return false;
  } catch (err) {
    console.error(`  ✗ Error: ${err.message}`);
    return false;
  }
}

async function main() {
  console.log(`=== Generating ${DIAGRAMS.length} diagrams ===\n`);
  let success = 0, fail = 0;

  for (const diagram of DIAGRAMS) {
    const ok = await generateImage(diagram);
    if (ok) success++; else fail++;
    // Rate limit delay
    await new Promise((r) => setTimeout(r, 3000));
  }

  console.log(`\nDone: ${success} success, ${fail} failed`);
}

main();
