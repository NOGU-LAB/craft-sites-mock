"""サイト設定 (シングルトン) の永続化。interface + SQLite 実装。

設定は 1 行だけの `site` テーブルに JSON として保存する。
"""
from __future__ import annotations

import json
import sqlite3
from abc import ABC, abstractmethod

from ..models import SiteConfig

_SCHEMA = """
CREATE TABLE IF NOT EXISTS site (
    id   INTEGER PRIMARY KEY CHECK (id = 1),
    data TEXT NOT NULL
);
"""
_SINGLETON_ID = 1


class SiteRepository(ABC):
    """サイト設定の永続化を抽象化した interface。"""

    @abstractmethod
    def get(self) -> SiteConfig:
        """現在のサイト設定を返す (未保存なら既定値)。"""

    @abstractmethod
    def save(self, config: SiteConfig) -> SiteConfig:
        """サイト設定を保存する。"""


class SqliteSiteRepository(SiteRepository):
    def __init__(self, db_path: str):
        self._db_path = db_path
        with self._connect() as conn:
            conn.executescript(_SCHEMA)

    def _connect(self) -> sqlite3.Connection:
        conn = sqlite3.connect(self._db_path)
        conn.row_factory = sqlite3.Row
        return conn

    def get(self) -> SiteConfig:
        with self._connect() as conn:
            row = conn.execute(
                "SELECT data FROM site WHERE id = ?", (_SINGLETON_ID,)
            ).fetchone()
        if row is None:
            return SiteConfig()
        data = json.loads(row["data"])
        return SiteConfig(
            site_name=data.get("site_name", ""),
            theme=data.get("theme", {}),
        )

    def save(self, config: SiteConfig) -> SiteConfig:
        payload = json.dumps(config.to_dict(), ensure_ascii=False)
        with self._connect() as conn:
            conn.execute(
                "INSERT INTO site (id, data) VALUES (?, ?)"
                " ON CONFLICT(id) DO UPDATE SET data = excluded.data",
                (_SINGLETON_ID, payload),
            )
        return config
