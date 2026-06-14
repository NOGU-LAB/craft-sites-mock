# Craft Sites — Google Sites 風ページビルダー モック

[![React](https://img.shields.io/badge/React-18-61dafb?logo=react&logoColor=20232a)](https://react.dev/)
[![Vite](https://img.shields.io/badge/Vite-5-646cff?logo=vite&logoColor=white)](https://vitejs.dev/)
[![Craft.js](https://img.shields.io/badge/Craft.js-0.2-1a73e8)](https://craft.js.org/)
[![Python](https://img.shields.io/badge/Python-stdlib_only-3776ab?logo=python&logoColor=white)](https://www.python.org/)
[![SQLite](https://img.shields.io/badge/SQLite-pages.db-003b57?logo=sqlite&logoColor=white)](https://www.sqlite.org/)
[![Mock](https://img.shields.io/badge/status-mock_prototype-fbbc04)](https://github.com/NOGU-LAB/craft-sites-mock)

Craft.js でドラッグ&ドロップのページ編集体験を、バックエンドは **Python 標準ライブラリ
(`http.server` + `sqlite3`) のみ** で組んだモックです (バックエンドは pip 不要)。
フロントは **React + Craft.js + React-Bootstrap + Font Awesome** で、Google Sites の
主要機能 (リッチテキスト / セクション・グリッド / アイコン / 埋め込み / Bootstrap 部品) を
カバーしています。

## できること

- Craft.js の canvas にパーツをドラッグ&ドロップしてページを組み立て
- ページ一覧、ページ作成、削除、保存、公開ページ表示
- 見出し、テキスト、リッチテキスト、画像、ボタン、埋め込み、Bootstrap 部品の編集
- サイト名、テーマカラー、フォント、ページごとの SEO 設定
- 公開ページをバックエンドで HTML レンダリングし、meta / OGP / sitemap / robots を出力

## 技術スタック

| 層 | 技術 | 役割 |
|---|---|---|
| Frontend | React 18 / Vite | SPA エディタ、ページ管理 UI |
| Editor core | Craft.js | ノードツリー、ドラッグ&ドロップ、シリアライズ |
| UI | React-Bootstrap / Font Awesome | 部品 UI、アイコン、公開ページの見た目 |
| Backend | Python `http.server` | JSON API、公開 HTML、sitemap、robots |
| Storage | SQLite | ページ本文 JSON とサイト設定の保存 |

## パーツ一覧 (17 種)

| カテゴリ | パーツ | 内容 |
|---|---|---|
| レイアウト | セクション | 全幅バンド (背景色/背景画像+暗幕)。内側は中央寄せ canvas |
| | コンテナ | 入れ子可能なドロップ先 |
| | グリッド | Bootstrap グリッドの 2/3/4 カラム。各列が canvas |
| | 区切り線 | 線 / スペーサー |
| 基本 | 見出し / テキスト | キャンバス上で直接インライン編集 |
| | リッチテキスト | 太字/斜体/下線/見出し/箇条書き/リンク/色/配置 (execCommand) |
| | ボタン | ラベル・色 |
| | アイコン | Font Awesome (24 種ピッカー + 直接クラス指定) |
| メディア | 画像 | URL・幅 |
| | YouTube | URL/ID から埋め込み。縦横比可変 |
| | 地図 | Google Maps 埋め込み (地名・住所) |
| | カルーセル | Bootstrap Carousel (画像リスト編集) |
| 部品 | カード | Bootstrap Card (画像/見出し/本文/ボタン) |
| | アコーディオン | Bootstrap Accordion (項目リスト編集) |
| | アラート | Bootstrap Alert (7 バリアント) |
| | HTML埋め込み | 生 HTML / iframe / script を貼り付け |

## 構成

```
                    Browser
                       |
                       | http://localhost:5173
                       v
+--------------------------------------------------+
| Frontend                                         |
| React + Vite + Craft.js                          |
|                                                  |
|  EditorShell                                     |
|   |                                              |
|   +-- components/  ... Craft.js node components  |
|   +-- editor/      ... toolbox / settings / UI   |
|   +-- api.js       ... fetch wrapper             |
+---------------------------+----------------------+
                            |
                            | HTTP / JSON
                            | http://127.0.0.1:8000
                            v
+--------------------------------------------------+
| Backend                                          |
| Python stdlib http.server                        |
|                                                  |
|  app.py                                          |
|   |                                              |
|   v                                              |
|  Handler  ->  Service  ->  Repository interface  |
|                         ->  SQLite implementation|
+---------------------------+----------------------+
                            |
                            v
                    SQLite pages.db
```

ページの中身は Craft.js がシリアライズした JSON を、そのまま `page.content` 列に保存します。
エディタ用 API は `/api/*`、公開ページは `/p/{slug}` として同じバックエンドから配信します。

### データフロー

```
Create/Edit in Craft.js
        |
        v
query.serialize()
        |
        v
PUT /api/pages/{id}
        |
        v
page.content = Craft JSON
        |
        +----------------------+
        |                      |
        v                      v
Editor reload            Public render
GET /api/pages/{slug}    GET /p/{slug}
        |                      |
        v                      v
actions.deserialize()    renderer.py -> semantic HTML + SEO meta
```

### ディレクトリ

```
craft-sites-mock/
├── backend/                         # Python (標準ライブラリのみ)
│   ├── app.py                       # エントリポイント (DI 手配線)
│   └── internal/page/
│       ├── models.py                # Page エンティティ + 定数
│       ├── handler.py               # HTTP 入出力のみ
│       ├── service.py               # ビジネスロジック (slug 採番等)
│       └── repository/
│           ├── base.py              # PageRepository (interface = ABC)
│           └── sqlite.py            # SQLite 実装
└── frontend/                        # React + Craft.js + React-Bootstrap + Font Awesome
    └── src/
        ├── components/              # Craft.js ユーザーコンポーネント
        │   ├── Container.jsx        #   コンテナ (ドロップ先)
        │   ├── Section.jsx          #   全幅セクション (canvas)
        │   ├── Grid.jsx             #   Bootstrap グリッド N カラム (canvas)
        │   ├── Divider.jsx          #   区切り線 / スペーサー
        │   ├── Heading.jsx          #   見出し (インライン編集)
        │   ├── Text.jsx             #   テキスト (インライン編集)
        │   ├── RichText.jsx         #   リッチテキスト (書式ツールバー付き)
        │   ├── Button.jsx           #   ボタン
        │   ├── Icon.jsx             #   Font Awesome アイコン
        │   ├── Image.jsx            #   画像
        │   ├── embeds.jsx           #   YouTube / 地図 / HTML 埋め込み
        │   └── bootstrap.jsx        #   カード / カルーセル / アコーディオン / アラート
        ├── editor/
        │   ├── Toolbox.jsx          #   ドラッグ元パレット (カテゴリ分け)
        │   ├── SettingsPanel.jsx    #   選択要素の設定
        │   └── RenderNode.jsx       #   ホバー/選択ツールバー (移動ハンドル・削除)
        ├── EditorShell.jsx          # ページ管理 + 3 ペイン + キーボード操作
        ├── App.jsx                  # <Editor> resolver / onRender 登録
        └── api.js                   # バックエンド API クライアント
```

レイヤー依存は **外側 → 内側** の一方向 (Handler → Service → Repository)。
Handler は Repository を直接呼ばず、必ず Service を経由します。

### 主要ファイルの責務

| ファイル | 責務 |
|---|---|
| `backend/app.py` | Repository / Service / Handler を組み立てて HTTP サーバを起動 |
| `backend/internal/page/handler.py` | URL ルーティング、JSON 入出力、CORS、HTTP ステータス |
| `backend/internal/page/service.py` | ページ作成、slug 採番、更新、削除などのユースケース |
| `backend/internal/page/repository/sqlite.py` | `page` テーブルへの永続化と軽量マイグレーション |
| `backend/internal/page/repository/site.py` | サイト設定のシングルトン保存 |
| `backend/internal/page/renderer.py` | Craft.js JSON を公開用セマンティック HTML に変換 |
| `frontend/src/App.jsx` | Craft.js の resolver と `onRender` 登録 |
| `frontend/src/EditorShell.jsx` | ページ管理、保存、公開、プレビュー、3 ペイン UI |
| `frontend/src/components/*` | Craft.js のユーザーコンポーネント群 |
| `frontend/src/editor/*` | ツールボックス、設定パネル、リサイズ、複製、グループ化 |
| `frontend/src/api.js` | バックエンド API の fetch ラッパー |

## 起動方法

### 前提

- Python 3.10 以上
- Node.js 18 以上
- npm

ターミナルを 2 つ使います。

### 1. バックエンド (ポート 8000)

```bash
cd backend
python3 app.py
```

`pages.db` が自動生成されます。

### 2. フロントエンド (ポート 5173)

```bash
cd frontend
npm install   # 初回のみ
npm run dev
```

ブラウザで http://localhost:5173 を開きます。

### よく使う開発コマンド

```bash
# フロントエンドの production build
cd frontend
npm run build

# build 済みファイルをローカル確認
npm run preview

# バックエンド API の簡易確認
curl http://127.0.0.1:8000/api/pages
curl http://127.0.0.1:8000/sitemap.xml
```

## 使い方

1. 左上「ページ」の **＋** で新規ページを作成
2. 左の **パーツ** (コンテナ / 2カラム / 見出し / テキスト / ボタン / 画像) を
   中央のキャンバスへ **ドラッグ&ドロップ**
3. 要素をクリックすると右の **設定** パネルで色・サイズ等を編集。
   見出し・テキストはキャンバス上で直接クリックして文字入力も可能
4. **💾 保存** で SQLite に保存
5. **👁 プレビュー** で編集 UI を隠した公開イメージを確認

### ネスト配置 (パーツの中にパーツ)

- **コンテナ** と **2カラム** は中に他のパーツをドロップできる「入れ物」です。
  コンテナの中にコンテナ…と入れ子にもできます。
- 既存の要素を動かすには、要素にマウスを乗せると上部に出る **青いツールバーの
  ✥ (移動ハンドル) をドラッグ** します。コンテナ間・カラム間へ移動できるほか、
  **同じコンテナ内での上下並べ替え**もハンドルのドラッグで行えます
  (ドロップ位置が青いインジケーターで表示されます)。

### キーボードショートカット

| キー | 動作 |
|---|---|
| `Delete` / `Backspace` | 選択中の要素を削除 |
| `Esc` | 選択解除 |

> 見出し・テキストを**文字入力中** (キャレットが点滅している状態) は、
> `Delete`/`Backspace` は通常の文字削除として働きます (ノード削除の誤爆を防止)。
> 入力中の見出し・テキスト自体を消したいときは、ツールバーの **🗑** を使ってください。

## エディタ UI (Google Sites 風)

- **上部バー**: サイト名 / アンドゥ・リドゥ / レスポンシブ切替 (PC・タブレット・スマホ) /
  プレビュー / SEO / **公開**(保存して公開ページを開く)。
- **右パネルのタブ**:
  - **挿入** — パーツパレット + **コンテンツブロック**(ヒーロー / 見出し+本文 /
    画像+テキスト / CTA / リッチテキスト のプリセットをクリックで挿入)。
  - **ページ** — ページの追加・選択・削除。
  - **テーマ** — フォント+カラーの**プリセット 5 種**と個別カスタマイズ。
  - 要素を選択するとパネルが自動でその要素の**設定**に切り替わる。
- **サイトヘッダー(自動ナビ)**: サイト名 + 全ページへのナビをキャンバス上部と
  公開ページの両方に表示(作成順、現在ページをハイライト)。
- **テーマは公開ページにも反映**(`<style>` でフォント・アクセント色・背景を出力)。
- **フローティング書式ツールバー** — リッチテキストを選択すると要素の真上に書式
  ツールバー(標準/H1〜H3・太字/斜体/下線/取消・色・リンク・リスト・配置)が出る
  ブログ記事エディター風の編集。右パネルは基本スタイル(幅/サイズ/行間/色)のみ。
- **幅リサイズハンドル** — 選択要素の左右の青いハンドルをドラッグして幅(%)を変更
  (リッチテキスト/テキスト/見出し/画像)。公開ページにも反映。
- **プレビューモード** — 編集 UI を完全に隠し、専用バー(← + 「プレビュー モード」)+
  通知バナー + 右下のフローティングデバイス切替(スマホ/タブレット/PC)で公開イメージを
  確認(Google Sites のプレビューと同等)。
- **左クイックアクションバー** — 選択要素の左に「移動・複製・削除」を縦並び表示。
  複製は `Cmd/Ctrl + D` でも可(子・カラムごと丸ごと複製)。
- **横並びコンテナ** — コンテナの「並び方」を横並び(flex)にして、子要素の幅(%)と
  組み合わせれば画像とテキストを横に並べられる。公開ページにも反映。
- **画像の縦横リサイズ** — 画像は左右(幅%)+下/右下角(高さpx)のハンドルで縦横とも調整。
- **要素タイプ別フローティングツールバー** — テキストは書式、ボタンは塗り/枠線・配置・
  リンク、画像は置換・alt・配置と、選択要素に応じてツールバーの内容が変わる。
- **幅のグリッドスナップ** — 幅ハンドルのドラッグが 1/4・1/3・1/2・2/3・3/4・全幅に吸着。
- **追加パーツ** — スペーサー / ソーシャルリンク(FAブランドアイコン) / 目次(ページ内の
  見出しを自動収集、公開ページはアンカーリンク付き)。
- **コンテンツブロック** に 2カラム / 3カラム を追加。
- **複数選択 & グループ化** — Shift+クリックで複数選択、上部の選択バーから「縦にまとめる」
  「横に並べる」(=横並びレイアウト)でコンテナにまとめられる。コンテナの左クイックバーの
  グループ解除で中身を展開。横並びは子の幅を自動等分。

## SEO 設計

SPA エディタ (React) はクライアントでしか描画しないため、検索エンジンには中身が
見えません。そこで **バックエンドで Craft の JSON をセマンティック HTML に
サーバーサイドレンダリング** し、クローラー向けの完全な HTML を返します。

- **`GET /p/{slug}`** — 公開ページ。`<title>` / `<meta description>` / OGP /
  Twitter Card / **JSON-LD (schema.org WebPage)** を `<head>` に出力し、本文は
  `<h1>`〜`<h3>`・`<section>`・`<img alt>`・`<a>` 等の**意味のあるタグ**で描画。
  カルーセル/アコーディオンも全要素を展開した静的 HTML にしてテキストをクロール可能に。
- **`GET /sitemap.xml`** — 全ページの URL リスト (`lastmod` 付き)。
- **`GET /robots.txt`** — sitemap 参照付き。
- **per-page SEO 設定** — 上部バーの **⚙ SEO設定** で、タイトル / メタディスクリプション /
  OGP 画像 / 言語 (`<html lang>`) を編集。
- **見出しレベル** — 見出しパーツで H1/H2/H3 を選択 (1 ページ 1 つの H1 が目安)。
- **画像 alt** — 画像パーツで代替テキストを設定。

エディタ上部の **🔗 公開ページ** からクロール可能な HTML をその場で確認できます。

## API

| メソッド | パス | 説明 |
|---|---|---|
| GET | `/api/pages` | ページ一覧 |
| GET | `/api/pages/{slug}` | 1 ページ取得 (JSON) |
| POST | `/api/pages` | 作成 `{title}` |
| PUT | `/api/pages/{id}` | 更新 `{title, content, meta_description, og_image, lang}` |
| DELETE | `/api/pages/{id}` | 削除 |
| GET | `/api/site` | サイト設定取得 (サイト名 / テーマ) |
| PUT | `/api/site` | サイト設定更新 `{site_name, theme}` |
| GET | `/p/{slug}` | **公開ページ (ヘッダーナビ + テーマ + セマンティック HTML)** |
| GET | `/sitemap.xml` | サイトマップ |
| GET | `/robots.txt` | robots |

## データ保存

SQLite の `backend/pages.db` に、ページとサイト設定を保存します。

```text
page
  id
  slug
  title
  content           # Craft.js serialized JSON
  meta_description
  og_image
  lang
  created_at
  updated_at

site
  id = 1
  data              # site_name + theme JSON
```

`pages.db` はローカル生成物なので Git 管理から外しています。デモデータを共有したい場合は、
DB を直接コミットするより、初期データ投入スクリプトや fixture JSON に切り出す想定です。

## 開発メモ

- バックエンドは外部パッケージなしで動くため、Python 仮想環境は必須ではありません。
- `backend/app.py` は `cd backend` して起動する前提です。`pages.db` の場所もこの前提に揃えています。
- フロントエンドの API 接続先は `frontend/src/api.js` の `API_ORIGIN` で固定しています。
- `frontend/dist/` は `npm run build` で生成されるため Git 管理外です。
- 公開ページの HTML は React ではなく `backend/internal/page/renderer.py` が生成します。

## 制約 (モックゆえの割り切り)

- 認証なし、CORS は全許可 (`*`)
- slug は英数字のみから生成。日本語のみのタイトルは `page`, `page-2` … と採番
- 単一ユーザー / 単一サイト前提
- 画像はアップロードでなく URL 指定のみ
- 公開ページの CSS は CDN (Bootstrap / Font Awesome) を参照
- リッチテキストと HTML 埋め込みは入力 HTML を許可するため、実サービスではサニタイズが必要
- API URL、canonical URL、ポート番号はローカル開発向けに固定
