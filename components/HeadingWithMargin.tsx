'use client'

import { useAnchors } from './AnchorContext'
import { MarginNote } from './MarginNote'

interface Props extends React.ComponentPropsWithoutRef<'h2'> {
  level: 2 | 3
}

export function HeadingWithMargin({ level, id, children, ...rest }: Props) {
  const { topicId, anchors, nodes } = useAnchors()
  const Tag = level === 2 ? 'h2' : 'h3'

  // If no context (outside AnchorProvider), render plain heading
  if (!topicId) {
    return <Tag id={id} {...rest}>{children}</Tag>
  }

  // Find anchors matching this section slug
  const matchingAnchors = id
    ? anchors.filter(a =>
        (a.source.topic === topicId && a.source.section === id) ||
        (a.target.topic === topicId && a.target.section === id)
      )
    : []

  if (matchingAnchors.length === 0) {
    return <Tag id={id} {...rest}>{children}</Tag>
  }

  return (
    <div className="heading-with-margin">
      <Tag id={id} {...rest}>{children}</Tag>
      <div className="margin-note-container">
        {matchingAnchors.slice(0, 2).map(anchor => (
          <MarginNote
            key={anchor.id}
            anchor={anchor}
            currentTopicId={topicId}
            nodes={nodes}
          />
        ))}
      </div>
    </div>
  )
}
