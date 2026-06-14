"""ページ永続化の抽象 (interface)。

Service はこの抽象だけに依存する。具体実装 (sqlite / memory / ...) は
main (app.py) で差し替え可能にすることで、テスト時は fake に置換できる。
"""
from __future__ import annotations

from abc import ABC, abstractmethod

from ..models import Page


class PageRepository(ABC):
    """ページの永続化を抽象化したリポジトリ interface。"""

    @abstractmethod
    def list(self) -> list[Page]:
        """全ページを更新日時の新しい順で返す。"""

    @abstractmethod
    def get_by_slug(self, slug: str) -> Page | None:
        """slug で 1 件取得する。存在しなければ None。"""

    @abstractmethod
    def get_by_id(self, page_id: int) -> Page | None:
        """id で 1 件取得する。存在しなければ None。"""

    @abstractmethod
    def create(self, page: Page) -> Page:
        """新規作成し、採番済みの Page を返す。"""

    @abstractmethod
    def update(self, page: Page) -> Page | None:
        """既存ページを更新する。存在しなければ None。"""

    @abstractmethod
    def delete(self, page_id: int) -> bool:
        """削除する。1 件以上消えれば True。"""
