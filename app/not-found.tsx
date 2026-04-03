import Link from 'next/link'

export default function NotFound() {
  return (
    <div className="flex flex-col items-center justify-center min-h-[400px] gap-4">
      <h2 className="text-2xl font-bold text-gray-900 dark:text-white">
        404
      </h2>
      <p className="text-gray-500 dark:text-gray-400">
        페이지를 찾을 수 없습니다.
      </p>
      <div className="flex gap-3">
        <Link
          href="/"
          className="px-4 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition-colors"
        >
          커리큘럼 지도
        </Link>
        <Link
          href="/glossary"
          className="px-4 py-2 bg-gray-200 dark:bg-gray-700 text-gray-700 dark:text-gray-300 rounded-lg hover:bg-gray-300 dark:hover:bg-gray-600 transition-colors"
        >
          용어집
        </Link>
      </div>
    </div>
  )
}
