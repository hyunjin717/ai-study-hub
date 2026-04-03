import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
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
      <body className="min-h-full flex flex-col bg-gray-50 dark:bg-gray-950">
        {/* Header */}
        <header className="sticky top-0 z-40 bg-white dark:bg-gray-900 border-b border-gray-200 dark:border-gray-800">
          <div className="flex items-center h-14 px-4">
            <a href="/" className="font-bold text-lg text-gray-900 dark:text-white">
              AI Study Hub
            </a>
            <span className="ml-3 text-xs text-gray-400 hidden sm:inline">시즌 1 · 6주 커리큘럼</span>
            <nav className="ml-auto flex gap-4 text-sm">
              <a href="/" className="text-gray-600 hover:text-gray-900 dark:text-gray-400 dark:hover:text-white">지도</a>
              <a href="/glossary" className="text-gray-600 hover:text-gray-900 dark:text-gray-400 dark:hover:text-white">용어집</a>
            </nav>
          </div>
        </header>

        {/* Main with sidebar */}
        <div className="flex flex-1 overflow-hidden">
          {/* Sidebar */}
          <aside className="hidden lg:block w-60 border-r border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 overflow-y-auto">
            <SvgMiniMap nodes={graph.nodes} />
          </aside>

          {/* Content */}
          <main className="flex-1 overflow-y-auto p-6">
            {children}
          </main>
        </div>
      </body>
    </html>
  );
}
