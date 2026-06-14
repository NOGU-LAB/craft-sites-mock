"""エントリポイント — DI を手配線して HTTP サーバを起動する。

依存の差し替え (Repository 実装の選択) はここでのみ行う。
重量級 DI フレームワークは使わず、main で素朴に組み立てる。
"""
from http.server import ThreadingHTTPServer

from internal.page.handler import make_page_handler
from internal.page.models import DB_PATH, DEFAULT_HOST, DEFAULT_PORT
from internal.page.repository.site import SqliteSiteRepository
from internal.page.repository.sqlite import SqlitePageRepository
from internal.page.service import PageService, SiteService


def main() -> None:
    # [配線] Repository 実装 → Service → Handler の順に注入する
    page_repo = SqlitePageRepository(DB_PATH)
    site_repo = SqliteSiteRepository(DB_PATH)
    page_service = PageService(page_repo)
    site_service = SiteService(site_repo)
    handler = make_page_handler(page_service, site_service)

    server = ThreadingHTTPServer((DEFAULT_HOST, DEFAULT_PORT), handler)
    print(f"API サーバ起動: http://{DEFAULT_HOST}:{DEFAULT_PORT}  (Ctrl+C で停止)")
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("\n停止します")
        server.shutdown()


if __name__ == "__main__":
    main()
