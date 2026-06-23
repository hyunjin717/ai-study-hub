/**
 * 슬라이드 이미지 생성 스크립트
 * Gemini API를 사용해 슬라이드 메타데이터에서 이미지를 생성
 *
 * Usage: npx tsx scripts/gen-slide-images.ts [weekNum]
 * Example: npx tsx scripts/gen-slide-images.ts 1
 */

import fs from 'fs'
import path from 'path'

// Load .env file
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

const CONTENT_DIR = path.join(process.cwd(), 'content')
const SLIDES_DIR = path.join(CONTENT_DIR, 'slides')
const PUBLIC_BASE = path.join(process.cwd(), 'public')

interface SlideSection {
  id: string
  heading: string
  image?: {
    source: 'existing' | 'generate'
    path?: string
    prompt?: string
  }
}

interface SlideMetadata {
  topic: string
  week?: number
  sections: SlideSection[]
}

async function generateImage(prompt: string, outputPath: string): Promise<boolean> {
  if (!API_KEY) {
    console.error('  ✗ GOOGLE_API_KEY not set in environment')
    return false
  }

  const url = `https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent?key=${API_KEY}`

  const body = {
    contents: [{ parts: [{ text: prompt }] }],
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
      console.error(`  ✗ API error ${res.status}: ${errText.slice(0, 200)}`)
      return false
    }

    const data = await res.json()
    for (const candidate of data.candidates || []) {
      for (const part of candidate.content?.parts || []) {
        if (part.inlineData) {
          fs.mkdirSync(path.dirname(outputPath), { recursive: true })
          fs.writeFileSync(outputPath, Buffer.from(part.inlineData.data, 'base64'))
          console.log(`  ✓ Saved: ${outputPath}`)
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

async function processMetadataFile(filePath: string): Promise<{ success: number; fail: number }> {
  const metadata: SlideMetadata = JSON.parse(fs.readFileSync(filePath, 'utf-8'))
  const weekNum =
    metadata.week ||
    (path.basename(filePath).match(/^week-(\d+)\.json$/)?.[1]
      ? parseInt(path.basename(filePath).match(/^week-(\d+)\.json$/)![1], 10)
      : parseInt(path.basename(path.dirname(filePath)).replace('week-', ''), 10))

  let success = 0
  let fail = 0
  let metaDirty = false

  for (const section of metadata.sections) {
    if (!section.image || section.image.source !== 'generate' || !section.image.prompt) {
      continue
    }

    // Honor pre-set path if provided; otherwise fall back to convention.
    const relPath =
      section.image.path ||
      `/diagrams/week-${weekNum}/${metadata.topic}-${section.id}.png`
    const outputPath = path.join(PUBLIC_BASE, relPath.replace(/^\//, ''))

    if (fs.existsSync(outputPath)) {
      console.log(`  ⊘ Already exists: ${outputPath}`)
      if (section.image.path !== relPath) {
        section.image.path = relPath
        metaDirty = true
      }
      continue
    }

    console.log(`  Generating image for: ${section.heading}`)
    const styledPrompt = `${section.image.prompt}. 교육용 다이어그램 스타일, 깔끔한 벡터 그래픽, 다크 배경(#09090b), 밝은 텍스트, 파란색(#3b82f6) 액센트 컬러.`

    const ok = await generateImage(styledPrompt, outputPath)
    if (ok) {
      section.image.path = relPath
      metaDirty = true
      success++
    } else {
      fail++
    }

    await new Promise(r => setTimeout(r, 3000))
  }

  if (metaDirty) {
    fs.writeFileSync(filePath, JSON.stringify(metadata, null, 2) + '\n')
    console.log(`  Updated metadata with ${success} image paths`)
  }

  return { success, fail }
}

async function main() {
  const weekArg = process.argv[2]

  let metaFiles: string[] = []

  if (weekArg) {
    // Prefer single-file layout: content/slides/week-{N}.json
    const singleFile = path.join(SLIDES_DIR, `week-${weekArg}.json`)
    if (fs.existsSync(singleFile)) {
      metaFiles = [singleFile]
    } else {
      // Legacy per-topic layout: content/slides/week-{N}/{slug}.json
      const weekDir = path.join(SLIDES_DIR, `week-${weekArg}`)
      if (!fs.existsSync(weekDir)) {
        console.error(`No slide metadata found for week ${weekArg}. Run /gen-slide-meta ${weekArg} first.`)
        process.exit(1)
      }
      metaFiles = fs.readdirSync(weekDir)
        .filter(f => f.endsWith('.json'))
        .map(f => path.join(weekDir, f))
    }
  } else {
    if (!fs.existsSync(SLIDES_DIR)) {
      console.error('No slide metadata found. Run gen-slide-meta first.')
      process.exit(1)
    }
    for (const entry of fs.readdirSync(SLIDES_DIR)) {
      const entryPath = path.join(SLIDES_DIR, entry)
      const stat = fs.statSync(entryPath)
      if (stat.isFile() && entry.endsWith('.json')) {
        metaFiles.push(entryPath)
      } else if (stat.isDirectory()) {
        metaFiles.push(
          ...fs.readdirSync(entryPath)
            .filter(f => f.endsWith('.json'))
            .map(f => path.join(entryPath, f))
        )
      }
    }
  }

  if (metaFiles.length === 0) {
    console.error('No metadata files found.')
    process.exit(1)
  }

  console.log(`=== Generating slide images for ${metaFiles.length} topics ===\n`)

  let totalSuccess = 0
  let totalFail = 0

  for (const file of metaFiles) {
    console.log(`Processing: ${path.basename(file)}`)
    const { success, fail } = await processMetadataFile(file)
    totalSuccess += success
    totalFail += fail
  }

  console.log(`\nDone: ${totalSuccess} images generated, ${totalFail} failed`)
}

main()
