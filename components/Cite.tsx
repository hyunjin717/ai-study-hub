interface CiteProps {
  id: string
  bibliography?: Array<{
    id: string
    type: string
    title: string
    authors: string[]
    year: number
    url: string
  }>
}

export function Cite({ id, bibliography = [] }: CiteProps) {
  const entry = bibliography.find((b) => b.id === id)

  if (!entry) {
    return (
      <sup className="text-red-500 text-xs" title={`출처 "${id}" 를 찾을 수 없습니다`}>
        [?]
      </sup>
    )
  }

  return (
    <sup className="text-xs">
      <a
        href={entry.url}
        target="_blank"
        rel="noopener noreferrer"
        className="text-blue-500 hover:text-blue-700 hover:underline"
        title={`${entry.title} (${entry.authors.join(', ')}, ${entry.year})`}
      >
        [{entry.year}]
      </a>
    </sup>
  )
}
