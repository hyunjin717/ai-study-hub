import { z } from 'zod'

export const SlideSectionSchema = z.object({
  id: z.string(),
  heading: z.string(),
  type: z.enum(['narrative', 'concept', 'diagram', 'summary', 'qa']),
  mdxHeading: z.string(),
  speakerNote: z.string(),
  image: z.object({
    source: z.enum(['existing', 'generate']),
    path: z.string().optional(),
    prompt: z.string().optional(),
  }).optional(),
})

export const SlideConnectionsSchema = z.object({
  keywords: z.array(z.string()),
  nextWeek: z.object({
    week: z.number(),
    topics: z.array(z.string()),
    bridge: z.string(),
  }).optional(),
})

export const SlideQASchema = z.object({
  question: z.string(),
  answer: z.string(),
  difficulty: z.enum(['basic', 'intermediate', 'advanced']),
})

export const SlideMetadataSchema = z.object({
  topic: z.string(),
  title: z.string(),
  week: z.number().optional(),
  generatedAt: z.string().optional(),
  sections: z.array(SlideSectionSchema),
  connections: SlideConnectionsSchema.optional(),
  qa: z.array(SlideQASchema).optional(),
})

export type SlideSection = z.infer<typeof SlideSectionSchema>
export type SlideConnections = z.infer<typeof SlideConnectionsSchema>
export type SlideQA = z.infer<typeof SlideQASchema>
export type SlideMetadata = z.infer<typeof SlideMetadataSchema>
