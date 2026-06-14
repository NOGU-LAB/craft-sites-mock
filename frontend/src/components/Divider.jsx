import { useNode } from "@craftjs/core";

// 区切り線 / スペーサー。線の太さを 0 にすれば余白だけのスペーサーになる。
export const Divider = ({ thickness, color, marginY }) => {
  const {
    connectors: { connect },
  } = useNode();
  return (
    <div ref={connect} style={{ padding: `${marginY}px 0` }}>
      <hr
        style={{
          border: "none",
          borderTop: `${thickness}px solid ${color}`,
          margin: 0,
          opacity: 1,
        }}
      />
    </div>
  );
};

const DividerSettings = () => {
  const {
    thickness,
    color,
    marginY,
    actions: { setProp },
  } = useNode((node) => ({
    thickness: node.data.props.thickness,
    color: node.data.props.color,
    marginY: node.data.props.marginY,
  }));
  return (
    <>
      <label>線の太さ ({thickness}px ／ 0=スペーサー)</label>
      <input
        type="range"
        min="0"
        max="10"
        value={thickness}
        onChange={(e) => setProp((p) => (p.thickness = parseInt(e.target.value, 10)))}
      />
      <label>色</label>
      <input
        type="color"
        value={color}
        onChange={(e) => setProp((p) => (p.color = e.target.value))}
      />
      <label>上下余白 ({marginY}px)</label>
      <input
        type="range"
        min="0"
        max="80"
        value={marginY}
        onChange={(e) => setProp((p) => (p.marginY = parseInt(e.target.value, 10)))}
      />
    </>
  );
};

Divider.craft = {
  displayName: "区切り線",
  props: { thickness: 1, color: "#dadce0", marginY: 16 },
  related: { settings: DividerSettings },
};
