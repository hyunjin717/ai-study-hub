import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import "katex/dist/katex.min.css";
import { SvgMiniMap } from "@/components/SvgMiniMap";
import { loadCurriculumGraph } from "@/lib/load-content";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "AI Study Hub",
  description: "AI/ML/DL 6주 커리큘럼 학습 플랫폼",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const graph = loadCurriculumGraph();

  return (
    <html
      lang="ko"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col" style={{ background: 'var(--background)', color: 'var(--foreground)' }}>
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
                href="/"
                className="px-3 py-1.5 rounded-md transition-colors font-medium hover:bg-zinc-100 dark:hover:bg-zinc-800"
                style={{ color: 'var(--muted)' }}
              >
                지도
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
            <div className="px-6 py-8 lg:px-10 max-w-4xl">
              {children}
            </div>
          </main>
        </div>
      </body>
    </html>
  );
}
