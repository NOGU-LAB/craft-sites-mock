import { useEffect, useRef, useState } from "react";
import { Frame, Element, useEditor } from "@craftjs/core";
import { Container } from "./components/Container.jsx";
import { Heading } from "./components/Heading.jsx";
import { Text } from "./components/Text.jsx";
import { RichText } from "./components/RichText.jsx";
import { SiteHeader } from "./components/SiteHeader.jsx";
import { Toolbox } from "./editor/Toolbox.jsx";
import { ContentBlocks } from "./editor/ContentBlocks.jsx";
import { ThemePanel } from "./editor/ThemePanel.jsx";
import { SettingsPanel } from "./editor/SettingsPanel.jsx";
import { FloatingTextToolbar } from "./editor/FloatingTextToolbar.jsx";
import { Resizer } from "./editor/Resizer.jsx";
import { duplicateNode } from "./editor/cloneNode.js";
import { findNodeId, groupNodes } from "./editor/grouping.js";
import { THEME_PRESETS } from "./editor/themePresets.js";
import * as api from "./api.js";

// 未保存ページを開いたときに流し込む空の ROOT。
const BLANK_PAGE = JSON.stringify({
  ROOT: {
    type: { resolvedName: "Container" },
    isCanvas: true,
    props: { background: "#ffffff", padding: 40 },
    displayName: "コンテナ",
    custom: {},
    hidden: false,
    nodes: [],
    linkedNodes: {},
  },
});
const EMPTY_CONTENT = "{}";

// 作成順でナビを安定させる
const byCreated = (list) => [...list].sort((a, b) => (a.created_at < b.created_at ? -1 : 1));

export function EditorShell() {
  // 選択中ノード・undo/redo 可否を購読 (選択時は右パネルを設定表示に切替)
  const { actions, query, selectedId, canUndo, canRedo } = useEditor((state, q) => ({
    selectedId: q.getEvent("selected").last(),
    canUndo: q.history.canUndo(),
    canRedo: q.history.canRedo(),
  }));

  const [pageList, setPageList] = useState([]);
  const [current, setCurrent] = useState(null);
  const [editing, setEditing] = useState(true);
  const [device, setDevice] = useState("desktop"); // desktop / tablet / mobile
  const [rightTab, setRightTab] = useState("insert"); // insert / pages / theme
  const [seoOpen, setSeoOpen] = useState(false);
  const [site, setSite] = useState({ site_name: "マイサイト", theme: THEME_PRESETS[0] });
  const [multiSel, setMultiSel] = useState([]); // Shift+クリックの複数選択
  const multiRef = useRef([]);
  useEffect(() => {
    multiRef.current = multiSel;
  }, [multiSel]);

  const theme = site.theme || THEME_PRESETS[0];
  const setField = (key, value) => setCurrent((c) => (c ? { ...c, [key]: value } : c));

  async function refresh() {
    const list = await api.listPages();
    setPageList(list);
    return list;
  }

  useEffect(() => {
    refresh();
    api.getSite().then((s) => s && setSite(s));
  }, []);

  // キーボード: Delete/Backspace で削除、Esc で選択解除 (入力中は除外)
  useEffect(() => {
    const onKeyDown = (e) => {
      if (!editing) return;
      const el = document.activeElement;
      const typing =
        el &&
        (el.isContentEditable ||
          el.tagName === "INPUT" ||
          el.tagName === "TEXTAREA" ||
          el.tagName === "SELECT");
      if (typing) return;
      if (e.key === "Delete" || e.key === "Backspace") {
        const id = query.getEvent("selected").last();
        if (id && query.node(id).isDeletable()) {
          e.preventDefault();
          actions.delete(id);
        }
        return;
      }
      // Cmd/Ctrl + D で選択要素を複製
      if ((e.metaKey || e.ctrlKey) && (e.key === "d" || e.key === "D")) {
        const id = query.getEvent("selected").last();
        if (id) {
          e.preventDefault();
          duplicateNode(query, actions, id);
        }
        return;
      }
      if (e.key === "Escape") actions.clearEvents();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [editing, query, actions]);

  // Shift+クリックで複数選択。通常クリックは単一選択(複数選択を解除)。
  useEffect(() => {
    if (!editing) return undefined;
    const onClick = (e) => {
      const canvas = document.querySelector(".page-canvas");
      if (!canvas || !canvas.contains(e.target)) return;
      if (e.shiftKey) {
        const id = findNodeId(query, e.target);
        if (!id) return;
        e.preventDefault();
        e.stopPropagation();
        let next = multiRef.current.slice();
        if (next.length === 0) {
          const cur = query.getEvent("selected").last();
          if (cur && cur !== id) next.push(cur);
        }
        next = next.includes(id) ? next.filter((x) => x !== id) : [...next, id];
        setMultiSel(next);
        if (next.length > 0) {
          const sel = next;
          setTimeout(() => actions.selectNode(sel), 0);
        }
      } else if (multiRef.current.length) {
        setMultiSel([]);
      }
    };
    document.addEventListener("click", onClick, true);
    return () => document.removeEventListener("click", onClick, true);
  }, [editing, query, actions]);

  async function openPage(slug) {
    const page = await api.getPage(slug);
    if (!page) return;
    setCurrent(page);
    const json = page.content && page.content !== EMPTY_CONTENT ? page.content : BLANK_PAGE;
    actions.deserialize(json);
  }

  async function newPage() {
    const title = window.prompt("新しいページのタイトル");
    if (!title) return;
    const page = await api.createPage(title);
    await refresh();
    await openPage(page.slug);
  }

  async function save() {
    if (!current) return;
    const json = query.serialize();
    const updated = await api.updatePage(current.id, {
      title: current.title,
      content: json,
      meta_description: current.meta_description ?? "",
      og_image: current.og_image ?? "",
      lang: current.lang || "ja",
    });
    setCurrent(updated);
    await refresh();
    return updated;
  }

  async function publish() {
    const updated = await save();
    const slug = (updated || current)?.slug;
    if (slug) window.open(api.publicPageUrl(slug), "_blank");
  }

  // サイト設定 (名前/テーマ) を即時反映 + 永続化
  function saveSite(partial) {
    setSite((s) => ({ ...s, ...partial }));
    api.updateSite(partial);
  }

  async function remove(id, e) {
    e.stopPropagation();
    if (!window.confirm("このページを削除しますか？")) return;
    await api.deletePage(id);
    if (current && current.id === id) setCurrent(null);
    await refresh();
  }

  function toggleMode() {
    const next = !editing;
    setEditing(next);
    actions.setOptions((o) => (o.enabled = next));
  }

  function selectTab(tab) {
    actions.clearEvents();
    setRightTab(tab);
  }

  const navPages = byCreated(pageList);

  return (
    <div className="app">
      {editing && <FloatingTextToolbar />}
      {editing && <Resizer />}

      {editing && multiSel.length >= 2 && (
        <div className="selection-bar">
          <span>{multiSel.length}個を選択中</span>
          <button
            onClick={() => {
              groupNodes(query, actions, multiSel, "column");
              setMultiSel([]);
            }}
          >
            <i className="fa-solid fa-object-group" /> 縦にまとめる
          </button>
          <button
            onClick={() => {
              groupNodes(query, actions, multiSel, "row");
              setMultiSel([]);
            }}
          >
            <i className="fa-solid fa-table-columns" /> 横に並べる
          </button>
          <button
            className="sel-clear"
            onClick={() => {
              setMultiSel([]);
              actions.clearEvents();
            }}
          >
            選択解除
          </button>
        </div>
      )}
      {editing && (
      <header className="topbar">
        <div className="brand">
          <i className="fa-solid fa-globe" /> {site.site_name}
        </div>
        <div className="current-title">{current ? current.title : "ページ未選択"}</div>

        <div className="topbar-actions">
          <div className="tb-group">
            <button className="icon-btn" disabled={!canUndo} title="元に戻す" onClick={() => actions.history.undo()}>
              <i className="fa-solid fa-rotate-left" />
            </button>
            <button className="icon-btn" disabled={!canRedo} title="やり直し" onClick={() => actions.history.redo()}>
              <i className="fa-solid fa-rotate-right" />
            </button>
          </div>
          <div className="tb-group">
            {[
              ["desktop", "fa-desktop", "PC"],
              ["tablet", "fa-tablet-screen-button", "タブレット"],
              ["mobile", "fa-mobile-screen-button", "スマホ"],
            ].map(([key, icon, label]) => (
              <button
                key={key}
                className={`icon-btn ${device === key ? "active" : ""}`}
                title={label}
                onClick={() => setDevice(key)}
              >
                <i className={`fa-solid ${icon}`} />
              </button>
            ))}
          </div>
          <button onClick={toggleMode}>
            {editing ? (
              <>
                <i className="fa-solid fa-eye" /> プレビュー
              </>
            ) : (
              <>
                <i className="fa-solid fa-pen" /> 編集に戻る
              </>
            )}
          </button>
          <button disabled={!current} onClick={() => setSeoOpen(true)}>
            <i className="fa-solid fa-gear" /> SEO
          </button>
          <button className="primary" disabled={!current} onClick={publish}>
            <i className="fa-solid fa-cloud-arrow-up" /> 公開
          </button>
        </div>
      </header>
      )}

      {!editing && (
        <>
          <header className="preview-bar">
            <button className="back-btn" onClick={toggleMode} title="編集に戻る">
              <i className="fa-solid fa-arrow-left" />
            </button>
            <span className="preview-title">プレビュー モード</span>
          </header>
          <div className="preview-banner">
            <span>
              <i className="fa-solid fa-circle-info" /> このサイトの
              <b>非公開バージョン(編集中の内容)</b>が表示されています。
            </span>
            <button className="banner-edit" onClick={toggleMode}>
              編集に戻る
            </button>
          </div>
        </>
      )}

      {seoOpen && current && (
        <SeoModal
          page={current}
          setField={setField}
          onClose={() => setSeoOpen(false)}
          onSave={async () => {
            await save();
            window.alert("保存しました");
            setSeoOpen(false);
          }}
        />
      )}

      <div className="body">
        <main className={`canvas-area ${editing ? "" : "preview"}`}>
          <div className={`device-frame device-${device}`}>
            <SiteHeader
              siteName={site.site_name}
              pages={navPages}
              currentSlug={current?.slug}
              theme={theme}
              onNav={openPage}
            />
            <div
              className="page-canvas"
              style={{
                fontFamily: theme.font,
                background: theme.bg,
                "--site-primary": theme.primary,
                "--site-heading": theme.heading,
              }}
            >
              {!current && editing && (
                <div className="placeholder">
                  右の「ページ」から選ぶか ＋ で新規作成してください
                </div>
              )}
              <Frame>
                <Element is={Container} canvas padding={40} background="#ffffff">
                  <Heading text="ようこそ Craft Sites へ" level={1} />
                  <RichText html="<p>右のパーツやコンテンツブロックで自由にページを作りましょう。</p>" />
                </Element>
              </Frame>
            </div>
          </div>
        </main>

        {editing && (
          <aside className="right-panel">
            <div className="panel-tabs">
              {[
                ["insert", "挿入"],
                ["pages", "ページ"],
                ["theme", "テーマ"],
              ].map(([key, label]) => (
                <button
                  key={key}
                  className={!selectedId && rightTab === key ? "active" : ""}
                  onClick={() => selectTab(key)}
                >
                  {label}
                </button>
              ))}
            </div>

            <div className="panel-body">
              {selectedId ? (
                <SettingsPanel />
              ) : rightTab === "insert" ? (
                <>
                  <Toolbox />
                  <ContentBlocks />
                </>
              ) : rightTab === "pages" ? (
                <PagesPanel
                  pageList={pageList}
                  current={current}
                  onOpen={openPage}
                  onNew={newPage}
                  onRemove={remove}
                />
              ) : (
                <ThemePanel
                  siteName={site.site_name}
                  theme={theme}
                  onChangeName={(name) => saveSite({ site_name: name })}
                  onChangeTheme={(t) => saveSite({ theme: t })}
                />
              )}
            </div>
          </aside>
        )}
      </div>

      {!editing && (
        <div className="preview-devicebar">
          {[
            ["mobile", "fa-mobile-screen-button"],
            ["tablet", "fa-tablet-screen-button"],
            ["desktop", "fa-desktop"],
          ].map(([key, icon]) => (
            <button
              key={key}
              className={device === key ? "active" : ""}
              onClick={() => setDevice(key)}
            >
              <i className={`fa-solid ${icon}`} />
            </button>
          ))}
          <span className="dev-sep" />
          <button onClick={toggleMode} title="プレビューを終了">
            <i className="fa-solid fa-xmark" />
          </button>
        </div>
      )}
    </div>
  );
}

// 「ページ」タブの中身
function PagesPanel({ pageList, current, onOpen, onNew, onRemove }) {
  return (
    <div className="pages">
      <div className="pages-head">
        <h3>ページ</h3>
        <button className="add-page" onClick={onNew} title="ページを追加">
          <i className="fa-solid fa-plus" />
        </button>
      </div>
      <ul>
        {pageList.map((p) => (
          <li
            key={p.id}
            className={current && current.id === p.id ? "active" : ""}
            onClick={() => onOpen(p.slug)}
          >
            <span>{p.title}</span>
            <button className="del" onClick={(e) => onRemove(p.id, e)} title="削除">
              <i className="fa-solid fa-xmark" />
            </button>
          </li>
        ))}
        {pageList.length === 0 && <li className="empty">＋ でページを作成</li>}
      </ul>
    </div>
  );
}

// SEO / ページ設定モーダル
function SeoModal({ page, setField, onClose, onSave }) {
  const desc = page.meta_description ?? "";
  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-box" onClick={(e) => e.stopPropagation()}>
        <h2>
          <i className="fa-solid fa-gear" /> SEO / ページ設定
        </h2>

        <label>ページタイトル (&lt;title&gt;)</label>
        <input type="text" value={page.title} onChange={(e) => setField("title", e.target.value)} />

        <label>メタディスクリプション ({desc.length}/120 推奨)</label>
        <textarea
          rows={3}
          maxLength={200}
          value={desc}
          placeholder="検索結果に表示される説明文 (120字程度)"
          onChange={(e) => setField("meta_description", e.target.value)}
        />

        <label>OGP 画像 URL</label>
        <input
          type="text"
          value={page.og_image ?? ""}
          placeholder="https://..."
          onChange={(e) => setField("og_image", e.target.value)}
        />

        <label>言語 (&lt;html lang&gt;)</label>
        <select value={page.lang || "ja"} onChange={(e) => setField("lang", e.target.value)}>
          <option value="ja">日本語 (ja)</option>
          <option value="en">English (en)</option>
        </select>

        <div className="seo-links">
          <span>公開 URL:</span>
          <a href={api.publicPageUrl(page.slug)} target="_blank" rel="noreferrer">
            {api.publicPageUrl(page.slug)}
          </a>
          <a href={api.sitemapUrl()} target="_blank" rel="noreferrer">
            sitemap.xml
          </a>
        </div>

        <div className="modal-actions">
          <button onClick={onClose}>閉じる</button>
          <button className="primary" onClick={onSave}>
            適用して保存
          </button>
        </div>
      </div>
    </div>
  );
}
