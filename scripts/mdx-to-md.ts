/**
 * MDX → Markdown 전처리 스크립트
 * <Term id="x">텍스트</Term> → **텍스트**
 * <Cite id="x" /> → [x]
 * 기타 JSX 태그 → 제거
 */

import fs from 'fs'
import path from 'path'

const INPUT_DIR = path.join(process.cwd(), 'app', 'week')
const OUTPUT_DIR = path.join(process.cwd(), '.tmp-slides')

function mdxToMd(content: string): string {
  let md = content

  // Remove import statements
  md = md.replace(/^import\s+.*$/gm, '')

  // Remove export statements (export default, export const, etc.)
  md = md.replace(/^export\s+(?:default\s+)?(?:const|let|var|function)\s+.*$/gm, '')

  // <Term id="x">텍스트</Term> → **텍스트**
  md = md.replace(/<Term\s+id="[^"]*">(.*?)<\/Term>/g, '**$1**')

  // <Cite id="x" /> → [x]
  md = md.replace(/<Cite\s+id="([^"]*?)"\s*\/>/g, '[$1]')

  // Remove remaining self-closing JSX tags
  md = md.replace(/<[A-Z][a-zA-Z]*\s[^>]*\/>/g, '')

  // Remove remaining JSX opening+closing tags, keep inner content
  md = md.replace(/<[A-Z][a-zA-Z]*[^>]*>([\s\S]*?)<\/[A-Z][a-zA-Z]*>/g, '$1')

  // Clean up multiple blank lines
  md = md.replace(/\n{3,}/g, '\n\n')

  return md.trim() + '\n'
}

function processWeek(weekNum: number): string | null {
  // Look for MDX files in app/week/[weekNum]/ and its subdirectories
  const weekDir = path.join(INPUT_DIR, String(weekNum))
  if (!fs.existsSync(weekDir)) return null

  const slugDirs = fs.readdirSync(weekDir).filter((f) => {
    const fullPath = path.join(weekDir, f)
    return fs.statSync(fullPath).isDirectory()
  })

  if (slugDirs.length === 0) return null

  let combined = `---\ntitle: ${weekNum}주차 발표자료\n---\n\n`

  for (const slug of slugDirs) {
    const mdxPath = path.join(weekDir, slug, 'page.mdx')
    if (!fs.existsSync(mdxPath)) continue
    const raw = fs.readFileSync(mdxPath, 'utf-8')
    combined += mdxToMd(raw) + '\n\n---\n\n'
  }

  return combined
}

// Main
const weekArg = process.argv[2]
const weeks = weekArg ? [parseInt(weekArg, 10)] : [1, 2, 3, 4, 5, 6]

fs.mkdirSync(OUTPUT_DIR, { recursive: true })

for (const week of weeks) {
  const md = processWeek(week)
  if (md) {
    const outPath = path.join(OUTPUT_DIR, `week-${week}.md`)
    fs.writeFileSync(outPath, md)
    console.log(`Generated: ${outPath}`)
  } else {
    console.log(`Skipped week ${week}: no MDX content found`)
  }
}
