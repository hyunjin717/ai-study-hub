'use client'

import { createContext, useContext } from 'react'
import type { ContextAnchor, CurriculumNode } from '@/lib/load-content'

interface AnchorContextType {
  topicId: string
  anchors: ContextAnchor[]
  nodes: CurriculumNode[]
}

const AnchorCtx = createContext<AnchorContextType>({ topicId: '', anchors: [], nodes: [] })

export function AnchorProvider({
  topicId,
  anchors,
  nodes,
  children,
}: {
  topicId: string
  anchors: ContextAnchor[]
  nodes: CurriculumNode[]
  children: React.ReactNode
}) {
  return (
    <AnchorCtx.Provider value={{ topicId, anchors, nodes }}>
      {children}
    </AnchorCtx.Provider>
  )
}

export function useAnchors() {
  return useContext(AnchorCtx)
}
