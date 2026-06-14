import { Editor } from "@craftjs/core";
import { Container } from "./components/Container.jsx";
import { Text } from "./components/Text.jsx";
import { Heading } from "./components/Heading.jsx";
import { Button } from "./components/Button.jsx";
import { Image } from "./components/Image.jsx";
import { RichText } from "./components/RichText.jsx";
import { Section } from "./components/Section.jsx";
import { Grid } from "./components/Grid.jsx";
import { Icon } from "./components/Icon.jsx";
import { Divider } from "./components/Divider.jsx";
import { YouTube, MapEmbed, HtmlEmbed } from "./components/embeds.jsx";
import { Card, Carousel, Accordion, Alert } from "./components/bootstrap.jsx";
import { Spacer, SocialLinks, TableOfContents } from "./components/extras.jsx";
import { RenderNode } from "./editor/RenderNode.jsx";
import { EditorShell } from "./EditorShell.jsx";

// resolver には、シリアライズ後の復元で使う全ユーザーコンポーネントを登録する。
// onRender で各ノードにホバー/選択ツールバー (移動ハンドル・削除) を付与する。
export default function App() {
  return (
    <Editor
      // ドロップ位置インジケーターを目立たせる (要素内の上下並べ替えが見やすくなる)
      indicator={{ success: "#1a73e8", error: "#d93025", thickness: 4 }}
      resolver={{
        Container,
        Text,
        Heading,
        Button,
        Image,
        RichText,
        Section,
        Grid,
        Icon,
        Divider,
        YouTube,
        MapEmbed,
        HtmlEmbed,
        Card,
        Carousel,
        Accordion,
        Alert,
        Spacer,
        SocialLinks,
        TableOfContents,
      }}
      onRender={RenderNode}
    >
      <EditorShell />
    </Editor>
  );
}
