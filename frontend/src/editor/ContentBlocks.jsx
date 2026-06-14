import { useEditor, Element } from "@craftjs/core";
import { Container } from "../components/Container.jsx";
import { Heading } from "../components/Heading.jsx";
import { Text } from "../components/Text.jsx";
import { Button } from "../components/Button.jsx";
import { Image } from "../components/Image.jsx";
import { RichText } from "../components/RichText.jsx";

// プリセットのセクションレイアウト (Google Sites の「コンテンツブロック」相当)。
// クリックでキャンバス末尾に挿入する。各ブロックは Container をルートにした
// 単一カラム構成にして、linked node を使わず確実に挿入できるようにしている。
const BLOCKS = [
  {
    key: "hero",
    label: "ヒーロー",
    icon: "fa-solid fa-star",
    element: (
      <Element canvas is={Container} background="#f1f6ff" padding={56}>
        <Heading text="魅力的なキャッチコピー" level={1} textAlign="center" fontSize={44} />
        <RichText html="<p style='text-align:center'>サービスや製品の概要をここで簡潔に伝えましょう。</p>" fontSize={18} />
        <Button label="今すぐ始める" />
      </Element>
    ),
  },
  {
    key: "heading-text",
    label: "見出し + 本文",
    icon: "fa-solid fa-align-left",
    element: (
      <Element canvas is={Container} background="#ffffff" padding={32}>
        <Heading text="セクション見出し" level={2} fontSize={30} />
        <RichText html="<p>ここに本文を入力します。<b>太字</b>やリンクなども使えます。</p>" />
      </Element>
    ),
  },
  {
    key: "image-text",
    label: "画像 + テキスト",
    icon: "fa-regular fa-image",
    element: (
      <Element canvas is={Container} background="#ffffff" padding={24}>
        <Image src="https://picsum.photos/900/360" width={100} alt="" />
        <Heading text="画像の見出し" level={2} fontSize={26} />
        <RichText html="<p>画像に添える説明文をここに入力します。</p>" />
      </Element>
    ),
  },
  {
    key: "cta",
    label: "CTA (行動喚起)",
    icon: "fa-solid fa-bullhorn",
    element: (
      <Element canvas is={Container} background="#202124" padding={48}>
        <Heading text="お問い合わせはこちら" level={2} color="#ffffff" textAlign="center" fontSize={30} />
        <RichText html="<p style='text-align:center'>まずはお気軽にご相談ください。</p>" color="#e8eaed" />
        <Button label="お問い合わせ" />
      </Element>
    ),
  },
  {
    key: "rich",
    label: "リッチテキスト",
    icon: "fa-solid fa-pen-nib",
    element: (
      <Element canvas is={Container} background="#ffffff" padding={32}>
        <RichText html="<h2>記事タイトル</h2><p>長文コンテンツ向けのブロックです。見出し・箇条書き・リンクを組み合わせて自由に編集できます。</p><ul><li>ポイント 1</li><li>ポイント 2</li></ul>" />
      </Element>
    ),
  },
  {
    key: "cols2",
    label: "2カラム",
    icon: "fa-solid fa-table-columns",
    element: (
      <Element canvas is={Container} background="#ffffff" padding={16} direction="row" gap={24}>
        <Element canvas is={Container} background="#fafafa" padding={16} width={47}>
          <Heading text="左カラム" level={3} fontSize={22} width={100} />
          <RichText html="<p>ここに内容を入力します。</p>" width={100} />
        </Element>
        <Element canvas is={Container} background="#fafafa" padding={16} width={47}>
          <Heading text="右カラム" level={3} fontSize={22} width={100} />
          <RichText html="<p>ここに内容を入力します。</p>" width={100} />
        </Element>
      </Element>
    ),
  },
  {
    key: "cols3",
    label: "3カラム",
    icon: "fa-solid fa-grip",
    element: (
      <Element canvas is={Container} background="#ffffff" padding={16} direction="row" gap={16}>
        <Element canvas is={Container} background="#fafafa" padding={16} width={30}>
          <Heading text="特徴 1" level={3} fontSize={20} width={100} />
          <RichText html="<p>説明文</p>" width={100} />
        </Element>
        <Element canvas is={Container} background="#fafafa" padding={16} width={30}>
          <Heading text="特徴 2" level={3} fontSize={20} width={100} />
          <RichText html="<p>説明文</p>" width={100} />
        </Element>
        <Element canvas is={Container} background="#fafafa" padding={16} width={30}>
          <Heading text="特徴 3" level={3} fontSize={20} width={100} />
          <RichText html="<p>説明文</p>" width={100} />
        </Element>
      </Element>
    ),
  },
];

export function ContentBlocks() {
  const { query, actions } = useEditor();

  function insert(element) {
    const tree = query.parseReactElement(element).toNodeTree();
    // 選択中の canvas があればそこへ、なければ ROOT 末尾へ追加
    const selectedId = query.getEvent("selected").last();
    let parentId = "ROOT";
    if (selectedId) {
      try {
        const node = query.node(selectedId).get();
        parentId = node.data.isCanvas ? selectedId : node.data.parent || "ROOT";
      } catch {
        parentId = "ROOT";
      }
    }
    actions.addNodeTree(tree, parentId);
  }

  return (
    <div className="content-blocks">
      <h3>コンテンツブロック</h3>
      <div className="block-grid">
        {BLOCKS.map((b) => (
          <button key={b.key} className="block-card" onClick={() => insert(b.element)}>
            <i className={b.icon} />
            <span>{b.label}</span>
          </button>
        ))}
      </div>
      <p className="hint">クリックでページ末尾に追加</p>
    </div>
  );
}
