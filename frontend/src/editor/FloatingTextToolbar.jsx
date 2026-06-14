import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useEditor } from "@craftjs/core";

const escapeHtml = (s) =>
  (s || "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const FONT_SIZES = [12, 14, 16, 18, 20, 24, 28, 32, 40];

// 選択中の要素の真上に出るフローティングツールバー。
// 要素タイプ(見出し / テキスト / リッチテキスト / ボタン / 画像)ごとに内容を出し分ける。
const exec = (cmd, value) => document.execCommand(cmd, false, value);
const COLORS = ["#202124", "#d93025", "#1a73e8", "#188038", "#e37400"];
const SUPPORTED = ["Heading", "Text", "RichText", "Button", "Image"];

export function FloatingTextToolbar() {
  const { selected, enabled, actions } = useEditor((state, query) => {
    const id = query.getEvent("selected").last();
    let selected = null;
    if (id && state.nodes[id]) {
      const node = state.nodes[id];
      selected = { id, name: node.data.name, dom: node.dom, props: node.data.props };
    }
    return { selected, enabled: state.options.enabled };
  });

  const [, force] = useState(0);
  useEffect(() => {
    const rerender = () => force((n) => n + 1);
    const area = document.querySelector(".canvas-area");
    area?.addEventListener("scroll", rerender);
    window.addEventListener("resize", rerender);
    return () => {
      area?.removeEventListener("scroll", rerender);
      window.removeEventListener("resize", rerender);
    };
  }, []);

  if (!enabled || !selected || !selected.dom || !SUPPORTED.includes(selected.name)) {
    return null;
  }
  const rect = selected.dom.getBoundingClientRect();
  const top = Math.max(rect.top - 48, 8);
  const left = Math.min(Math.max(rect.left, 8), window.innerWidth - 580);
  const setProp = (cb) => actions.setProp(selected.id, cb);
  const p = selected.props;

  return createPortal(
    <div className="floating-toolbar" style={{ position: "fixed", top, left }}>
      {selected.name === "RichText" && <RichTextTools props={p} setProp={setProp} />}
      {selected.name === "Heading" && <HeadingTools props={p} setProp={setProp} />}
      {selected.name === "Text" && <TextTools props={p} setProp={setProp} />}
      {selected.name === "Button" && <ButtonTools props={p} setProp={setProp} />}
      {selected.name === "Image" && <ImageTools setProp={setProp} />}
    </div>,
    document.body
  );
}

// 共通: 文字サイズ −/+、文字色、配置(textAlign)
function SizeStepper({ value, min, max, setProp }) {
  const step = (e, d) => {
    e.preventDefault();
    setProp((pr) => (pr.fontSize = Math.max(min, Math.min(max, (pr.fontSize || value) + d))));
  };
  return (
    <div className="ft-group">
      <button title="小さく" onMouseDown={(e) => step(e, -2)}>
        <i className="fa-solid fa-minus" />
      </button>
      <span className="ft-size">{value}</span>
      <button title="大きく" onMouseDown={(e) => step(e, 2)}>
        <i className="fa-solid fa-plus" />
      </button>
    </div>
  );
}

function ColorSwatches({ setProp }) {
  const pick = (e, c) => {
    e.preventDefault();
    setProp((pr) => (pr.color = c));
  };
  return (
    <div className="ft-group ft-colors">
      {COLORS.map((c) => (
        <button key={c} className="ft-swatch" style={{ background: c }} title="文字色" onMouseDown={(e) => pick(e, c)} />
      ))}
    </div>
  );
}

function AlignGroup({ setProp, prop }) {
  const set = (e, v) => {
    e.preventDefault();
    setProp((pr) => (pr[prop] = v));
  };
  return (
    <div className="ft-group">
      <button title="左寄せ" onMouseDown={(e) => set(e, "left")}><i className="fa-solid fa-align-left" /></button>
      <button title="中央" onMouseDown={(e) => set(e, "center")}><i className="fa-solid fa-align-center" /></button>
      <button title="右寄せ" onMouseDown={(e) => set(e, "right")}><i className="fa-solid fa-align-right" /></button>
    </div>
  );
}

// --- 見出し用 ---
function HeadingTools({ props, setProp }) {
  const lvl = (e, n) => {
    e.preventDefault();
    setProp((p) => (p.level = n));
  };
  return (
    <>
      <div className="ft-group">
        {[1, 2, 3].map((n) => (
          <button key={n} className={`ft-text ${props.level === n ? "ft-on" : ""}`} title={`見出し${n}`} onMouseDown={(e) => lvl(e, n)}>
            H{n}
          </button>
        ))}
      </div>
      <SizeStepper value={props.fontSize} min={16} max={64} setProp={setProp} />
      <ColorSwatches setProp={setProp} />
      <AlignGroup setProp={setProp} prop="textAlign" />
    </>
  );
}

// --- テキスト用 ---
function TextTools({ props, setProp }) {
  return (
    <>
      <SizeStepper value={props.fontSize} min={10} max={48} setProp={setProp} />
      <ColorSwatches setProp={setProp} />
      <AlignGroup setProp={setProp} prop="textAlign" />
    </>
  );
}

// --- リッチテキスト用 (Google Sites 風: ドロップダウン + リンクポップオーバー) ---
const PARA_STYLES = [
  { label: "標準テキスト", tag: "P" },
  { label: "見出し 1", tag: "H1" },
  { label: "見出し 2", tag: "H2" },
  { label: "見出し 3", tag: "H3" },
];

function RichTextTools({ props, setProp }) {
  const [menu, setMenu] = useState(null); // 'para'|'size'|'color'|'align'|'link'|null
  const [linkText, setLinkText] = useState("");
  const [linkUrl, setLinkUrl] = useState("");
  const savedRange = useRef(null);
  const savedEditable = useRef(null);

  // execCommand 実行(選択範囲保持のため mousedown で preventDefault、実行後メニューを閉じる)
  const cmd = (e, command, value) => {
    e.preventDefault();
    exec(command, value);
    setMenu(null);
  };
  const toggle = (e, m) => {
    e.preventDefault();
    setMenu(menu === m ? null : m);
  };

  // リンクポップオーバー
  const openLink = (e) => {
    e.preventDefault();
    const sel = window.getSelection();
    savedRange.current = sel && sel.rangeCount ? sel.getRangeAt(0).cloneRange() : null;
    // 編集領域 (.rich-text) を保存しておき、適用時にフォーカスを戻す
    let node = savedRange.current ? savedRange.current.startContainer : document.activeElement;
    while (node && node.nodeType !== 1) node = node.parentNode;
    savedEditable.current = node && node.closest ? node.closest(".rich-text") : null;
    setLinkText(savedRange.current ? savedRange.current.toString() : "");
    setLinkUrl("");
    setMenu(menu === "link" ? null : "link");
  };
  const applyLink = () => {
    const url = linkUrl.trim();
    if (!url) {
      setMenu(null);
      return;
    }
    if (savedEditable.current) savedEditable.current.focus();
    const sel = window.getSelection();
    if (savedRange.current) {
      sel.removeAllRanges();
      sel.addRange(savedRange.current);
    }
    const selectedText = savedRange.current ? savedRange.current.toString() : "";
    if (linkText && linkText !== selectedText) {
      exec("insertHTML", `<a href="${escapeHtml(url)}" target="_blank">${escapeHtml(linkText)}</a>`);
    } else if (selectedText) {
      exec("createLink", url);
    } else {
      exec("insertHTML", `<a href="${escapeHtml(url)}" target="_blank">${escapeHtml(linkText || url)}</a>`);
    }
    setMenu(null);
  };

  return (
    <>
      {/* 段落スタイル ドロップダウン */}
      <div className="ft-group ft-dd">
        <button className="ft-dd-trigger ft-wide" onMouseDown={(e) => toggle(e, "para")}>
          標準テキスト <i className="fa-solid fa-caret-down" />
        </button>
        {menu === "para" && (
          <div className="ft-menu">
            {PARA_STYLES.map((s) => (
              <button key={s.tag} onMouseDown={(e) => cmd(e, "formatBlock", s.tag)}>
                {s.label}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* フォントサイズ ドロップダウン (ブロック全体の基本サイズ) */}
      <div className="ft-group ft-dd">
        <button className="ft-dd-trigger" onMouseDown={(e) => toggle(e, "size")}>
          {props.fontSize} <i className="fa-solid fa-caret-down" />
        </button>
        {menu === "size" && (
          <div className="ft-menu ft-menu-size">
            {FONT_SIZES.map((s) => (
              <button
                key={s}
                onMouseDown={(e) => {
                  e.preventDefault();
                  setProp((p) => (p.fontSize = s));
                  setMenu(null);
                }}
              >
                {s}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* B / I / U + 色A */}
      <div className="ft-group">
        <button title="太字" onMouseDown={(e) => cmd(e, "bold")}><i className="fa-solid fa-bold" /></button>
        <button title="斜体" onMouseDown={(e) => cmd(e, "italic")}><i className="fa-solid fa-italic" /></button>
        <button title="下線" onMouseDown={(e) => cmd(e, "underline")}><i className="fa-solid fa-underline" /></button>
        <div className="ft-dd">
          <button className="ft-color-a" title="文字色" onMouseDown={(e) => toggle(e, "color")}>
            <span>A</span>
          </button>
          {menu === "color" && (
            <div className="ft-menu ft-menu-colors">
              {COLORS.map((c) => (
                <button key={c} className="ft-swatch" style={{ background: c }} onMouseDown={(e) => cmd(e, "foreColor", c)} />
              ))}
            </div>
          )}
        </div>
      </div>

      {/* リンク(ポップオーバー) */}
      <div className="ft-group ft-dd">
        <button title="リンク" onMouseDown={openLink}><i className="fa-solid fa-link" /></button>
        {menu === "link" && (
          <div className="ft-menu ft-link-pop" onMouseDown={(e) => e.stopPropagation()}>
            <label>テキスト</label>
            <input type="text" value={linkText} onChange={(e) => setLinkText(e.target.value)} />
            <label>リンク</label>
            <div className="ft-link-row">
              <input
                type="text"
                value={linkUrl}
                placeholder="https://..."
                autoFocus
                onChange={(e) => setLinkUrl(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && applyLink()}
              />
              <button className="ft-apply" onClick={applyLink}>適用</button>
            </div>
          </div>
        )}
      </div>

      {/* 配置 ドロップダウン */}
      <div className="ft-group ft-dd">
        <button className="ft-dd-trigger" title="配置" onMouseDown={(e) => toggle(e, "align")}>
          <i className="fa-solid fa-align-left" /> <i className="fa-solid fa-caret-down" />
        </button>
        {menu === "align" && (
          <div className="ft-menu ft-menu-align">
            <button title="左寄せ" onMouseDown={(e) => cmd(e, "justifyLeft")}><i className="fa-solid fa-align-left" /></button>
            <button title="中央" onMouseDown={(e) => cmd(e, "justifyCenter")}><i className="fa-solid fa-align-center" /></button>
            <button title="右寄せ" onMouseDown={(e) => cmd(e, "justifyRight")}><i className="fa-solid fa-align-right" /></button>
          </div>
        )}
      </div>

      {/* リスト */}
      <div className="ft-group">
        <button title="番号付き" onMouseDown={(e) => cmd(e, "insertOrderedList")}><i className="fa-solid fa-list-ol" /></button>
        <button title="箇条書き" onMouseDown={(e) => cmd(e, "insertUnorderedList")}><i className="fa-solid fa-list-ul" /></button>
      </div>
    </>
  );
}

// --- ボタン用 ---
function ButtonTools({ props, setProp }) {
  const md = (e, fn) => {
    e.preventDefault();
    fn();
  };
  return (
    <>
      <div className="ft-group">
        <button className={`ft-text ${props.variant === "solid" ? "ft-on" : ""}`} title="塗りつぶし" onMouseDown={(e) => md(e, () => setProp((p) => (p.variant = "solid")))}>塗り</button>
        <button className={`ft-text ${props.variant === "outline" ? "ft-on" : ""}`} title="アウトライン" onMouseDown={(e) => md(e, () => setProp((p) => (p.variant = "outline")))}>枠線</button>
      </div>
      <AlignGroup setProp={setProp} prop="align" />
      <div className="ft-group">
        <button title="リンク先" onMouseDown={(e) => md(e, () => { const u = window.prompt("リンク先 URL", props.href || ""); if (u !== null) setProp((p) => (p.href = u)); })}><i className="fa-solid fa-link" /> リンク</button>
      </div>
    </>
  );
}

// --- 画像用 ---
function ImageTools({ setProp }) {
  const md = (e, fn) => {
    e.preventDefault();
    fn();
  };
  return (
    <>
      <div className="ft-group">
        <button title="画像を置換" onMouseDown={(e) => md(e, () => { const u = window.prompt("画像 URL"); if (u) setProp((p) => (p.src = u)); })}><i className="fa-regular fa-image" /> 置換</button>
        <button title="代替テキスト" onMouseDown={(e) => md(e, () => { const a = window.prompt("代替テキスト (alt)"); if (a !== null) setProp((p) => (p.alt = a)); })}>alt</button>
      </div>
      <AlignGroup setProp={setProp} prop="align" />
    </>
  );
}
