import { useEffect, useRef } from "react";
import { useNode, useEditor } from "@craftjs/core";

// リッチテキスト。contentEditable を「非制御」で扱い、初期 HTML はマウント時に
// 一度だけ流し込む。以降は再レンダーで innerHTML を書き換えないので、入力中の
// カーソル飛びが起きない。prop へは input/blur 時に同期する。
export const RichText = ({ html, fontSize, color, lineHeight, width }) => {
  const {
    connectors: { connect },
    actions: { setProp },
  } = useNode();
  const { enabled } = useEditor((state) => ({ enabled: state.options.enabled }));
  const ref = useRef(null);

  // 初期 HTML をマウント時に 1 度だけ反映
  useEffect(() => {
    if (ref.current) ref.current.innerHTML = html || "";
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div ref={connect} style={{ width: `${width}%`, maxWidth: "100%" }}>
      <div
        ref={ref}
        className="rich-text"
        contentEditable={enabled}
        suppressContentEditableWarning
        onInput={(e) => setProp((p) => (p.html = e.currentTarget.innerHTML), 300)}
        onBlur={(e) => setProp((p) => (p.html = e.currentTarget.innerHTML))}
        style={{
          fontSize: `${fontSize}px`,
          color,
          lineHeight,
          outline: "none",
          cursor: enabled ? "text" : "default",
          minHeight: "1em",
        }}
      />
    </div>
  );
};

// 書式 (太字/見出し/リンク等) は FloatingTextToolbar に集約。
// ここ (右パネル) は基本スタイル (幅 / 文字サイズ / 行間 / 基本色) のみ扱う。
const RichTextSettings = () => {
  const {
    lineHeight,
    actions: { setProp },
    width,
  } = useNode((node) => ({
    lineHeight: node.data.props.lineHeight,
    width: node.data.props.width,
  }));

  return (
    <>
      <p className="hint" style={{ marginTop: 0 }}>
        文字サイズ・太字・見出し・色・リンク・配置・リストは、文字を選択すると
        <b>上に出るツールバー</b>で設定できます。
      </p>

      <label>幅 ({width}%)</label>
      <input
        type="range"
        min="10"
        max="100"
        value={width}
        onChange={(e) => setProp((p) => (p.width = parseInt(e.target.value, 10)))}
      />
      <label>行間 ({lineHeight})</label>
      <input
        type="range"
        min="1"
        max="2.4"
        step="0.1"
        value={lineHeight}
        onChange={(e) => setProp((p) => (p.lineHeight = parseFloat(e.target.value)))}
      />
    </>
  );
};

RichText.craft = {
  displayName: "リッチテキスト",
  props: {
    html: "<p>ここに文章を入力できます。選択して上の<b>ツールバー</b>で書式を変えましょう。</p>",
    fontSize: 16,
    color: "#202124",
    lineHeight: 1.6,
    width: 100,
  },
  related: { settings: RichTextSettings },
};
