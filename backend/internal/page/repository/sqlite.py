"""SQLite による PageRepository 実装。

上位層の型 (http.Request 等) は知らない。永続化の関心のみを扱う。
"""
from __future__ import annotations

import sqlite3
from datetime import datetime, timezone

from ..models import DEFAULT_LANG, Page
from .base import PageRepository

# テーブル名は単数形 (page)。1 行 = 1 エンティティ。
_SCHEMA = """
CREATE TABLE IF NOT EXISTS page (
    id               INTEGER PRIMARY KEY AUTOINCREMENT,
    slug             TEXT NOT NULL UNIQUE,
    title            TEXT NOT NULL,
    content          TEXT NOT NULL,
    meta_description TEXT NOT NULL DEFAULT '',
    og_image         TEXT NOT NULL DEFAULT '',
    lang             TEXT NOT NULL DEFAULT 'ja',
    created_at       TEXT NOT NULL,
    updated_at       TEXT NOT NULL
);
"""

# 旧バージョンの DB に後から足す可能性があるカラム (name -> ALTER 定義)
_MIGRATIONS = {
    "meta_description": "ALTER TABLE page ADD COLUMN meta_description TEXT NOT NULL DEFAULT ''",
    "og_image": "ALTER TABLE page ADD COLUMN og_image TEXT NOT NULL DEFAULT ''",
    "lang": f"ALTER TABLE page ADD COLUMN lang TEXT NOT NULL DEFAULT '{DEFAULT_LANG}'",
}


def _now() -> str:
    """ISO8601 (UTC) のタイムスタンプ文字列を返す。"""
    return datetime.now(timezone.utc).isoformat()


def _row_to_page(row: sqlite3.Row) -> Page:
    """DB の 1 行をドメインの Page へ変換する。"""
    return Page(
        id=row["id"],
        slug=row["slug"],
        title=row["title"],
        content=row["content"],
        meta_description=row["meta_description"],
        og_image=row["og_image"],
        lang=row["lang"],
        created_at=row["created_at"],
        updated_at=row["updated_at"],
    )


class SqlitePageRepository(PageRepository):
    """SQLite ファイルに永続化する PageRepository。"""

    def __init__(self, db_path: str):
        self._db_path = db_path
        self._init_schema()

    def _connect(self) -> sqlite3.Connection:
        conn = sqlite3.connect(self._db_path)
        conn.row_factory = sqlite3.Row
        return conn

    def _init_schema(self) -> None:
        with self._connect() as conn:
            conn.executescript(_SCHEMA)
            self._migrate(conn)

    def _migrate(self, conn: sqlite3.Connection) -> None:
        """旧 DB に不足カラムがあれば足す (前方互換のための軽量マイグレーション)。"""
        existing = {r["name"] for r in conn.execute("PRAGMA table_info(page)").fetchall()}
        for column, ddl in _MIGRATIONS.items():
            if column not in existing:
                conn.execute(ddl)

    def list(self) -> list[Page]:
        with self._connect() as conn:
            rows = conn.execute(
                "SELECT * FROM page ORDER BY updated_at DESC"
            ).fetchall()
            return [_row_to_page(r) for r in rows]

    def get_by_slug(self, slug: str) -> Page | None:
        with self._connect() as conn:
            row = conn.execute(
                "SELECT * FROM page WHERE slug = ?", (slug,)
            ).fetchone()
            return _row_to_page(row) if row else None

    def get_by_id(self, page_id: int) -> Page | None:
        with self._connect() as conn:
            row = conn.execute(
                "SELECT * FROM page WHERE id = ?", (page_id,)
            ).fetchone()
            return _row_to_page(row) if row else None

    def create(self, page: Page) -> Page:
        now = _now()
        with self._connect() as conn:
            cur = conn.execute(
                "INSERT INTO page (slug, title, content, meta_description, og_image,"
                " lang, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
                (
                    page.slug,
                    page.title,
                    page.content,
                    page.meta_description,
                    page.og_image,
                    page.lang,
                    now,
                    now,
                ),
            )
            page.id = cur.lastrowid
            page.created_at = now
            page.updated_at = now
            return page

    def update(self, page: Page) -> Page | None:
        now = _now()
        with self._connect() as conn:
            conn.execute(
                "UPDATE page SET title = ?, content = ?, slug = ?,"
                " meta_description = ?, og_image = ?, lang = ?, updated_at = ?"
                " WHERE id = ?",
                (
                    page.title,
                    page.content,
                    page.slug,
                    page.meta_description,
                    page.og_image,
                    page.lang,
                    now,
                    page.id,
                ),
            )
            page.updated_at = now
            return page

    def delete(self, page_id: int) -> bool:
        with self._connect() as conn:
            cur = conn.execute("DELETE FROM page WHERE id = ?", (page_id,))
            return cur.rowcount > 0
