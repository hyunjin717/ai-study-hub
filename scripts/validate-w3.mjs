import { LecturePlanSchema } from '../lib/lecture-types.ts'
import fs from 'fs'
const data = JSON.parse(fs.readFileSync('content/lectures/week-3.json', 'utf-8'))
const result = LecturePlanSchema.safeParse(data)
if (!result.success) {
  console.error('VALIDATION FAILED:')
  console.error(JSON.stringify(result.error.format(), null, 2))
  process.exit(1)
}
console.log('✓ LecturePlan schema valid')
console.log('  topics:', data.topics.length)
console.log('  slides:', data.topics.reduce((s,t)=>s+t.slides.length, 0))
console.log('  script segments:', data.topics.reduce((s,t)=>s+t.script.length, 0))
console.log('  deepDive:', data.topics.reduce((s,t)=>s+t.deepDive.length, 0))
const totalSec = data.opening.targetSeconds + data.closing.script.targetSeconds +
  data.topics.reduce((s,t)=>s + t.script.reduce((a,x)=>a+x.targetSeconds, 0), 0)
console.log('  total script seconds:', totalSec, '(~'+Math.round(totalSec/60)+'min)')
