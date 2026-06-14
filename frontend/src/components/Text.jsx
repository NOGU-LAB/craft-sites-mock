import { useNode, useEditor } from "@craftjs/core";

// 段落テキスト。編集モードのときだけ contentEditable で直接編集できる。
// 入力中の再レンダリングによるカーソル飛びを避けるため、確定 (onBlur) 時に
// だけ setProp する。
export const Text = ({ text, fontSize, color, textAlign, width }) => {
  const {
    connectors: { connect },
    actions: { setProp },
  } = useNode();
  const { enabled } = useEditor((state) => ({ enabled: state.options.enabled }));

  return (
    <div ref={connect} style={{ width: `${width}%`, maxWidth: "100%" }}>
      <p
        contentEditable={enabled}
        suppressContentEditableWarning
        onBlur={(e) => setProp((p) => (p.text = e.currentTarget.innerText))}
        style={{
          fontSize: `${fontSize}px`,
          color,
          textAlign,
          margin: 0,
          outline: "none",
          cursor: enabled ? "text" : "default",
        }}
      >
        {text}
      </p>
    </div>
  );
};

const TextSettings = () => {
  return (
    <p className="hint" style={{ marginTop: 0 }}>
      文字サイズ・色・配置は、テキストの<b>上に出るツールバー</b>で編集できます。
      幅は左右のハンドルで調整できます。
    </p>
  );
};

Text.craft = {
  displayName: "テキスト",
  props: { text: "テキストを入力", fontSize: 16, color: "#333333", textAlign: "left", width: 100 },
  related: { settings: TextSettings },
};
