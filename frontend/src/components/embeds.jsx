import { useNode } from "@craftjs/core";

// YouTube URL / ID から動画 ID を抽出する
const extractYoutubeId = (input) => {
  if (!input) return "";
  const m = input.match(/(?:youtu\.be\/|v=|embed\/)([\w-]{11})/);
  return m ? m[1] : input.trim();
};

// ============ YouTube 埋め込み ============
export const YouTube = ({ url, ratio }) => {
  const {
    connectors: { connect },
  } = useNode();
  const id = extractYoutubeId(url);
  return (
    <div ref={connect} style={{ width: "100%" }}>
      <div style={{ position: "relative", paddingBottom: `${ratio}%`, height: 0 }}>
        <iframe
          title="youtube"
          src={`https://www.youtube.com/embed/${id}`}
          style={{ position: "absolute", inset: 0, width: "100%", height: "100%", border: 0 }}
          allowFullScreen
        />
      </div>
    </div>
  );
};

const YouTubeSettings = () => {
  const {
    url,
    ratio,
    actions: { setProp },
  } = useNode((node) => ({ url: node.data.props.url, ratio: node.data.props.ratio }));
  return (
    <>
      <label>YouTube URL または動画 ID</label>
      <input
        type="text"
        value={url}
        onChange={(e) => setProp((p) => (p.url = e.target.value))}
      />
      <label>縦横比 ({ratio}% ／ 56.25=16:9)</label>
      <input
        type="range"
        min="40"
        max="100"
        value={ratio}
        onChange={(e) => setProp((p) => (p.ratio = parseInt(e.target.value, 10)))}
      />
    </>
  );
};

YouTube.craft = {
  displayName: "YouTube",
  props: { url: "https://www.youtube.com/watch?v=dQw4w9WgXcQ", ratio: 56 },
  related: { settings: YouTubeSettings },
};

// ============ Google Maps 埋め込み ============
export const MapEmbed = ({ query, height }) => {
  const {
    connectors: { connect },
  } = useNode();
  const src = `https://www.google.com/maps?q=${encodeURIComponent(query)}&output=embed`;
  return (
    <div ref={connect} style={{ width: "100%" }}>
      <iframe
        title="map"
        src={src}
        style={{ width: "100%", height: `${height}px`, border: 0, borderRadius: 8 }}
        loading="lazy"
      />
    </div>
  );
};

const MapSettings = () => {
  const {
    query,
    height,
    actions: { setProp },
  } = useNode((node) => ({ query: node.data.props.query, height: node.data.props.height }));
  return (
    <>
      <label>場所 (住所・地名・座標)</label>
      <input
        type="text"
        value={query}
        onChange={(e) => setProp((p) => (p.query = e.target.value))}
      />
      <label>高さ ({height}px)</label>
      <input
        type="range"
        min="200"
        max="600"
        value={height}
        onChange={(e) => setProp((p) => (p.height = parseInt(e.target.value, 10)))}
      />
    </>
  );
};

MapEmbed.craft = {
  displayName: "地図",
  props: { query: "東京駅", height: 320 },
  related: { settings: MapSettings },
};

// ============ 生 HTML / iframe 埋め込み ============
export const HtmlEmbed = ({ code }) => {
  const {
    connectors: { connect },
  } = useNode();
  return (
    <div ref={connect} style={{ width: "100%" }} dangerouslySetInnerHTML={{ __html: code }} />
  );
};

const HtmlEmbedSettings = () => {
  const {
    code,
    actions: { setProp },
  } = useNode((node) => ({ code: node.data.props.code }));
  return (
    <>
      <label>HTML / 埋め込みコード</label>
      <textarea
        rows={6}
        value={code}
        onChange={(e) => setProp((p) => (p.code = e.target.value))}
      />
      <p className="hint">iframe や script タグもそのまま貼り付け可能です。</p>
    </>
  );
};

HtmlEmbed.craft = {
  displayName: "HTML埋め込み",
  props: {
    code: '<div style="padding:24px;background:#e8f0fe;border-radius:8px;text-align:center;">ここに HTML を貼り付け</div>',
  },
  related: { settings: HtmlEmbedSettings },
};
