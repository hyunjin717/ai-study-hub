import { SvgMiniMap } from "@/components/SvgMiniMap";
import { loadCurriculumGraph } from "@/lib/load-content";

export default function MainLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const graph = loadCurriculumGraph();

  return (
    <>
      {/* Header */}
      <header className="sticky top-0 z-40 backdrop-blur-md border-b" style={{ background: 'color-mix(in srgb, var(--surface) 85%, transparent)', borderColor: 'var(--border)' }}>
        <div className="flex items-center h-14 px-5 max-w-screen-2xl mx-auto">
          <a href="/" className="font-bold text-lg tracking-tight" style={{ color: 'var(--foreground)' }}>
            AI Study Hub
          </a>
          <span className="ml-3 text-xs hidden sm:inline" style={{ color: 'var(--muted)' }}>
            시즌 1 · 6주 커리큘럼
          </span>
          <nav className="ml-auto flex gap-1 text-sm">
            <a
              href="/map"
              className="px-3 py-1.5 rounded-md transition-colors font-medium hover:bg-zinc-100 dark:hover:bg-zinc-800"
              style={{ color: 'var(--muted)' }}
            >
              개념 지도
            </a>
            <a
              href="/questions"
              className="px-3 py-1.5 rounded-md transition-colors font-medium hover:bg-zinc-100 dark:hover:bg-zinc-800"
              style={{ color: 'var(--muted)' }}
            >
              예상 질문
            </a>
            <a
              href="/glossary"
              className="px-3 py-1.5 rounded-md transition-colors font-medium hover:bg-zinc-100 dark:hover:bg-zinc-800"
              style={{ color: 'var(--muted)' }}
            >
              용어집
            </a>
            <a
              href="/present"
              className="px-3 py-1.5 rounded-md transition-colors font-medium hover:bg-zinc-100 dark:hover:bg-zinc-800"
              style={{ color: 'var(--muted)' }}
            >
              발표자료
            </a>
          </nav>
        </div>
      </header>

      {/* Main with sidebar */}
      <div className="flex flex-1 overflow-hidden max-w-screen-2xl mx-auto w-full">
        {/* Sidebar */}
        <aside
          className="hidden lg:block w-64 border-r overflow-y-auto shrink-0"
          style={{ background: 'var(--surface)', borderColor: 'var(--border)' }}
        >
          <SvgMiniMap nodes={graph.nodes} domains={graph.domains} />
        </aside>

        {/* Content */}
        <main className="flex-1 overflow-y-auto">
          <div className="px-6 py-8 lg:px-10 max-w-5xl">
            {children}
          </div>
        </main>
      </div>
    </>
  );
}
