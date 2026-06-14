import {
  Card as BsCard,
  Carousel as BsCarousel,
  Accordion as BsAccordion,
  Alert as BsAlert,
  Button as BsButton,
} from "react-bootstrap";
import { useNode } from "@craftjs/core";

// Bootstrap の色バリアント
const VARIANTS = ["primary", "secondary", "success", "danger", "warning", "info", "dark"];

// ============ カード ============
export const Card = ({ image, title, text, buttonLabel, buttonHref }) => {
  const {
    connectors: { connect },
  } = useNode();
  return (
    <div ref={connect} style={{ maxWidth: 360 }}>
      <BsCard>
        {image && <BsCard.Img variant="top" src={image} />}
        <BsCard.Body>
          <BsCard.Title>{title}</BsCard.Title>
          <BsCard.Text>{text}</BsCard.Text>
          {buttonLabel && (
            <BsButton variant="primary" href={buttonHref}>
              {buttonLabel}
            </BsButton>
          )}
        </BsCard.Body>
      </BsCard>
    </div>
  );
};

const CardSettings = () => {
  const {
    props,
    actions: { setProp },
  } = useNode((node) => ({ props: node.data.props }));
  const field = (key, label, type = "text") => (
    <>
      <label>{label}</label>
      <input
        type={type}
        value={props[key]}
        onChange={(e) => setProp((p) => (p[key] = e.target.value))}
      />
    </>
  );
  return (
    <>
      {field("image", "画像 URL")}
      {field("title", "タイトル")}
      {field("text", "本文")}
      {field("buttonLabel", "ボタン文言 (空で非表示)")}
      {field("buttonHref", "ボタンリンク")}
    </>
  );
};

Card.craft = {
  displayName: "カード",
  props: {
    image: "https://picsum.photos/360/200",
    title: "カードタイトル",
    text: "カードの説明文がここに入ります。",
    buttonLabel: "詳しく見る",
    buttonHref: "#",
  },
  related: { settings: CardSettings },
};

// ============ カルーセル ============
export const Carousel = ({ images }) => {
  const {
    connectors: { connect },
  } = useNode();
  return (
    <div ref={connect} style={{ width: "100%" }}>
      <BsCarousel>
        {images.map((src, i) => (
          <BsCarousel.Item key={i}>
            <img
              src={src}
              alt={`slide-${i}`}
              style={{ width: "100%", height: 320, objectFit: "cover" }}
            />
          </BsCarousel.Item>
        ))}
      </BsCarousel>
    </div>
  );
};

const CarouselSettings = () => {
  const {
    images,
    actions: { setProp },
  } = useNode((node) => ({ images: node.data.props.images }));
  return (
    <>
      <label>スライド画像 URL</label>
      {images.map((src, i) => (
        <div key={i} className="list-row">
          <input
            type="text"
            value={src}
            onChange={(e) => setProp((p) => (p.images[i] = e.target.value))}
          />
          <button
            className="list-del"
            onClick={() => setProp((p) => p.images.splice(i, 1))}
          >
            ×
          </button>
        </div>
      ))}
      <button
        className="list-add"
        onClick={() => setProp((p) => p.images.push("https://picsum.photos/800/320"))}
      >
        ＋ スライド追加
      </button>
    </>
  );
};

Carousel.craft = {
  displayName: "カルーセル",
  props: {
    images: [
      "https://picsum.photos/id/1018/800/320",
      "https://picsum.photos/id/1015/800/320",
      "https://picsum.photos/id/1016/800/320",
    ],
  },
  related: { settings: CarouselSettings },
};

// ============ アコーディオン ============
export const Accordion = ({ items }) => {
  const {
    connectors: { connect },
  } = useNode();
  return (
    <div ref={connect} style={{ width: "100%" }}>
      <BsAccordion>
        {items.map((it, i) => (
          <BsAccordion.Item eventKey={String(i)} key={i}>
            <BsAccordion.Header>{it.title}</BsAccordion.Header>
            <BsAccordion.Body>{it.body}</BsAccordion.Body>
          </BsAccordion.Item>
        ))}
      </BsAccordion>
    </div>
  );
};

const AccordionSettings = () => {
  const {
    items,
    actions: { setProp },
  } = useNode((node) => ({ items: node.data.props.items }));
  return (
    <>
      <label>開閉項目</label>
      {items.map((it, i) => (
        <div key={i} className="list-card">
          <input
            type="text"
            placeholder="見出し"
            value={it.title}
            onChange={(e) => setProp((p) => (p.items[i].title = e.target.value))}
          />
          <textarea
            rows={2}
            placeholder="本文"
            value={it.body}
            onChange={(e) => setProp((p) => (p.items[i].body = e.target.value))}
          />
          <button className="list-del" onClick={() => setProp((p) => p.items.splice(i, 1))}>
            この項目を削除
          </button>
        </div>
      ))}
      <button
        className="list-add"
        onClick={() => setProp((p) => p.items.push({ title: "新しい見出し", body: "本文" }))}
      >
        ＋ 項目追加
      </button>
    </>
  );
};

Accordion.craft = {
  displayName: "アコーディオン",
  props: {
    items: [
      { title: "よくある質問 1", body: "回答がここに入ります。" },
      { title: "よくある質問 2", body: "回答がここに入ります。" },
    ],
  },
  related: { settings: AccordionSettings },
};

// ============ アラート ============
export const Alert = ({ variant, text }) => {
  const {
    connectors: { connect },
  } = useNode();
  return (
    <div ref={connect} style={{ width: "100%" }}>
      <BsAlert variant={variant} className="mb-0">
        {text}
      </BsAlert>
    </div>
  );
};

const AlertSettings = () => {
  const {
    variant,
    text,
    actions: { setProp },
  } = useNode((node) => ({ variant: node.data.props.variant, text: node.data.props.text }));
  return (
    <>
      <label>種類</label>
      <select value={variant} onChange={(e) => setProp((p) => (p.variant = e.target.value))}>
        {VARIANTS.map((v) => (
          <option key={v} value={v}>
            {v}
          </option>
        ))}
      </select>
      <label>メッセージ</label>
      <textarea
        rows={2}
        value={text}
        onChange={(e) => setProp((p) => (p.text = e.target.value))}
      />
    </>
  );
};

Alert.craft = {
  displayName: "アラート",
  props: { variant: "info", text: "お知らせメッセージをここに表示します。" },
  related: { settings: AlertSettings },
};
