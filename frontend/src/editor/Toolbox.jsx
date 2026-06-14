import { useEditor, Element } from "@craftjs/core";
import { Container } from "../components/Container.jsx";
import { Text } from "../components/Text.jsx";
import { Heading } from "../components/Heading.jsx";
import { Button } from "../components/Button.jsx";
import { Image } from "../components/Image.jsx";
import { RichText } from "../components/RichText.jsx";
import { Section } from "../components/Section.jsx";
import { Grid } from "../components/Grid.jsx";
import { Icon } from "../components/Icon.jsx";
import { Divider } from "../components/Divider.jsx";
import { YouTube, MapEmbed, HtmlEmbed } from "../components/embeds.jsx";
import { Card, Carousel, Accordion, Alert } from "../components/bootstrap.jsx";
import { Spacer, SocialLinks, TableOfContents } from "../components/extras.jsx";

// 1 つのドラッグ可能なパーツ行。Font Awesome アイコン + ラベルで構成。
function Tool({ icon, label, element }) {
  const { connectors } = useEditor();
  return (
    <div className="tool" ref={(ref) => connectors.create(ref, element)}>
      <i className={icon} />
      <span>{label}</span>
    </div>
  );
}

// ドラッグでキャンバスに配置するパーツのパレット (カテゴリ分け)。
export function Toolbox() {
  return (
    <div className="toolbox">
      <h3>レイアウト</h3>
      <Tool icon="fa-solid fa-window-maximize" label="セクション" element={<Element canvas is={Section} />} />
      <Tool icon="fa-regular fa-square" label="コンテナ" element={<Element canvas is={Container} padding={20} background="#f5f5f5" />} />
      <Tool icon="fa-solid fa-table-columns" label="グリッド" element={<Grid />} />
      <Tool icon="fa-solid fa-minus" label="区切り線" element={<Divider />} />
      <Tool icon="fa-solid fa-arrows-up-down" label="スペーサー" element={<Spacer />} />

      <h3>基本</h3>
      <Tool icon="fa-solid fa-list" label="目次" element={<TableOfContents />} />
      <Tool icon="fa-solid fa-heading" label="見出し" element={<Heading text="見出し" />} />
      <Tool icon="fa-solid fa-align-left" label="テキスト" element={<RichText />} />
      <Tool icon="fa-solid fa-hand-pointer" label="ボタン" element={<Button label="ボタン" />} />
      <Tool icon="fa-solid fa-icons" label="アイコン" element={<Icon />} />

      <h3>メディア</h3>
      <Tool icon="fa-regular fa-image" label="画像" element={<Image />} />
      <Tool icon="fa-brands fa-youtube" label="YouTube" element={<YouTube />} />
      <Tool icon="fa-solid fa-map-location-dot" label="地図" element={<MapEmbed />} />
      <Tool icon="fa-regular fa-images" label="カルーセル" element={<Carousel />} />

      <h3>部品</h3>
      <Tool icon="fa-regular fa-credit-card" label="カード" element={<Card />} />
      <Tool icon="fa-solid fa-bars-staggered" label="アコーディオン" element={<Accordion />} />
      <Tool icon="fa-solid fa-circle-exclamation" label="アラート" element={<Alert />} />
      <Tool icon="fa-solid fa-share-nodes" label="ソーシャルリンク" element={<SocialLinks />} />
      <Tool icon="fa-solid fa-code" label="HTML埋め込み" element={<HtmlEmbed />} />

      <p className="hint">ドラッグしてキャンバスに配置</p>
    </div>
  );
}
