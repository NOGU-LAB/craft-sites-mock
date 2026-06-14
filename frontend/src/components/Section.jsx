import { useNode, Element } from "@craftjs/core";
import { Container } from "./Container.jsx";

// 全幅セクション (Google Sites のセクションバンド相当)。
// 背景色 or 背景画像を全幅に敷き、内側は最大幅で中央寄せした canvas にする。
export const Section = ({ background, backgroundImage, overlay, paddingY, maxWidth }) => {
  const {
    connectors: { connect },
  } = useNode();

  const bg = backgroundImage
    ? `linear-gradient(rgba(0,0,0,${overlay}), rgba(0,0,0,${overlay})), url(${backgroundImage}) center/cover no-repeat`
    : background;

  return (
    <section
      ref={connect}
      style={{
        background: bg,
        paddingTop: `${paddingY}px`,
        paddingBottom: `${paddingY}px`,
        width: "100%",
      }}
    >
      <div style={{ maxWidth: `${maxWidth}px`, margin: "0 auto", padding: "0 16px" }}>
        <Element id="section-body" canvas is={Container} padding={0} background="transparent" />
      </div>
    </section>
  );
};

const SectionSettings = () => {
  const {
    background,
    backgroundImage,
    overlay,
    paddingY,
    maxWidth,
    actions: { setProp },
  } = useNode((node) => ({
    background: node.data.props.background,
    backgroundImage: node.data.props.backgroundImage,
    overlay: node.data.props.overlay,
    paddingY: node.data.props.paddingY,
    maxWidth: node.data.props.maxWidth,
  }));
  return (
    <>
      <label>背景色</label>
      <input
        type="color"
        value={background}
        onChange={(e) => setProp((p) => (p.background = e.target.value))}
      />
      <label>背景画像 URL (空で無効)</label>
      <input
        type="text"
        value={backgroundImage}
        placeholder="https://..."
        onChange={(e) => setProp((p) => (p.backgroundImage = e.target.value))}
      />
      <label>暗幕の濃さ ({overlay})</label>
      <input
        type="range"
        min="0"
        max="0.8"
        step="0.05"
        value={overlay}
        onChange={(e) => setProp((p) => (p.overlay = parseFloat(e.target.value)))}
      />
      <label>上下余白 ({paddingY}px)</label>
      <input
        type="range"
        min="0"
        max="160"
        value={paddingY}
        onChange={(e) => setProp((p) => (p.paddingY = parseInt(e.target.value, 10)))}
      />
      <label>内側の最大幅 ({maxWidth}px)</label>
      <input
        type="range"
        min="600"
        max="1200"
        step="20"
        value={maxWidth}
        onChange={(e) => setProp((p) => (p.maxWidth = parseInt(e.target.value, 10)))}
      />
    </>
  );
};

Section.craft = {
  displayName: "セクション",
  props: {
    background: "#f8f9fa",
    backgroundImage: "",
    overlay: 0.3,
    paddingY: 64,
    maxWidth: 960,
  },
  related: { settings: SectionSettings },
};
