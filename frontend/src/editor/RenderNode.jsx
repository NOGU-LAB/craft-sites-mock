import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { useNode, useEditor } from "@craftjs/core";
import { duplicateNode } from "./cloneNode.js";
import { ungroupNodes } from "./grouping.js";

// ルートノードの固定 ID。ルートには操作バーを出さない。
const ROOT_ID = "ROOT";

// 各ノードの描画をラップし、ホバー/選択時に要素の左に「移動・複製・削除」の
// クイックアクションバー(Google Sites 風)を表示する。Editor の onRender に渡す。
export const RenderNode = ({ render }) => {
  const { id } = useNode();
  const { actions, query, isActive } = useEditor((_, q) => ({
    isActive: q.getEvent("selected").contains(id),
  }));
  const {
    isHover,
    dom,
    connectors: { drag },
  } = useNode((node) => ({
    isHover: node.events.hovered,
    dom: node.dom,
  }));

  // 削除直後など、ノードが state から消えた瞬間の例外を避けて安全に評価する。
  const safe = (fn, fallback) => {
    try {
      return fn();
    } catch {
      return fallback;
    }
  };
  const exists = safe(() => !!query.node(id).get(), false);
  const canMove = exists && safe(() => query.node(id).isDraggable(), false);
  const canDelete = exists && safe(() => query.node(id).isDeletable(), false);
  // 子を持つコンテナはグループ解除できる
  const canUngroup =
    exists &&
    safe(() => {
      const n = query.node(id).get();
      return n.data.name === "Container" && n.data.nodes.length > 0 && !!n.data.parent;
    }, false);
  const isRoot = id === ROOT_ID;

  // 選択/ホバー時にアウトライン用クラスを付与する
  useEffect(() => {
    if (!dom) return undefined;
    if (isActive || isHover) dom.classList.add("component-selected");
    else dom.classList.remove("component-selected");
    return () => dom.classList.remove("component-selected");
  }, [dom, isActive, isHover]);

  // キャンバスのスクロール / ウィンドウリサイズで位置を再計算する
  const [, force] = useState(0);
  useEffect(() => {
    const rerender = () => force((n) => n + 1);
    const area = document.querySelector(".canvas-area");
    area?.addEventListener("scroll", rerender);
    window.addEventListener("resize", rerender);
    return () => {
      area?.removeEventListener("scroll", rerender);
      window.removeEventListener("resize", rerender);
    };
  }, []);

  const show = (isHover || isActive) && dom && !isRoot && exists;
  const rect = show ? dom.getBoundingClientRect() : null;

  return (
    <>
      {show &&
        createPortal(
          <div
            className="node-rail"
            style={{
              position: "fixed",
              top: Math.max(rect.top, 4),
              left: Math.max(rect.left - 34, 4),
            }}
          >
            {canMove && (
              <span className="rail-btn rail-move" ref={drag} title="ドラッグで移動">
                <i className="fa-solid fa-up-down-left-right" />
              </span>
            )}
            {canDelete && (
              <span
                className="rail-btn"
                title="複製"
                onMouseDown={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  duplicateNode(query, actions, id);
                }}
              >
                <i className="fa-solid fa-copy" />
              </span>
            )}
            {canUngroup && (
              <span
                className="rail-btn"
                title="グループ解除"
                onMouseDown={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  ungroupNodes(query, actions, id);
                }}
              >
                <i className="fa-solid fa-object-ungroup" />
              </span>
            )}
            {canDelete && (
              <span
                className="rail-btn rail-del"
                title="削除 (Delete)"
                onMouseDown={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  actions.delete(id);
                }}
              >
                <i className="fa-solid fa-trash" />
              </span>
            )}
          </div>,
          document.body
        )}
      {render}
    </>
  );
};
