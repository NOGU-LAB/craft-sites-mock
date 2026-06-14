import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { useEditor } from "@craftjs/core";

// 選択中の要素にリサイズハンドルを出す。
// width(%) を持つ要素 → 左右ハンドル / height(px) を持つ要素 → 下ハンドル。
// 両方持つ要素(画像)は右下に縦横同時ハンドルも出す。
const MIN_WIDTH = 10;
const MAX_WIDTH = 100;
const MIN_HEIGHT = 40;

// グリッド分割の幅(%)。近づいたら吸着させる(Google Sites のスナップ風)。
const SNAP_POINTS = [25, 33, 50, 66, 75, 100];
const SNAP_THRESHOLD = 4;
function snapWidth(pct) {
  for (const sp of SNAP_POINTS) {
    if (Math.abs(pct - sp) <= SNAP_THRESHOLD) return sp;
  }
  return pct;
}

export function Resizer() {
  const { selected, enabled, actions } = useEditor((state, query) => {
    const id = query.getEvent("selected").last();
    let selected = null;
    if (id && state.nodes[id]) {
      const node = state.nodes[id];
      const props = node.data.props;
      selected = {
        id,
        dom: node.dom,
        hasWidth: Object.prototype.hasOwnProperty.call(props, "width"),
        hasHeight: Object.prototype.hasOwnProperty.call(props, "height"),
      };
    }
    return { selected, enabled: state.options.enabled };
  });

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

  if (!enabled || !selected || !selected.dom) return null;
  const { hasWidth, hasHeight } = selected;
  if (!hasWidth && !hasHeight) return null;
  const rect = selected.dom.getBoundingClientRect();

  // dir: 'left' | 'right' | 'bottom' | 'corner'
  function startResize(dir, e) {
    e.preventDefault();
    e.stopPropagation();
    const startX = e.clientX;
    const startY = e.clientY;
    const startW = rect.width;
    const startH = rect.height;
    const parentW =
      selected.dom.parentElement?.getBoundingClientRect().width || rect.width;

    const onMove = (ev) => {
      if (hasWidth && (dir === "left" || dir === "right" || dir === "corner")) {
        const dx = ev.clientX - startX;
        const deltaW = dir === "left" ? -dx : dx;
        let pct = ((startW + deltaW) / parentW) * 100;
        pct = Math.max(MIN_WIDTH, Math.min(MAX_WIDTH, Math.round(pct)));
        pct = snapWidth(pct); // グリッド分割へ吸着
        actions.setProp(selected.id, (p) => (p.width = pct));
      }
      if (hasHeight && (dir === "bottom" || dir === "corner")) {
        const dy = ev.clientY - startY;
        const h = Math.max(MIN_HEIGHT, Math.round(startH + dy));
        actions.setProp(selected.id, (p) => (p.height = h));
      }
      force((n) => n + 1);
    };
    const onUp = () => {
      window.removeEventListener("mousemove", onMove);
      window.removeEventListener("mouseup", onUp);
    };
    window.addEventListener("mousemove", onMove);
    window.addEventListener("mouseup", onUp);
  }

  const midY = rect.top + rect.height / 2;
  const midX = rect.left + rect.width / 2;

  return createPortal(
    <>
      {hasWidth && (
        <>
          <div
            className="resize-handle"
            style={{ position: "fixed", top: midY, left: rect.left, cursor: "ew-resize" }}
            onMouseDown={(e) => startResize("left", e)}
          />
          <div
            className="resize-handle"
            style={{ position: "fixed", top: midY, left: rect.right, cursor: "ew-resize" }}
            onMouseDown={(e) => startResize("right", e)}
          />
        </>
      )}
      {hasHeight && (
        <div
          className="resize-handle"
          style={{ position: "fixed", top: rect.bottom, left: midX, cursor: "ns-resize" }}
          onMouseDown={(e) => startResize("bottom", e)}
        />
      )}
      {hasWidth && hasHeight && (
        <div
          className="resize-handle"
          style={{ position: "fixed", top: rect.bottom, left: rect.right, cursor: "nwse-resize" }}
          onMouseDown={(e) => startResize("corner", e)}
        />
      )}
    </>,
    document.body
  );
}
