import { z } from 'zod'

// --- Base schemas ---

const ScriptSegmentSchema = z.object({
  type: z.enum(['narration', 'transition', 'recap']),
  text: z.string(),
  targetSeconds: z.number(),
})

const ScriptSegmentWithSlideSchema = ScriptSegmentSchema.extend({
  slideId: z.string().optional(),
})

const DeepDiveNoteSchema = z.object({
  question: z.string(),
  answer: z.string(),
  relatedConcept: z.string().optional(),
})

const SlideImageSchema = z.object({
  source: z.enum(['existing', 'generate']),
  path: z.string().optional(),
  prompt: z.string().optional(),
})

const ComparisonColumnSchema = z.object({
  title: z.string(),
  points: z.array(z.string()),
})

const SlideContentSchema = z.object({
  bullets: z.array(z.string()).optional(),
  image: SlideImageSchema.optional(),
  equation: z.string().optional(),
  comparison: z.object({
    left: ComparisonColumnSchema,
    right: ComparisonColumnSchema,
  }).optional(),
})

const LAYOUT_TYPES = ['title', 'concept', 'diagram', 'comparison', 'summary'] as const

const SlidePlanSchema = z.object({
  id: z.string(),
  layout: z.enum(LAYOUT_TYPES),
  heading: z.string(),
  subtitle: z.string().optional(),
  content: SlideContentSchema,
  targetSeconds: z.number(),
}).refine((slide) => {
  switch (slide.layout) {
    case 'concept':
      return slide.content.bullets && slide.content.bullets.length > 0
    case 'diagram':
      return !!slide.content.image
    case 'comparison':
      return !!slide.content.comparison
    case 'summary':
      return slide.content.bullets && slide.content.bullets.length > 0
    case 'title':
      return true
  }
}, {
  message: 'SlideContent fields do not match layout type constraints',
})

const TopicPlanSchema = z.object({
  topicId: z.string(),
  topicTitle: z.string(),
  slides: z.array(SlidePlanSchema).min(1).max(3),
  script: z.array(ScriptSegmentWithSlideSchema),
  deepDive: z.array(DeepDiveNoteSchema),
  transition: z.string(),
})

const ClosingSchema = z.object({
  script: ScriptSegmentSchema,
  nextWeek: z.object({
    week: z.number(),
    topics: z.array(z.string()),
    bridge: z.string(),
  }).optional(),
  keywords: z.array(z.string()),
})

export const LecturePlanSchema = z.object({
  week: z.number(),
  weekTheme: z.string(),
  totalTargetMinutes: z.number(),
  generatedAt: z.string(),
  opening: ScriptSegmentSchema,
  topics: z.array(TopicPlanSchema).min(1),
  closing: ClosingSchema,
})

// --- Exported types ---

export type ScriptSegment = z.infer<typeof ScriptSegmentSchema>
export type ScriptSegmentWithSlide = z.infer<typeof ScriptSegmentWithSlideSchema>
export type DeepDiveNote = z.infer<typeof DeepDiveNoteSchema>
export type SlideImage = z.infer<typeof SlideImageSchema>
export type SlideContent = z.infer<typeof SlideContentSchema>
export type SlidePlan = z.infer<typeof SlidePlanSchema>
export type TopicPlan = z.infer<typeof TopicPlanSchema>
export type Closing = z.infer<typeof ClosingSchema>
export type LecturePlan = z.infer<typeof LecturePlanSchema>
