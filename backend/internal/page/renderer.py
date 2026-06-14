"""Craft.js のシリアライズ JSON を、クローラーが読めるセマンティック HTML に変換する。

SPA エディタ (React) はクライアントでしか描画しないため、検索エンジン向けには
このサーバーサイドレンダリングで完全な HTML (見出し階層・alt・meta/OGP/JSON-LD) を
返す。これが本モックの SEO 設計の中核。
"""
from __future__ import annotations

import html
import json
from xml.sax.saxutils import escape as xml_escape

from .models import DEFAULT_THEME, Page, SiteConfig

ROOT_ID = "ROOT"

# 公開ページに読み込む CSS (Bootstrap / Font Awesome) — 見た目の再現用 CDN
_BOOTSTRAP_CSS = "https://cdn.jsdelivr.net/npm/bootstrap@5.3.3/dist/css/bootstrap.min.css"
_FA_CSS = "https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.5.2/css/all.min.css"


def _esc(text: str) -> str:
    """通常テキストを HTML エスケープする。"""
    return html.escape(text or "", quote=True)


def _attr(value: str) -> str:
    """属性値をエスケープする。"""
    return html.escape(value or "", quote=True)


# ============ ノード木のレンダリング ============

def _children(state: dict, node: dict) -> str:
    return "".join(_render_node(state, cid) for cid in node.get("nodes", []))


def _linked(state: dict, node: dict, key: str) -> str:
    """linkedNode (Section の本体や Grid の各カラム) を描画する。"""
    linked_id = node.get("linkedNodes", {}).get(key)
    if not linked_id or linked_id not in state:
        return ""
    return _children(state, state[linked_id])


def _render_node(state: dict, node_id: str) -> str:
    node = state.get(node_id)
    if not node:
        return ""
    name = node.get("type", {}).get("resolvedName", "")
    props = node.get("props", {})
    handler = _RENDERERS.get(name)
    if handler is None:
        # 未知コンポーネントは子だけ描画 (壊さない)
        return _children(state, node)
    node["_id"] = node_id  # 目次アンカー等で自分の ID を参照できるようにする
    return handler(state, node, props)


# --- 各コンポーネントのレンダラー (React 側の出力にセマンティックに対応) ---

def _r_container(state, node, props):
    width = props.get("width", 100)
    style = (
        f"background:{props.get('background', 'transparent')};"
        f"padding:{int(props.get('padding', 0))}px;width:{width}%;"
    )
    if props.get("direction") == "row":
        gap = int(props.get("gap", 16))
        style += f"display:flex;flex-wrap:wrap;gap:{gap}px;align-items:flex-start;"
    return f'<div style="{style}">{_children(state, node)}</div>'


def _r_spacer(state, node, props):
    return f'<div style="height:{int(props.get("height", 40))}px;"></div>'


def _r_social(state, node, props):
    size = int(props.get("size", 28))
    color = props.get("color", "#3c4043")
    align = props.get("align", "flex-start")
    links = "".join(
        f'<a href="{_attr(it.get("url") or "#")}" style="color:{color};">'
        f'<i class="{_attr(it.get("icon", ""))}" style="font-size:{size}px;"></i></a>'
        for it in props.get("items", [])
    )
    return (
        f'<div style="display:flex;gap:16px;justify-content:{align};">{links}</div>'
    )


def _r_toc(state, node, props):
    items = ""
    for h in _collect_headings(state):
        pad = (h["level"] - 1) * 14
        items += (
            f'<li style="padding-left:{pad}px;"><a href="#h-{h["id"]}">{_esc(h["text"])}</a></li>'
        )
    title = f'<div style="font-weight:700;margin-bottom:6px;">{_esc(props.get("title", ""))}</div>' if props.get("title") else ""
    return (
        f'<nav style="border-left:3px solid #dadce0;padding:4px 0 4px 14px;">{title}'
        f'<ul style="list-style:none;margin:0;padding:0;">{items}</ul></nav>'
    )


def _collect_headings(state):
    """ツリー順に Heading ノードを収集する (目次用)。"""
    out = []

    def walk(nid):
        n = state.get(nid)
        if not n:
            return
        if n.get("type", {}).get("resolvedName") == "Heading":
            out.append({"id": nid, "text": n["props"].get("text", ""), "level": n["props"].get("level", 2)})
        for c in n.get("nodes", []):
            walk(c)
        for lk in n.get("linkedNodes", {}).values():
            walk(lk)

    walk(ROOT_ID)
    return out


def _r_section(state, node, props):
    # 全幅セクションは <section> でマークアップ (SEO 的に意味のあるブロック)
    return (
        f'<section style="padding:{int(props.get("paddingY", 48))}px 0;">'
        f'<div class="container">{_linked(state, node, "section-body")}</div>'
        f"</section>"
    )


def _r_grid(state, node, props):
    columns = int(props.get("columns", 2))
    span = max(1, 12 // columns)
    cells = "".join(
        f'<div class="col-md-{span}">{_linked(state, node, f"grid-col-{i}")}</div>'
        for i in range(columns)
    )
    return f'<div class="row g-3">{cells}</div>'


def _r_divider(state, node, props):
    return "<hr>"


def _width_style(props) -> str:
    """width(%) プロパティを style 文字列にする (既定 100%)。"""
    w = props.get("width", 100)
    return f'style="width:{w}%;max-width:100%;"'


def _r_heading(state, node, props):
    level = int(props.get("level", 2))
    level = min(max(level, 1), 3)
    anchor = f'id="h-{node.get("_id", "")}"'
    return f'<div {_width_style(props)} {anchor}><h{level}>{_esc(props.get("text", ""))}</h{level}></div>'


def _r_text(state, node, props):
    # 旧データ(text)互換。新規はリッチテキスト(RichText)を使う。
    return f"<p {_width_style(props)}>{_esc(props.get('text', ''))}</p>"


def _r_richtext(state, node, props):
    # html はユーザーが入力した HTML。意図的にそのまま出す (見出し/リンク等を保持)
    return f'<div {_width_style(props)}>{props.get("html", "")}</div>'


def _r_button(state, node, props):
    align = props.get("align", "left")
    variant = props.get("variant", "solid")
    bg = props.get("background", "#1a73e8")
    color = props.get("color", "#ffffff")
    if variant == "outline":
        btn_style = f"background:transparent;color:{bg};border:2px solid {bg};"
    else:
        btn_style = f"background:{bg};color:{color};border:none;"
    return (
        f'<div style="text-align:{align};">'
        f'<a href="{_attr(props.get("href", "#"))}"'
        f' style="display:inline-block;padding:10px 22px;border-radius:6px;'
        f'text-decoration:none;{btn_style}">{_esc(props.get("label", ""))}</a></div>'
    )


def _r_icon(state, node, props):
    return f'<i class="{_attr(props.get("icon", ""))}" aria-hidden="true"></i>'


def _r_image(state, node, props):
    width = props.get("width", 100)
    height = props.get("height", 0)
    align = props.get("align", "left")
    h_style = f"height:{int(height)}px;object-fit:cover;" if height else ""
    margin = {"center": "0 auto", "right": "0 0 0 auto"}.get(align, "0")
    return (
        f'<img src="{_attr(props.get("src", ""))}" alt="{_attr(props.get("alt", ""))}"'
        f' loading="lazy" style="display:block;width:{width}%;{h_style}'
        f'margin:{margin};border-radius:8px;">'
    )


def _r_youtube(state, node, props):
    vid = _extract_youtube_id(props.get("url", ""))
    return (
        f'<iframe src="https://www.youtube.com/embed/{_attr(vid)}"'
        f' title="YouTube" loading="lazy" allowfullscreen'
        f' style="width:100%;aspect-ratio:16/9;border:0;"></iframe>'
    )


def _r_map(state, node, props):
    from urllib.parse import quote

    q = quote(props.get("query", ""))
    return (
        f'<iframe src="https://www.google.com/maps?q={q}&output=embed"'
        f' title="地図" loading="lazy"'
        f' style="width:100%;height:{int(props.get("height", 320))}px;border:0;"></iframe>'
    )


def _r_html(state, node, props):
    return props.get("code", "")


def _r_card(state, node, props):
    img = (
        f'<img src="{_attr(props.get("image", ""))}" class="card-img-top"'
        f' alt="{_attr(props.get("title", ""))}">'
        if props.get("image")
        else ""
    )
    btn = (
        f'<a href="{_attr(props.get("buttonHref", "#"))}" class="btn btn-primary">'
        f'{_esc(props.get("buttonLabel", ""))}</a>'
        if props.get("buttonLabel")
        else ""
    )
    return (
        f'<div class="card" style="max-width:360px;">{img}'
        f'<div class="card-body">'
        f'<h3 class="card-title h5">{_esc(props.get("title", ""))}</h3>'
        f'<p class="card-text">{_esc(props.get("text", ""))}</p>{btn}'
        f"</div></div>"
    )


def _r_carousel(state, node, props):
    # クローラーが全画像を読めるよう、静的に全スライドを並べる
    imgs = "".join(
        f'<img src="{_attr(src)}" alt="slide {i + 1}" loading="lazy"'
        f' style="width:100%;margin-bottom:8px;">'
        for i, src in enumerate(props.get("images", []))
    )
    return f"<div>{imgs}</div>"


def _r_accordion(state, node, props):
    # アコーディオンは全項目を展開した状態で出力 (テキストをクロール可能に)
    items = "".join(
        f"<div><h3 class='h6'>{_esc(it.get('title', ''))}</h3>"
        f"<p>{_esc(it.get('body', ''))}</p></div>"
        for it in props.get("items", [])
    )
    return f"<div>{items}</div>"


def _r_alert(state, node, props):
    variant = _attr(props.get("variant", "info"))
    return f'<div class="alert alert-{variant}" role="alert">{_esc(props.get("text", ""))}</div>'


_RENDERERS = {
    "Container": _r_container,
    "Section": _r_section,
    "Grid": _r_grid,
    "Divider": _r_divider,
    "Heading": _r_heading,
    "Text": _r_text,
    "RichText": _r_richtext,
    "Button": _r_button,
    "Icon": _r_icon,
    "Image": _r_image,
    "YouTube": _r_youtube,
    "MapEmbed": _r_map,
    "HtmlEmbed": _r_html,
    "Card": _r_card,
    "Carousel": _r_carousel,
    "Accordion": _r_accordion,
    "Alert": _r_alert,
    "Spacer": _r_spacer,
    "SocialLinks": _r_social,
    "TableOfContents": _r_toc,
}


def _extract_youtube_id(url: str) -> str:
    import re

    m = re.search(r"(?:youtu\.be/|v=|embed/)([\w-]{11})", url or "")
    return m.group(1) if m else (url or "").strip()


def render_body(content: str) -> str:
    """Craft シリアライズ JSON から <main> 内の HTML を生成する。"""
    try:
        state = json.loads(content or "{}")
    except json.JSONDecodeError:
        return ""
    if ROOT_ID not in state:
        return ""
    return _children(state, state[ROOT_ID])


# ============ ページ全体 (HTML ドキュメント) ============

def _theme_style(theme: dict) -> str:
    """テーマ設定を CSS に変換する (公開ページ全体に適用)。"""
    t = {**DEFAULT_THEME, **(theme or {})}
    return (
        ":root{"
        f"--site-primary:{t['primary']};--site-heading:{t['heading']};"
        "}"
        f"body{{font-family:{t['font']};background:{t['bg']};}}"
        f"h1,h2,h3{{color:{t['heading']};}}"
        "a{color:var(--site-primary);}"
        ".site-header{border-bottom:3px solid var(--site-primary);background:#fff;}"
        ".site-header .site-name{font-weight:700;font-size:20px;color:var(--site-heading);text-decoration:none;}"
        ".site-nav a{margin-left:20px;color:#3c4043;text-decoration:none;font-size:15px;}"
        ".site-nav a.active{color:var(--site-primary);border-bottom:2px solid var(--site-primary);padding-bottom:2px;}"
    )


def _render_header(site: SiteConfig, page_list: list[Page], current_slug: str, base_url: str) -> str:
    """サイト名 + ページ連動ナビゲーションのヘッダーを描画する。"""
    # ナビは作成順で安定させる (更新で並びが変わらないように)
    page_list = sorted(page_list, key=lambda p: p.created_at)
    parts = []
    for p in page_list:
        cls = ' class="active"' if p.slug == current_slug else ""
        parts.append(
            f'<a href="{base_url}/p/{_attr(p.slug)}"{cls}>{_esc(p.title)}</a>'
        )
    links = "".join(parts)
    home_slug = _attr(page_list[0].slug) if page_list else ""
    return (
        '<header class="site-header"><div class="container d-flex'
        ' justify-content-between align-items-center py-3">'
        f'<a class="site-name" href="{base_url}/p/{home_slug}">{_esc(site.site_name)}</a>'
        f'<nav class="site-nav">{links}</nav>'
        "</div></header>"
    )


def render_page(
    page: Page,
    base_url: str,
    site: SiteConfig | None = None,
    page_list: list[Page] | None = None,
) -> str:
    """1 ページを、meta / OGP / JSON-LD 付きの完全な HTML ドキュメントとして返す。"""
    site = site or SiteConfig()
    page_list = page_list or [page]
    canonical = f"{base_url}/p/{page.slug}"
    desc = page.meta_description or page.title
    header = _render_header(site, page_list, page.slug, base_url)
    body = render_body(page.content)

    og_image_tag = (
        f'<meta property="og:image" content="{_attr(page.og_image)}">'
        if page.og_image
        else ""
    )

    # 構造化データ (schema.org WebPage)
    json_ld = json.dumps(
        {
            "@context": "https://schema.org",
            "@type": "WebPage",
            "name": page.title,
            "description": desc,
            "url": canonical,
            "inLanguage": page.lang,
        },
        ensure_ascii=False,
    )

    return f"""<!doctype html>
<html lang="{_attr(page.lang)}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{_esc(page.title)}</title>
<meta name="description" content="{_attr(desc)}">
<link rel="canonical" href="{_attr(canonical)}">
<meta property="og:type" content="website">
<meta property="og:title" content="{_attr(page.title)}">
<meta property="og:description" content="{_attr(desc)}">
<meta property="og:url" content="{_attr(canonical)}">
{og_image_tag}
<meta name="twitter:card" content="summary_large_image">
<link rel="stylesheet" href="{_BOOTSTRAP_CSS}">
<link rel="stylesheet" href="{_FA_CSS}">
<style>{_theme_style(site.theme)}</style>
<script type="application/ld+json">{json_ld}</script>
</head>
<body>
{header}
<main class="container py-4">{body}</main>
</body>
</html>"""


def render_sitemap(page_list: list[Page], base_url: str) -> str:
    """全ページの sitemap.xml を生成する。"""
    urls = "".join(
        f"<url><loc>{xml_escape(base_url)}/p/{xml_escape(p.slug)}</loc>"
        f"<lastmod>{xml_escape((p.updated_at or '')[:10])}</lastmod></url>"
        for p in page_list
    )
    return (
        '<?xml version="1.0" encoding="UTF-8"?>'
        '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'
        f"{urls}</urlset>"
    )


def render_robots(base_url: str) -> str:
    """robots.txt を生成する (sitemap への参照付き)。"""
    return f"User-agent: *\nAllow: /\nSitemap: {base_url}/sitemap.xml\n"
