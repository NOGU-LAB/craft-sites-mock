import { useNode } from "@craftjs/core";

// 画像。URL・幅 (%)・高さ (px, 0=自動)・配置・alt を編集する。
export const Image = ({ src, width, height, alt, align }) => {
  const {
    connectors: { connect },
  } = useNode();
  // 配置 (左/中/右) は margin auto で表現する
  const margin =
    align === "center" ? "0 auto" : align === "right" ? "0 0 0 auto" : "0";
  return (
    <img
      ref={connect}
      src={src}
      alt={alt}
      style={{
        width: `${width}%`,
        height: height ? `${height}px` : "auto",
        objectFit: height ? "cover" : "initial",
        display: "block",
        margin,
        borderRadius: "8px",
      }}
    />
  );
};

const ImageSettings = () => {
  const {
    src,
    width,
    height,
    alt,
    actions: { setProp },
  } = useNode((node) => ({
    src: node.data.props.src,
    width: node.data.props.width,
    height: node.data.props.height,
    alt: node.data.props.alt,
  }));
  return (
    <>
      <label>画像 URL</label>
      <input
        type="text"
        value={src}
        onChange={(e) => setProp((p) => (p.src = e.target.value))}
      />
      <label>代替テキスト alt (SEO)</label>
      <input
        type="text"
        value={alt}
        placeholder="画像の内容を説明"
        onChange={(e) => setProp((p) => (p.alt = e.target.value))}
      />
      <label>幅 ({width}%)</label>
      <input
        type="range"
        min="10"
        max="100"
        value={width}
        onChange={(e) => setProp((p) => (p.width = parseInt(e.target.value, 10)))}
      />
      <label>高さ ({height ? `${height}px` : "自動"})</label>
      <input
        type="range"
        min="0"
        max="600"
        step="10"
        value={height}
        onChange={(e) => setProp((p) => (p.height = parseInt(e.target.value, 10)))}
      />
    </>
  );
};

Image.craft = {
  displayName: "画像",
  props: { src: "https://picsum.photos/640/320", width: 100, height: 0, alt: "", align: "left" },
  related: { settings: ImageSettings },
};
