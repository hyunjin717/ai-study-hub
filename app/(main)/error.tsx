'use client'

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string }
  reset: () => void
}) {
  return (
    <div className="flex flex-col items-center justify-center min-h-[400px] gap-4">
      <h2 className="text-xl font-bold text-gray-900 dark:text-white">
        문제가 발생했습니다
      </h2>
      <p className="text-gray-500 dark:text-gray-400 text-sm max-w-md text-center">
        {error.message || '페이지를 불러오는 중 오류가 발생했습니다.'}
      </p>
      <button
        onClick={reset}
        className="px-4 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition-colors"
      >
        다시 시도
      </button>
      <a href="/" className="text-sm text-gray-400 hover:text-gray-600">
        홈으로 돌아가기
      </a>
    </div>
  )
}
