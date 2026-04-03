/**
 * MDX 내 <Term id="..."> 사용과 glossary.yaml의 id 일관성 검증
 * Usage: npx tsx scripts/validate-terms.ts
 */

import fs from 'fs'
import path from 'path'
import yaml from 'js-yaml'

interface GlossaryEntry {
  id: string
  term: string
}

const CONTENT_DIR = path.join(process.cwd(), 'content')
const WEEKS_DIR = path.join(CONTENT_DIR, 'weeks')
const APP_DIR = path.join(process.cwd(), 'app')

function loadGlossaryIds(): Set<string> {
  const raw = fs.readFileSync(path.join(CONTENT_DIR, 'glossary.yaml'), 'utf-8')
  const entries = yaml.load(raw) as GlossaryEntry[]
  return new Set(entries.map((e) => e.id))
}

function findMdxFiles(dir: string): string[] {
  const files: string[] = []
  if (!fs.existsSync(dir)) return files

  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const fullPath = path.join(dir, entry.name)
    if (entry.isDirectory()) {
      files.push(...findMdxFiles(fullPath))
    } else if (entry.name.endsWith('.mdx')) {
      files.push(fullPath)
    }
  }
  return files
}

function extractTermIds(content: string): string[] {
  const regex = /<Term\s+id="([^"]+)"/g
  const ids: string[] = []
  let match
  while ((match = regex.exec(content)) !== null) {
    ids.push(match[1])
  }
  return ids
}

function extractCiteIds(content: string): string[] {
  const regex = /<Cite\s+id="([^"]+)"/g
  const ids: string[] = []
  let match
  while ((match = regex.exec(content)) !== null) {
    ids.push(match[1])
  }
  return ids
}

function loadBibliographyIds(): Set<string> {
  const raw = fs.readFileSync(path.join(CONTENT_DIR, 'bibliography.yaml'), 'utf-8')
  const entries = yaml.load(raw) as Array<{ id: string }>
  return new Set(entries.map((e) => e.id))
}

// Main
const glossaryIds = loadGlossaryIds()
const bibIds = loadBibliographyIds()
const mdxFiles = [...findMdxFiles(WEEKS_DIR), ...findMdxFiles(APP_DIR)]

let hasErrors = false

for (const file of mdxFiles) {
  const content = fs.readFileSync(file, 'utf-8')
  const relPath = path.relative(process.cwd(), file)

  // Check Term ids
  const termIds = extractTermIds(content)
  for (const id of termIds) {
    if (!glossaryIds.has(id)) {
      console.error(`ERROR: ${relPath} — <Term id="${id}"> not found in glossary.yaml`)
      hasErrors = true
    }
  }

  // Check Cite ids
  const citeIds = extractCiteIds(content)
  for (const id of citeIds) {
    if (!bibIds.has(id)) {
      console.error(`ERROR: ${relPath} — <Cite id="${id}" /> not found in bibliography.yaml`)
      hasErrors = true
    }
  }
}

if (mdxFiles.length === 0) {
  console.log('No MDX files found to validate.')
} else if (!hasErrors) {
  console.log(`OK: ${mdxFiles.length} MDX files validated, all Term/Cite IDs match.`)
} else {
  process.exit(1)
}
