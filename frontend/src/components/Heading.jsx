import { useNode, useEditor } from "@craftjs/core";

// 見出し。SEO のため見出しレベル (h1/h2/h3) を選べる。1 ページに h1 は 1 つが目安。
// 編集モードのときだけ直接編集できる。
export const Heading = ({ text, level, fontSize, color, textAlign, width }) => {
  const {
    connectors: { connect },
    actions: { setProp },
  } = useNode();
  const { enabled } = useEditor((state) => ({ enabled: state.options.enabled }));
  const Tag = `h${Math.min(Math.max(level || 2, 1), 3)}`;

  return (
    <div ref={connect} style={{ width: `${width}%`, maxWidth: "100%" }}>
      <Tag
        contentEditable={enabled}
        suppressContentEditableWarning
        onBlur={(e) => setProp((p) => (p.text = e.currentTarget.innerText))}
        style={{
          fontSize: `${fontSize}px`,
          color,
          textAlign,
          margin: "0 0 8px",
          fontWeight: 700,
          outline: "none",
          cursor: enabled ? "text" : "default",
        }}
      >
        {text}
      </Tag>
    </div>
  );
};

const HeadingSettings = () => {
  return (
    <p className="hint" style={{ marginTop: 0 }}>
      見出しレベル(H1〜H3)・サイズ・色・配置は、見出しの<b>上に出るツールバー</b>で
      編集できます。幅は左右のハンドルで調整できます。
    </p>
  );
};

Heading.craft = {
  displayName: "見出し",
  props: { text: "見出し", level: 2, fontSize: 32, color: "#202124", textAlign: "left", width: 100 },
  related: { settings: HeadingSettings },
};
