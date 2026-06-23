#!/usr/bin/env python3
"""
MDX → standalone HTML 변환기
- 이미지를 base64로 임베딩
- KaTeX로 수식 렌더링
- <Term>, <Cite> 등 MDX 컴포넌트 처리
- 외부 공유용 단일 HTML 파일 생성
"""

import re
import os
import sys
import json
import argparse
import base64
import markdown
from pathlib import Path

PROJECT_ROOT = Path(__file__).resolve().parent.parent
PUBLIC_DIR = PROJECT_ROOT / "public"

def load_topic_titles() -> dict[str, str]:
    """curriculum-graph.json에서 slug → label 매핑을 로드한다."""
    graph_path = PROJECT_ROOT / "content" / "curriculum-graph.json"
    titles = {}
    if graph_path.exists():
        with open(graph_path) as f:
            graph = json.load(f)
        for node in graph.get("nodes", []):
            if node.get("type") == "topic" and node.get("slug"):
                titles[node["slug"]] = node["label"]
    return titles

HTML_TEMPLATE = """\
<!DOCTYPE html>
<html lang="ko">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>{title} — Week 2 | AI Study Hub</title>
<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/katex@0.16.9/dist/katex.min.css">
<style>
  :root {{
    --bg: #0f172a;
    --surface: #1e293b;
    --text: #e2e8f0;
    --text-muted: #94a3b8;
    --accent: #818cf8;
    --accent2: #34d399;
    --accent3: #fbbf24;
    --border: rgba(255,255,255,0.08);
  }}
  * {{ margin: 0; padding: 0; box-sizing: border-box; }}
  body {{
    background: var(--bg);
    color: var(--text);
    font-family: 'Pretendard', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
    font-size: 17px;
    line-height: 1.8;
    padding: 0;
  }}
  .container {{
    max-width: 820px;
    margin: 0 auto;
    padding: 3em 2em 5em;
  }}
  h1 {{
    font-size: 2em;
    color: var(--accent);
    font-weight: 800;
    margin-bottom: 0.3em;
    line-height: 1.3;
  }}
  .subtitle {{
    color: var(--text-muted);
    font-size: 0.95em;
    margin-bottom: 2.5em;
    padding-bottom: 1.5em;
    border-bottom: 1px solid var(--border);
  }}
  h2 {{
    font-size: 1.5em;
    color: var(--accent);
    font-weight: 700;
    margin-top: 2.5em;
    margin-bottom: 0.6em;
    padding-bottom: 0.3em;
    border-bottom: 2px solid rgba(129,140,248,0.3);
  }}
  h3 {{
    font-size: 1.15em;
    color: var(--accent2);
    font-weight: 600;
    margin-top: 1.8em;
    margin-bottom: 0.5em;
  }}
  h4 {{
    font-size: 1.05em;
    color: var(--accent3);
    font-weight: 600;
    margin-top: 1.5em;
    margin-bottom: 0.4em;
  }}
  p {{ margin-bottom: 1em; }}
  strong {{ color: #f1f5f9; }}
  a {{ color: var(--accent); text-decoration: none; }}
  a:hover {{ text-decoration: underline; }}
  code {{
    background: var(--surface);
    padding: 0.15em 0.4em;
    border-radius: 4px;
    font-size: 0.9em;
    font-family: 'JetBrains Mono', 'Fira Code', monospace;
    color: var(--accent2);
  }}
  pre {{
    background: var(--surface);
    padding: 1.2em;
    border-radius: 8px;
    overflow-x: auto;
    margin: 1em 0;
    border: 1px solid var(--border);
  }}
  pre code {{
    background: none;
    padding: 0;
    color: var(--text);
  }}
  ul, ol {{
    margin: 0.5em 0 1em 1.5em;
  }}
  li {{
    margin-bottom: 0.4em;
  }}
  blockquote {{
    border-left: 4px solid var(--accent);
    padding: 0.6em 1.2em;
    margin: 1em 0;
    background: rgba(129,140,248,0.06);
    border-radius: 0 8px 8px 0;
    color: var(--text-muted);
    font-style: italic;
  }}
  blockquote p {{ margin-bottom: 0.3em; }}
  table {{
    width: 100%;
    border-collapse: collapse;
    margin: 1em 0;
    font-size: 0.92em;
  }}
  th {{
    background: rgba(129,140,248,0.15);
    padding: 0.6em 0.8em;
    border: 1px solid var(--border);
    text-align: left;
    font-weight: 600;
    color: #f1f5f9;
  }}
  td {{
    padding: 0.5em 0.8em;
    border: 1px solid var(--border);
  }}
  tr:nth-child(even) td {{
    background: rgba(255,255,255,0.02);
  }}
  img {{
    max-width: 100%;
    height: auto;
    border-radius: 10px;
    box-shadow: 0 4px 24px rgba(0,0,0,0.4);
    margin: 1.5em auto;
    display: block;
  }}
  hr {{
    border: none;
    border-top: 1px solid var(--border);
    margin: 2.5em 0;
  }}
  .term {{
    color: var(--accent2);
    font-weight: 600;
    border-bottom: 1px dotted var(--accent2);
    cursor: help;
  }}
  .cite {{
    display: inline-block;
    font-size: 0.75em;
    color: var(--text-muted);
    vertical-align: super;
    margin-left: 2px;
  }}
  .cite::before {{ content: '['; }}
  .cite::after {{ content: ']'; }}
  .math-display {{
    overflow-x: auto;
    padding: 0.8em 0;
    margin: 0.5em 0;
    text-align: center;
  }}
  /* KaTeX display overrides */
  .katex-display {{
    overflow-x: auto;
    overflow-y: hidden;
    padding: 0.5em 0;
  }}
  .katex {{ font-size: 1.05em; }}
  /* Mobile */
  @media (max-width: 600px) {{
    .container {{ padding: 1.5em 1em 3em; }}
    h1 {{ font-size: 1.5em; }}
    h2 {{ font-size: 1.25em; }}
    table {{ font-size: 0.82em; }}
  }}
</style>
</head>
<body>
<div class="container">
<h1>{title}</h1>
<div class="subtitle">Week {week} — AI Study Hub</div>
{content}
</div>

<script src="https://cdn.jsdelivr.net/npm/katex@0.16.9/dist/katex.min.js"></script>
<script src="https://cdn.jsdelivr.net/npm/katex@0.16.9/dist/contrib/auto-render.min.js"></script>
<script>
document.addEventListener("DOMContentLoaded", function() {{
  renderMathInElement(document.body, {{
    delimiters: [
      {{left: "$$", right: "$$", display: true}},
      {{left: "$", right: "$", display: false}}
    ],
    throwOnError: false
  }});
}});
</script>
</body>
</html>
"""


def embed_image(src: str) -> str:
    """Convert image path to base64 data URI."""
    # src is like /diagrams/week-2/xxx.png
    file_path = PUBLIC_DIR / src.lstrip("/")
    if not file_path.exists():
        print(f"  WARNING: Image not found: {file_path}")
        return src
    with open(file_path, "rb") as f:
        b64 = base64.b64encode(f.read()).decode("utf-8")
    ext = file_path.suffix.lstrip(".")
    mime = {"png": "image/png", "jpg": "image/jpeg", "jpeg": "image/jpeg",
            "gif": "image/gif", "svg": "image/svg+xml", "webp": "image/webp"}.get(ext, "image/png")
    return f"data:{mime};base64,{b64}"


def preprocess_mdx(text: str) -> str:
    """Strip/convert MDX components before markdown processing."""

    # Remove {/* IMAGE: ... */} placeholders
    text = re.sub(r'\{/\*\s*IMAGE:.*?\*/\}', '', text)

    # Remove {/* ... */} JSX comments
    text = re.sub(r'\{/\*.*?\*/\}', '', text, flags=re.DOTALL)

    # <Term id="...">text</Term> → <span class="term" title="id">text</span>
    text = re.sub(
        r'<Term\s+id="([^"]+)">(.*?)</Term>',
        r'<span class="term" title="\1">\2</span>',
        text
    )

    # <Cite id="..." /> → <span class="cite">id</span>
    text = re.sub(
        r'<Cite\s+id="([^"]+)"\s*/>',
        r'<span class="cite">\1</span>',
        text
    )

    # Protect $$ display math blocks from markdown processing
    # Replace $$ blocks with placeholders
    display_maths = []
    def save_display_math(m):
        display_maths.append(m.group(0))
        return f"%%DISPLAYMATH{len(display_maths)-1}%%"

    text = re.sub(r'\$\$\n(.*?)\n\$\$', save_display_math, text, flags=re.DOTALL)
    # Also catch single-line $$...$$
    text = re.sub(r'\$\$(.*?)\$\$', save_display_math, text)

    # Protect inline $...$ math
    inline_maths = []
    def save_inline_math(m):
        # Skip if it looks like a dollar amount
        content = m.group(1)
        if content.strip().isdigit():
            return m.group(0)
        inline_maths.append(m.group(0))
        return f"%%INLINEMATH{len(inline_maths)-1}%%"

    text = re.sub(r'(?<!\$)\$(?!\$)(.+?)(?<!\$)\$(?!\$)', save_inline_math, text)

    # Embed images: ![alt](path) → ![alt](base64)
    def replace_img(m):
        alt = m.group(1)
        src = m.group(2)
        if src.startswith("/diagrams/") or src.startswith("diagrams/"):
            embedded = embed_image(src)
            return f"![{alt}]({embedded})"
        return m.group(0)

    text = re.sub(r'!\[(.*?)\]\((/diagrams/[^)]+|diagrams/[^)]+)\)', replace_img, text)

    return text, display_maths, inline_maths


def postprocess_html(html: str, display_maths: list, inline_maths: list) -> str:
    """Restore math expressions after markdown processing."""

    # Restore display math
    for i, m in enumerate(display_maths):
        html = html.replace(f"%%DISPLAYMATH{i}%%", f'<div class="math-display">{m}</div>')
        # Also check if wrapped in <p>
        html = html.replace(f"<p>%%DISPLAYMATH{i}%%</p>", f'<div class="math-display">{m}</div>')

    # Restore inline math
    for i, m in enumerate(inline_maths):
        html = html.replace(f"%%INLINEMATH{i}%%", m)

    # Clean up: remove empty paragraphs
    html = re.sub(r'<p>\s*</p>', '', html)

    return html


def convert_mdx_to_html(mdx_path: Path, out_path: Path, week: int, topic_titles: dict):
    """Convert a single MDX file to standalone HTML."""
    slug = mdx_path.stem
    title = topic_titles.get(slug, slug)

    print(f"Converting: {slug} → {out_path.name}")

    with open(mdx_path, "r") as f:
        text = f.read()

    # Strip leading blank lines
    text = text.strip()

    # Preprocess MDX
    text, display_maths, inline_maths = preprocess_mdx(text)

    # Convert markdown to HTML
    html_content = markdown.markdown(
        text,
        extensions=["tables", "fenced_code", "sane_lists"],
    )

    # Postprocess: restore math
    html_content = postprocess_html(html_content, display_maths, inline_maths)

    # Build final HTML
    final = HTML_TEMPLATE.format(title=title, content=html_content, week=week)

    with open(out_path, "w") as f:
        f.write(final)

    size_kb = os.path.getsize(out_path) / 1024
    print(f"  ✓ {size_kb:.0f} KB | images: {html_content.count('data:image/')} | math: {len(display_maths)} display, {len(inline_maths)} inline")


def main():
    parser = argparse.ArgumentParser(description="MDX → standalone HTML 변환기")
    parser.add_argument("--week", type=int, required=True, help="주차 번호 (예: 2)")
    args = parser.parse_args()

    week = args.week
    mdx_dir = PROJECT_ROOT / "content" / "weeks" / f"week-{week}"
    out_dir = PROJECT_ROOT / "content" / "presentations" / f"week-{week}-lectures"
    out_dir.mkdir(parents=True, exist_ok=True)

    mdx_files = sorted(mdx_dir.glob("*.mdx"))
    if not mdx_files:
        print(f"No MDX files found in {mdx_dir}")
        sys.exit(1)

    topic_titles = load_topic_titles()
    print(f"Week {week}: {len(mdx_files)} MDX files\n")

    for mdx_path in mdx_files:
        out_path = out_dir / f"{mdx_path.stem}.html"
        convert_mdx_to_html(mdx_path, out_path, week, topic_titles)
        print()

    print(f"Done! {len(mdx_files)} files → {out_dir}/")


if __name__ == "__main__":
    main()
