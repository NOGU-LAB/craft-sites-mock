import { useNode } from "@craftjs/core";

// アイコンピッカーに並べる Font Awesome のよく使うクラス
const ICON_CHOICES = [
  "fa-solid fa-house",
  "fa-solid fa-star",
  "fa-solid fa-heart",
  "fa-solid fa-check",
  "fa-solid fa-circle-info",
  "fa-solid fa-envelope",
  "fa-solid fa-phone",
  "fa-solid fa-location-dot",
  "fa-solid fa-calendar",
  "fa-solid fa-clock",
  "fa-solid fa-gear",
  "fa-solid fa-user",
  "fa-solid fa-cart-shopping",
  "fa-solid fa-magnifying-glass",
  "fa-solid fa-bolt",
  "fa-solid fa-rocket",
  "fa-solid fa-thumbs-up",
  "fa-solid fa-camera",
  "fa-brands fa-x-twitter",
  "fa-brands fa-facebook",
  "fa-brands fa-instagram",
  "fa-brands fa-youtube",
  "fa-brands fa-github",
  "fa-brands fa-line",
];

// Font Awesome アイコン。クラス名・サイズ・色を編集できる。
export const Icon = ({ icon, size, color }) => {
  const {
    connectors: { connect },
  } = useNode();
  return (
    <span ref={connect} style={{ display: "inline-block" }}>
      <i className={icon} style={{ fontSize: `${size}px`, color }} />
    </span>
  );
};

const IconSettings = () => {
  const {
    icon,
    size,
    color,
    actions: { setProp },
  } = useNode((node) => ({
    icon: node.data.props.icon,
    size: node.data.props.size,
    color: node.data.props.color,
  }));
  return (
    <>
      <label>アイコンを選択</label>
      <div className="icon-grid">
        {ICON_CHOICES.map((c) => (
          <button
            key={c}
            className={`icon-pick ${c === icon ? "active" : ""}`}
            title={c}
            onClick={() => setProp((p) => (p.icon = c))}
          >
            <i className={c} />
          </button>
        ))}
      </div>
      <label>クラス名 (直接指定も可)</label>
      <input
        type="text"
        value={icon}
        onChange={(e) => setProp((p) => (p.icon = e.target.value))}
      />
      <label>サイズ ({size}px)</label>
      <input
        type="range"
        min="12"
        max="96"
        value={size}
        onChange={(e) => setProp((p) => (p.size = parseInt(e.target.value, 10)))}
      />
      <label>色</label>
      <input
        type="color"
        value={color}
        onChange={(e) => setProp((p) => (p.color = e.target.value))}
      />
    </>
  );
};

Icon.craft = {
  displayName: "アイコン",
  props: { icon: "fa-solid fa-star", size: 40, color: "#1a73e8" },
  related: { settings: IconSettings },
};
