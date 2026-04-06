// MDX 콘텐츠 이미지 생성 스크립트
// IMAGE 플레이스홀더를 찾아 Gemini로 이미지 생성 후 img 태그로 교체
// Usage: npx tsx scripts/gen-content-images.ts [weekNum]

import fs from 'fs'
import path from 'path'

// Load .env
const envPath = path.join(process.cwd(), '.env')
if (fs.existsSync(envPath)) {
  for (const line of fs.readFileSync(envPath, 'utf-8').split('\n')) {
    const match = line.match(/^([^#=]+)=(.*)$/)
    if (match && !process.env[match[1].trim()]) {
      process.env[match[1].trim()] = match[2].trim()
    }
  }
}

const API_KEY = process.env.GOOGLE_API_KEY
const MODEL = 'gemini-3-pro-image-preview'
const CONTENT_DIR = path.join(process.cwd(), 'content', 'weeks')
const DIAGRAMS_DIR = path.join(process.cwd(), 'public', 'diagrams')

const IMAGE_PATTERN = /\{\/\* IMAGE: ([\s\S]*?) \*\/\}/g

interface ImagePlaceholder {
  file: string
  week: string
  slug: string
  lineNum: number
  description: string
  fullMatch: string
}

function findPlaceholders(weekNum?: number): ImagePlaceholder[] {
  const results: ImagePlaceholder[] = []
  const weeks = weekNum ? [`week-${weekNum}`] : fs.readdirSync(CONTENT_DIR).filter(d => d.startsWith('week-'))

  for (const week of weeks) {
    const weekDir = path.join(CONTENT_DIR, week)
    if (!fs.statSync(weekDir).isDirectory()) continue

    for (const file of fs.readdirSync(weekDir).filter(f => f.endsWith('.mdx'))) {
      const filePath = path.join(weekDir, file)
      const content = fs.readFileSync(filePath, 'utf-8')
      const lines = content.split('\n')
      const slug = file.replace('.mdx', '')

      let match: RegExpExecArray | null
      const regex = new RegExp(IMAGE_PATTERN.source, 'g')
      while ((match = regex.exec(content)) !== null) {
        const beforeMatch = content.substring(0, match.index)
        const lineNum = beforeMatch.split('\n').length
        results.push({
          file: filePath,
          week,
          slug,
          lineNum,
          description: match[1].trim(),
          fullMatch: match[0],
        })
      }
    }
  }

  return results
}

async function generateImage(prompt: string, outputPath: string): Promise<boolean> {
  if (!API_KEY) {
    console.error('  ✗ GOOGLE_API_KEY not set')
    return false
  }

  const styledPrompt = `다음 교육용 다이어그램을 생성해주세요: ${prompt}. 스타일: 깔끔한 벡터 그래픽, 전문적인 교육용 일러스트, 밝은 배경, 명확한 한국어 레이블, 높은 대비. 모든 텍스트와 레이블은 한국어로 작성. 사진이 아닌 다이어그램/도식으로 생성.`

  const url = `https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent?key=${API_KEY}`
  const body = {
    contents: [{ parts: [{ text: styledPrompt }] }],
    generationConfig: { responseModalities: ['TEXT', 'IMAGE'] },
  }

  try {
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    })

    if (!res.ok) {
      const errText = await res.text()
      console.error(`  ✗ API error ${res.status}: ${errText.slice(0, 150)}`)
      return false
    }

    const data = await res.json()
    for (const candidate of data.candidates || []) {
      for (const part of candidate.content?.parts || []) {
        if (part.inlineData) {
          fs.mkdirSync(path.dirname(outputPath), { recursive: true })
          fs.writeFileSync(outputPath, Buffer.from(part.inlineData.data, 'base64'))
          return true
        }
      }
    }

    console.error(`  ✗ No image in response`)
    return false
  } catch (err) {
    console.error(`  ✗ Error: ${(err as Error).message}`)
    return false
  }
}

async function main() {
  const weekArg = process.argv[2]
  const weekNum = weekArg ? parseInt(weekArg, 10) : undefined

  const placeholders = findPlaceholders(weekNum)
  console.log(`Found ${placeholders.length} IMAGE placeholders\n`)

  let generated = 0
  let skipped = 0
  let failed = 0

  for (let i = 0; i < placeholders.length; i++) {
    const ph = placeholders[i]
    const imgFilename = `${ph.slug}-${i + 1}.png`
    const outputPath = path.join(DIAGRAMS_DIR, ph.week, imgFilename)
    const imgSrc = `/diagrams/${ph.week}/${imgFilename}`

    // Skip if image already exists
    if (fs.existsSync(outputPath)) {
      console.log(`  ⊘ [${i + 1}/${placeholders.length}] Already exists: ${imgFilename}`)
      // Still replace the placeholder in MDX
      replacePlaceholder(ph, imgSrc)
      skipped++
      continue
    }

    console.log(`  [${i + 1}/${placeholders.length}] Generating: ${ph.slug} — ${ph.description.substring(0, 60)}...`)
    const ok = await generateImage(ph.description, outputPath)

    if (ok) {
      console.log(`  ✓ Saved: ${imgFilename}`)
      replacePlaceholder(ph, imgSrc)
      generated++
    } else {
      // Replace with alt text fallback
      replacePlaceholder(ph, null, ph.description)
      failed++
    }

    // Rate limit
    await new Promise(r => setTimeout(r, 3000))
  }

  console.log(`\nDone: ${generated} generated, ${skipped} already existed, ${failed} failed`)
}

function replacePlaceholder(ph: ImagePlaceholder, imgSrc: string | null, altText?: string) {
  let content = fs.readFileSync(ph.file, 'utf-8')

  let replacement: string
  if (imgSrc) {
    replacement = `![${ph.description.substring(0, 80)}](${imgSrc})`
  } else {
    replacement = `{/* ${altText || ph.description} — 이미지 생성 실패 */}`
  }

  content = content.replace(ph.fullMatch, replacement)
  fs.writeFileSync(ph.file, content)
}

main()
