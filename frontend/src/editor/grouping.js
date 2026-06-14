import React from "react";
import { Element } from "@craftjs/core";
import { Container } from "../components/Container.jsx";

// DOM 要素から、それを所有する最も近い Craft ノード ID を探す。
export function findNodeId(query, el) {
  let nodes;
  try {
    nodes = query.getNodes();
  } catch {
    return null;
  }
  let cur = el;
  while (cur) {
    for (const id in nodes) {
      if (id !== "ROOT" && nodes[id].dom === cur) return id;
    }
    cur = cur.parentElement;
  }
  return null;
}

const parentOf = (query, id) => {
  try {
    return query.node(id).get().data.parent;
  } catch {
    return null;
  }
};

// 選択中の要素を新しいコンテナにまとめる。
// direction="row" なら横並び(=実用的なグリッド配置)になる。
export function groupNodes(query, actions, ids, direction) {
  const valid = ids.filter((id) => parentOf(query, id));
  if (valid.length < 1) return null;

  // 同じ親を持つ兄弟だけを対象にする(親が混在する場合は最初の親に合わせる)
  const parentId = parentOf(query, valid[0]);
  const sibs = valid.filter((id) => parentOf(query, id) === parentId);
  if (sibs.length < 1) return null;

  const parentNodes = () => query.node(parentId).get().data.nodes;
  const minIndex = Math.min(...sibs.map((id) => parentNodes().indexOf(id)));

  // 新しいコンテナを作って親に挿入
  const el = React.createElement(Element, {
    canvas: true,
    is: Container,
    background: "#ffffff",
    padding: 12,
    direction,
    gap: 16,
    width: 100,
  });
  const tree = query.parseReactElement(el).toNodeTree();
  actions.addNodeTree(tree, parentId, minIndex);
  const containerId = tree.rootNodeId;

  // 元の並び順を保ったままコンテナへ移動
  const ordered = sibs
    .slice()
    .sort((a, b) => parentNodes().indexOf(a) - parentNodes().indexOf(b));
  ordered.forEach((id, i) => {
    try {
      actions.move(id, containerId, i);
    } catch {
      /* 移動不可ノードはスキップ */
    }
  });

  // 横並びのときは、width を持つ子の幅を等分して実際に横に並ぶようにする
  if (direction === "row") {
    const w = Math.max(10, Math.floor(94 / ordered.length));
    ordered.forEach((id) => {
      try {
        const props = query.node(id).get().data.props;
        if (Object.prototype.hasOwnProperty.call(props, "width")) {
          actions.setProp(id, (p) => (p.width = w));
        }
      } catch {
        /* skip */
      }
    });
  }

  // 選択更新はレンダリング後に行う(setState-during-render 警告の回避)
  setTimeout(() => actions.selectNode(containerId), 0);
  return containerId;
}

// コンテナを解除して、中身を親に展開する。
export function ungroupNodes(query, actions, containerId) {
  let node;
  try {
    node = query.node(containerId).get();
  } catch {
    return;
  }
  const parentId = node.data.parent;
  if (!parentId) return;
  const idx = query.node(parentId).get().data.nodes.indexOf(containerId);
  const children = [...node.data.nodes];
  children.forEach((cid, i) => {
    try {
      actions.move(cid, parentId, idx + i);
    } catch {
      /* skip */
    }
  });
  actions.delete(containerId);
}
