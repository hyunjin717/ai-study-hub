import Link from 'next/link'
import fs from 'fs'
import path from 'path'

interface Props {
  params: Promise<{ weekNum: string }>
}

export default async function SlidesPage({ params }: Props) {
  const { weekNum } = await params
  const week = parseInt(weekNum, 10)

  const slidesDir = path.join(process.cwd(), 'public', 'slides', `week-${week}`)
  const slidesExist = fs.existsSync(slidesDir)

  if (!slidesExist) {
    return (
      <div className="max-w-3xl mx-auto">
        <div className="mb-4">
          <Link href={`/week/${week}`} className="text-sm text-blue-500 hover:underline">
            ← {week}주차로 돌아가기
          </Link>
        </div>
        <div className="flex flex-col items-center justify-center min-h-[400px] bg-gray-50 dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700">
          <p className="text-gray-500 dark:text-gray-400 mb-3">
            {week}주차 발표자료가 아직 생성되지 않았습니다.
          </p>
          <p className="text-sm text-gray-400">
            <code>npm run gen:slides {week}</code> 으로 생성할 수 있습니다.
          </p>
        </div>
      </div>
    )
  }

  return (
    <div className="max-w-6xl mx-auto">
      <div className="flex items-center justify-between mb-4">
        <Link href={`/week/${week}`} className="text-sm text-blue-500 hover:underline">
          ← {week}주차로 돌아가기
        </Link>
        <a
          href={`/slides/week-${week}/index.html`}
          target="_blank"
          rel="noopener noreferrer"
          className="text-sm px-3 py-1 bg-gray-200 dark:bg-gray-700 rounded hover:bg-gray-300 dark:hover:bg-gray-600 transition-colors"
        >
          전체화면으로 보기 ↗
        </a>
      </div>
      <iframe
        src={`/slides/week-${week}/index.html`}
        className="w-full h-[70vh] rounded-xl border border-gray-200 dark:border-gray-700"
        title={`${week}주차 발표자료`}
      />
    </div>
  )
}

export function generateStaticParams() {
  return [1, 2, 3, 4, 5, 6].map((weekNum) => ({ weekNum: String(weekNum) }))
}
