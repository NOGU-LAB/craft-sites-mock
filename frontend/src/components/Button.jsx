import { useNode } from "@craftjs/core";

// クリック可能なボタン。塗り/アウトラインのスタイル、リンク先を持つ。
// スタイル・リンクはフローティングツールバー、色等は設定パネルで編集する。
export const Button = ({ label, variant, background, color, href, align }) => {
  const {
    connectors: { connect },
  } = useNode();
  const isOutline = variant === "outline";
  return (
    <div style={{ textAlign: align || "left" }}>
      <a
        ref={connect}
        href={href || "#"}
        onClick={(e) => e.preventDefault()}
        style={{
          display: "inline-block",
          background: isOutline ? "transparent" : background,
          color: isOutline ? background : color,
          border: isOutline ? `2px solid ${background}` : "none",
          padding: "10px 22px",
          borderRadius: "6px",
          cursor: "pointer",
          fontSize: "15px",
          textDecoration: "none",
        }}
      >
        {label}
      </a>
    </div>
  );
};

const ButtonSettings = () => {
  const {
    label,
    background,
    color,
    href,
    actions: { setProp },
  } = useNode((node) => ({
    label: node.data.props.label,
    background: node.data.props.background,
    color: node.data.props.color,
    href: node.data.props.href,
  }));
  return (
    <>
      <p className="hint" style={{ marginTop: 0 }}>
        スタイル(塗り/枠線)・リンク・配置は上のツールバーで設定できます。
      </p>
      <label>ラベル</label>
      <input
        type="text"
        value={label}
        onChange={(e) => setProp((p) => (p.label = e.target.value))}
      />
      <label>リンク先</label>
      <input
        type="text"
        value={href}
        placeholder="https://..."
        onChange={(e) => setProp((p) => (p.href = e.target.value))}
      />
      <label>メイン色</label>
      <input
        type="color"
        value={background}
        onChange={(e) => setProp((p) => (p.background = e.target.value))}
      />
      <label>文字色 (塗りのとき)</label>
      <input
        type="color"
        value={color}
        onChange={(e) => setProp((p) => (p.color = e.target.value))}
      />
    </>
  );
};

Button.craft = {
  displayName: "ボタン",
  props: {
    label: "ボタン",
    variant: "solid",
    background: "#1a73e8",
    color: "#ffffff",
    href: "#",
    align: "left",
  },
  related: { settings: ButtonSettings },
};
