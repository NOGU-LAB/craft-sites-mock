"""ページのビジネスロジック (トランザクション境界)。

Repository interface のみに依存する。HTTP の型は知らない。
"""
from __future__ import annotations

import re

from .models import EMPTY_CONTENT, Page, SiteConfig
from .repository.base import PageRepository
from .repository.site import SiteRepository

# タイトルを slug 化するための正規表現 (英数字以外をハイフンに畳む)
_SLUG_RE = re.compile(r"[^a-z0-9]+")
_FALLBACK_SLUG = "page"
_SLUG_SUFFIX_START = 2  # 重複時に付与する連番の開始値 (foo, foo-2, foo-3 ...)


def _slugify(title: str) -> str:
    """タイトルから URL 用 slug を生成する。日本語のみ等で空になれば既定値。"""
    slug = _SLUG_RE.sub("-", title.lower()).strip("-")
    return slug or _FALLBACK_SLUG


class PageService:
    """ページ操作のユースケースを束ねる Service。"""

    def __init__(self, repo: PageRepository):
        self._repo = repo

    def list_pages(self) -> list[Page]:
        return self._repo.list()

    def get_page(self, slug: str) -> Page | None:
        return self._repo.get_by_slug(slug)

    def create_page(self, title: str) -> Page:
        # ガード節で前提条件を早期に弾く (ネストを深くしない)
        if not title.strip():
            raise ValueError("title is required")

        slug = self._unique_slug(_slugify(title))
        page = Page(id=None, slug=slug, title=title, content=EMPTY_CONTENT)
        return self._repo.create(page)

    def update_page(
        self,
        page_id: int,
        title: str,
        content: str,
        meta_description: str | None = None,
        og_image: str | None = None,
        lang: str | None = None,
    ) -> Page | None:
        existing = self._repo.get_by_id(page_id)
        if existing is None:
            return None

        # 空値で既存値を上書きしない (タイトル・本文)
        if title:
            existing.title = title
        if content:
            existing.content = content
        # SEO 項目は「空文字での上書き」も許可するため None 判定で分岐
        if meta_description is not None:
            existing.meta_description = meta_description
        if og_image is not None:
            existing.og_image = og_image
        if lang:
            existing.lang = lang
        return self._repo.update(existing)

    def delete_page(self, page_id: int) -> bool:
        return self._repo.delete(page_id)

    def _unique_slug(self, base: str) -> str:
        """既存と衝突しない slug を返す (foo → foo-2 → foo-3 ...)。"""
        slug = base
        n = _SLUG_SUFFIX_START
        while self._repo.get_by_slug(slug) is not None:
            slug = f"{base}-{n}"
            n += 1
        return slug


class SiteService:
    """サイト設定 (サイト名・テーマ) のユースケース。"""

    def __init__(self, repo: SiteRepository):
        self._repo = repo

    def get_config(self) -> SiteConfig:
        return self._repo.get()

    def update_config(
        self, site_name: str | None, theme: dict | None
    ) -> SiteConfig:
        config = self._repo.get()
        if site_name:
            config.site_name = site_name
        if theme:
            config.theme = theme
        return self._repo.save(config)
