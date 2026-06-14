import { useNode, useEditor } from "@craftjs/core";

// ============ スペーサー ============
// 高さだけの透明な余白。Resizer の高さハンドルでも調整できる。
export const Spacer = ({ height }) => {
  const {
    connectors: { connect },
  } = useNode();
  return <div ref={connect} style={{ height: `${height}px`, width: "100%" }} />;
};

const SpacerSettings = () => {
  const {
    height,
    actions: { setProp },
  } = useNode((node) => ({ height: node.data.props.height }));
  return (
    <>
      <label>高さ ({height}px)</label>
      <input
        type="range"
        min="8"
        max="200"
        value={height}
        onChange={(e) => setProp((p) => (p.height = parseInt(e.target.value, 10)))}
      />
    </>
  );
};

Spacer.craft = {
  displayName: "スペーサー",
  props: { height: 40 },
  related: { settings: SpacerSettings },
};

// ============ ソーシャルリンク ============
const SOCIAL_PRESETS = [
  { key: "x", icon: "fa-brands fa-x-twitter" },
  { key: "facebook", icon: "fa-brands fa-facebook" },
  { key: "instagram", icon: "fa-brands fa-instagram" },
  { key: "youtube", icon: "fa-brands fa-youtube" },
  { key: "line", icon: "fa-brands fa-line" },
  { key: "github", icon: "fa-brands fa-github" },
];

export const SocialLinks = ({ items, size, color, align }) => {
  const {
    connectors: { connect },
  } = useNode();
  return (
    <div ref={connect} style={{ display: "flex", gap: "16px", justifyContent: align, width: "100%" }}>
      {items.map((it, i) => (
        <a key={i} href={it.url || "#"} onClick={(e) => e.preventDefault()} style={{ color }}>
          <i className={it.icon} style={{ fontSize: `${size}px` }} />
        </a>
      ))}
    </div>
  );
};

const SocialLinksSettings = () => {
  const {
    items,
    size,
    color,
    align,
    actions: { setProp },
  } = useNode((node) => ({
    items: node.data.props.items,
    size: node.data.props.size,
    color: node.data.props.color,
    align: node.data.props.align,
  }));
  return (
    <>
      <label>リンク</label>
      {items.map((it, i) => (
        <div key={i} className="list-row">
          <i className={it.icon} style={{ width: 20, textAlign: "center", color: "#5f6368" }} />
          <input
            type="text"
            value={it.url}
            placeholder="https://..."
            onChange={(e) => setProp((p) => (p.items[i].url = e.target.value))}
          />
          <button className="list-del" onClick={() => setProp((p) => p.items.splice(i, 1))}>×</button>
        </div>
      ))}
      <label>追加</label>
      <div className="icon-grid">
        {SOCIAL_PRESETS.map((s) => (
          <button
            key={s.key}
            className="icon-pick"
            title={s.key}
            onClick={() => setProp((p) => p.items.push({ icon: s.icon, url: "" }))}
          >
            <i className={s.icon} />
          </button>
        ))}
      </div>
      <label>アイコンサイズ ({size}px)</label>
      <input type="range" min="16" max="48" value={size} onChange={(e) => setProp((p) => (p.size = parseInt(e.target.value, 10)))} />
      <label>色</label>
      <input type="color" value={color} onChange={(e) => setProp((p) => (p.color = e.target.value))} />
      <label>配置</label>
      <select value={align} onChange={(e) => setProp((p) => (p.align = e.target.value))}>
        <option value="flex-start">左</option>
        <option value="center">中央</option>
        <option value="flex-end">右</option>
      </select>
    </>
  );
};

SocialLinks.craft = {
  displayName: "ソーシャルリンク",
  props: {
    items: [
      { icon: "fa-brands fa-x-twitter", url: "" },
      { icon: "fa-brands fa-instagram", url: "" },
      { icon: "fa-brands fa-youtube", url: "" },
    ],
    size: 28,
    color: "#3c4043",
    align: "flex-start",
  },
  related: { settings: SocialLinksSettings },
};

// ============ 目次 ============
// ページ内の見出し(Heading)をツリー順に自動収集して一覧表示する。
function collectHeadings(state) {
  const out = [];
  const walk = (id) => {
    const n = state.nodes[id];
    if (!n) return;
    if (n.data.name === "Heading") {
      out.push({ id, text: n.data.props.text, level: n.data.props.level || 2 });
    }
    (n.data.nodes || []).forEach(walk);
    Object.values(n.data.linkedNodes || {}).forEach(walk);
  };
  walk("ROOT");
  return out;
}

export const TableOfContents = ({ title }) => {
  const {
    connectors: { connect },
  } = useNode();
  const { headings } = useEditor((state) => ({ headings: collectHeadings(state) }));

  const jump = (id) => {
    const el = document.querySelector(`[data-toc="${id}"]`) || null;
    // Craft のノード dom は data 属性を持たないため、見出しテキストで近似スクロール
    if (el) el.scrollIntoView({ behavior: "smooth" });
  };

  return (
    <nav ref={connect} className="toc" style={{ width: "100%" }}>
      {title && <div className="toc-title">{title}</div>}
      <ul>
        {headings.length === 0 && <li className="toc-empty">見出しがありません</li>}
        {headings.map((h) => (
          <li key={h.id} className={`toc-l${h.level}`} onClick={() => jump(h.id)}>
            {h.text}
          </li>
        ))}
      </ul>
    </nav>
  );
};

const TableOfContentsSettings = () => {
  const {
    title,
    actions: { setProp },
  } = useNode((node) => ({ title: node.data.props.title }));
  return (
    <>
      <label>タイトル</label>
      <input type="text" value={title} onChange={(e) => setProp((p) => (p.title = e.target.value))} />
      <p className="hint">ページ内の見出しを自動で一覧にします。</p>
    </>
  );
};

TableOfContents.craft = {
  displayName: "目次",
  props: { title: "目次" },
  related: { settings: TableOfContentsSettings },
};
