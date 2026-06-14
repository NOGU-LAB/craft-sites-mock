"""ページドメインのエンティティと定数。

上位層 (HTTP) の型は一切知らない。純粋なドメインモデルのみを定義する。
"""
from __future__ import annotations

from dataclasses import asdict, dataclass, field

# --- サーバ設定定数 (マジックナンバー禁止) ---
DEFAULT_HOST = "127.0.0.1"
DEFAULT_PORT = 8000
DB_PATH = "pages.db"

# 公開ページ / sitemap の絶対 URL を組み立てるためのベース URL (canonical 等に使用)
SITE_BASE_URL = "http://127.0.0.1:8000"

# Craft.js の「空ページ」を表すシリアライズ文字列。
# まだ一度も保存されていないページの初期コンテンツとして使う。
EMPTY_CONTENT = "{}"

# SEO 関連の既定値
DEFAULT_LANG = "ja"


@dataclass
class Page:
    """1 件のページを表すエンティティ (DB の page テーブル 1 行に対応)。"""

    id: int | None
    slug: str
    title: str
    content: str  # Craft.js がシリアライズした JSON 文字列をそのまま保持
    meta_description: str = ""  # SEO: <meta name="description">
    og_image: str = ""  # SEO: OGP 画像 URL
    lang: str = DEFAULT_LANG  # SEO: <html lang="...">
    created_at: str = ""
    updated_at: str = ""

    def to_dict(self) -> dict:
        """Handler 層でレスポンス整形に使う辞書表現を返す。"""
        return asdict(self)


# --- サイト全体の設定 (サイト名 + テーマ) ---
DEFAULT_SITE_NAME = "マイサイト"

# テーマの既定値。font / primary(アクセント色) / heading(見出し色) / bg(背景) を持つ。
DEFAULT_THEME = {
    "preset": "simple",
    "font": "system-ui, -apple-system, 'Hiragino Sans', sans-serif",
    "primary": "#1a73e8",
    "heading": "#202124",
    "bg": "#ffffff",
}


@dataclass
class SiteConfig:
    """サイト全体の設定 (シングルトン)。ヘッダーナビ名とテーマを保持。"""

    site_name: str = DEFAULT_SITE_NAME
    theme: dict = field(default_factory=lambda: dict(DEFAULT_THEME))

    def to_dict(self) -> dict:
        return {"site_name": self.site_name, "theme": self.theme}
