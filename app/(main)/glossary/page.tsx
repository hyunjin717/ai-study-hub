import { loadGlossary } from '@/lib/load-content'

export default function GlossaryPage() {
  const glossary = loadGlossary()

  const byWeek = new Map<number, typeof glossary>()
  glossary.forEach((entry) => {
    entry.weeks.forEach((w) => {
      if (!byWeek.has(w)) byWeek.set(w, [])
      byWeek.get(w)!.push(entry)
    })
  })

  return (
    <div className="max-w-3xl mx-auto">
      <h1 className="text-2xl font-bold text-gray-900 dark:text-white mb-6">용어집</h1>
      <p className="text-gray-500 dark:text-gray-400 mb-8">
        전체 {glossary.length}개 용어. 주차별로 분류되어 있습니다.
      </p>

      {[1, 2, 3, 4, 5, 6].map((week) => {
        const entries = byWeek.get(week) || []
        if (entries.length === 0) return null
        return (
          <section key={week} className="mb-8">
            <h2 className="text-lg font-semibold text-gray-800 dark:text-gray-200 mb-3">
              {week}주차
            </h2>
            <div className="space-y-3">
              {entries.map((entry) => (
                <div
                  key={`${week}-${entry.id}`}
                  id={entry.id}
                  className="p-4 bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700"
                >
                  <div className="font-medium text-gray-900 dark:text-white">{entry.term}</div>
                  <div className="text-sm text-gray-600 dark:text-gray-300 mt-1">{entry.definition}</div>
                  {entry.related && entry.related.length > 0 && (
                    <div className="mt-2 flex gap-1 flex-wrap">
                      {entry.related.map((r) => (
                        <a
                          key={r}
                          href={`#${r}`}
                          className="text-xs bg-gray-100 dark:bg-gray-700 text-gray-500 dark:text-gray-400 px-2 py-0.5 rounded hover:bg-blue-100 dark:hover:bg-blue-900 transition-colors"
                        >
                          {r}
                        </a>
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </section>
        )
      })}
    </div>
  )
}
