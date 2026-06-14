import { useNode } from "@craftjs/core";

// 子要素をドロップできるコンテナ。Element canvas として使う。
// direction="row" にすると子要素を横並び(flex)に配置でき、各子の幅(%)と
// 組み合わせて Google Sites のような横並びレイアウトを作れる。
export const Container = ({ background, padding, direction, gap, width, children }) => {
  const {
    connectors: { connect },
  } = useNode();
  const layout =
    direction === "row"
      ? { display: "flex", flexWrap: "wrap", gap: `${gap}px`, alignItems: "flex-start" }
      : {};
  return (
    <div
      ref={connect}
      style={{
        background,
        padding: `${padding}px`,
        minHeight: "60px",
        width: `${width}%`,
        ...layout,
      }}
    >
      {children}
    </div>
  );
};

// 右側の設定パネルに表示する編集 UI
const ContainerSettings = () => {
  const {
    background,
    padding,
    direction,
    gap,
    actions: { setProp },
  } = useNode((node) => ({
    background: node.data.props.background,
    padding: node.data.props.padding,
    direction: node.data.props.direction,
    gap: node.data.props.gap,
  }));
  return (
    <>
      <label>並び方</label>
      <select
        value={direction}
        onChange={(e) => setProp((p) => (p.direction = e.target.value))}
      >
        <option value="column">縦並び</option>
        <option value="row">横並び (子の幅で調整)</option>
      </select>
      {direction === "row" && (
        <>
          <label>要素の間隔 ({gap}px)</label>
          <input
            type="range"
            min="0"
            max="48"
            value={gap}
            onChange={(e) => setProp((p) => (p.gap = parseInt(e.target.value, 10)))}
          />
        </>
      )}
      <label>背景色</label>
      <input
        type="color"
        value={background}
        onChange={(e) => setProp((p) => (p.background = e.target.value))}
      />
      <label>余白 ({padding}px)</label>
      <input
        type="range"
        min="0"
        max="80"
        value={padding}
        onChange={(e) => setProp((p) => (p.padding = parseInt(e.target.value, 10)))}
      />
    </>
  );
};

Container.craft = {
  displayName: "コンテナ",
  props: { background: "#ffffff", padding: 20, direction: "column", gap: 16, width: 100 },
  related: { settings: ContainerSettings },
};
