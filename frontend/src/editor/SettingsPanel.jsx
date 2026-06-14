import React from "react";
import { useEditor } from "@craftjs/core";

// 選択中の要素に紐づく設定 UI (related.settings) を表示するパネル。
export function SettingsPanel() {
  const { selected, actions } = useEditor((state, query) => {
    const currentNodeId = query.getEvent("selected").last();
    let selected;
    if (currentNodeId) {
      const node = state.nodes[currentNodeId];
      selected = {
        id: currentNodeId,
        name: node.data.displayName || node.data.name,
        settings: node.related && node.related.settings,
        isDeletable: query.node(currentNodeId).isDeletable(),
      };
    }
    return { selected };
  });

  if (!selected) {
    return (
      <div className="settings">
        <h3>設定</h3>
        <p className="hint">要素をクリックすると編集できます</p>
      </div>
    );
  }

  return (
    <div className="settings">
      <h3>設定</h3>
      <div className="selected-name">{selected.name}</div>
      {selected.settings && React.createElement(selected.settings)}
      {selected.isDeletable && (
        <button className="delete-btn" onClick={() => actions.delete(selected.id)}>
          <i className="fa-solid fa-trash-can" /> この要素を削除
        </button>
      )}
    </div>
  );
}
