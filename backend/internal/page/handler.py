"""HTTP Handler — リクエスト検証 → Service 呼び出し → レスポンス整形のみ。

Repository は直接呼ばず、必ず Service を経由する。
Service を注入できるよう、ハンドラクラスをファクトリ関数で生成する。
"""
from __future__ import annotations

import json
from http.server import BaseHTTPRequestHandler
from urllib.parse import urlparse

from . import renderer
from .models import SITE_BASE_URL
from .service import PageService, SiteService

# HTTP ステータス定数 (マジックナンバー禁止)
STATUS_OK = 200
STATUS_CREATED = 201
STATUS_NO_CONTENT = 204
STATUS_BAD_REQUEST = 400
STATUS_NOT_FOUND = 404

# ルーティングの前提パス
_API_PAGES = ["api", "pages"]
_API_SITE = ["api", "site"]  # サイト設定 (サイト名 / テーマ)
_PUBLIC_PAGE = "p"  # /p/<slug> — クロール可能な公開ページ
_SITEMAP = "sitemap.xml"
_ROBOTS = "robots.txt"


def _cors_headers(handler: BaseHTTPRequestHandler) -> None:
    """フロント (別オリジンの Vite) からのアクセスを許可する CORS ヘッダ。"""
    handler.send_header("Access-Control-Allow-Origin", "*")
    handler.send_header(
        "Access-Control-Allow-Methods", "GET, POST, PUT, DELETE, OPTIONS"
    )
    handler.send_header("Access-Control-Allow-Headers", "Content-Type")


def make_page_handler(service: PageService, site_service: SiteService):
    """Service を注入して BaseHTTPRequestHandler のサブクラスを生成する。"""

    class PageHandler(BaseHTTPRequestHandler):
        # --- レスポンス整形ヘルパ ---
        def _send_json(self, status: int, payload) -> None:
            body = json.dumps(payload, ensure_ascii=False).encode("utf-8")
            self.send_response(status)
            self.send_header("Content-Type", "application/json; charset=utf-8")
            _cors_headers(self)
            self.send_header("Content-Length", str(len(body)))
            self.end_headers()
            self.wfile.write(body)

        def _send_text(self, status: int, text: str, content_type: str) -> None:
            body = text.encode("utf-8")
            self.send_response(status)
            self.send_header("Content-Type", content_type)
            _cors_headers(self)
            self.send_header("Content-Length", str(len(body)))
            self.end_headers()
            self.wfile.write(body)

        # --- リクエスト解析ヘルパ ---
        def _read_json(self) -> dict:
            length = int(self.headers.get("Content-Length") or 0)
            if length <= 0:
                return {}
            return json.loads(self.rfile.read(length).decode("utf-8"))

        def _segments(self) -> list[str]:
            path = urlparse(self.path).path.strip("/")
            return path.split("/") if path else []

        def log_message(self, fmt, *args):  # noqa: A002 - ログを簡素化
            pass

        # --- ルーティング ---
        def do_OPTIONS(self) -> None:  # CORS プリフライト
            self.send_response(STATUS_NO_CONTENT)
            _cors_headers(self)
            self.end_headers()

        def do_GET(self) -> None:
            seg = self._segments()
            # GET /api/pages — 一覧
            if seg == _API_PAGES:
                page_list = [p.to_dict() for p in service.list_pages()]
                return self._send_json(STATUS_OK, page_list)
            # GET /api/site — サイト設定
            if seg == _API_SITE:
                return self._send_json(STATUS_OK, site_service.get_config().to_dict())
            # GET /api/pages/<slug> — 1 件
            if len(seg) == 3 and seg[:2] == _API_PAGES:
                page = service.get_page(seg[2])
                if page is None:
                    return self._send_json(STATUS_NOT_FOUND, {"error": "not found"})
                return self._send_json(STATUS_OK, page.to_dict())
            # GET /p/<slug> — クローラー向けセマンティック HTML (SEO の中核)
            if len(seg) == 2 and seg[0] == _PUBLIC_PAGE:
                page = service.get_page(seg[1])
                if page is None:
                    return self._send_text(
                        STATUS_NOT_FOUND, "<h1>404 Not Found</h1>", "text/html; charset=utf-8"
                    )
                html_doc = renderer.render_page(
                    page, SITE_BASE_URL, site_service.get_config(), service.list_pages()
                )
                return self._send_text(STATUS_OK, html_doc, "text/html; charset=utf-8")
            # GET /sitemap.xml
            if seg == [_SITEMAP]:
                xml = renderer.render_sitemap(service.list_pages(), SITE_BASE_URL)
                return self._send_text(STATUS_OK, xml, "application/xml; charset=utf-8")
            # GET /robots.txt
            if seg == [_ROBOTS]:
                txt = renderer.render_robots(SITE_BASE_URL)
                return self._send_text(STATUS_OK, txt, "text/plain; charset=utf-8")
            return self._send_json(STATUS_NOT_FOUND, {"error": "not found"})

        def do_POST(self) -> None:
            seg = self._segments()
            # POST /api/pages — 新規作成
            if seg == _API_PAGES:
                body = self._read_json()
                try:
                    page = service.create_page(body.get("title", ""))
                except ValueError as e:
                    return self._send_json(STATUS_BAD_REQUEST, {"error": str(e)})
                return self._send_json(STATUS_CREATED, page.to_dict())
            return self._send_json(STATUS_NOT_FOUND, {"error": "not found"})

        def do_PUT(self) -> None:
            seg = self._segments()
            # PUT /api/site — サイト設定更新
            if seg == _API_SITE:
                body = self._read_json()
                config = site_service.update_config(
                    body.get("site_name"), body.get("theme")
                )
                return self._send_json(STATUS_OK, config.to_dict())
            # PUT /api/pages/<id> — 更新
            if len(seg) == 3 and seg[:2] == _API_PAGES:
                page_id = _parse_int(seg[2])
                if page_id is None:
                    return self._send_json(STATUS_BAD_REQUEST, {"error": "invalid id"})
                body = self._read_json()
                page = service.update_page(
                    page_id,
                    body.get("title", ""),
                    body.get("content", ""),
                    meta_description=body.get("meta_description"),
                    og_image=body.get("og_image"),
                    lang=body.get("lang"),
                )
                if page is None:
                    return self._send_json(STATUS_NOT_FOUND, {"error": "not found"})
                return self._send_json(STATUS_OK, page.to_dict())
            return self._send_json(STATUS_NOT_FOUND, {"error": "not found"})

        def do_DELETE(self) -> None:
            seg = self._segments()
            # DELETE /api/pages/<id> — 削除
            if len(seg) == 3 and seg[:2] == _API_PAGES:
                page_id = _parse_int(seg[2])
                if page_id is None:
                    return self._send_json(STATUS_BAD_REQUEST, {"error": "invalid id"})
                ok = service.delete_page(page_id)
                status = STATUS_OK if ok else STATUS_NOT_FOUND
                return self._send_json(status, {"deleted": ok})
            return self._send_json(STATUS_NOT_FOUND, {"error": "not found"})

    return PageHandler


def _parse_int(value: str) -> int | None:
    try:
        return int(value)
    except ValueError:
        return None
