// Craft.js のノード(子ノード・linkedNode を含む木全体)を複製して、
// 元ノードの直後に兄弟として追加するユーティリティ。

const randomId = () => Math.random().toString(36).slice(2, 9);

// ノード木を新しい ID で再生成する (Craft 公式の複製レシピ)
function cloneTree(query, id) {
  const tree = query.node(id).toNodeTree();
  const newNodes = {};

  const changeId = (node, newParentId) => {
    const newId = randomId();
    const childNodes = (node.data.nodes || []).map((childId) =>
      changeId(tree.nodes[childId], newId)
    );
    const linkedNodes = Object.keys(node.data.linkedNodes || {}).reduce((acc, key) => {
      acc[key] = changeId(tree.nodes[node.data.linkedNodes[key]], newId);
      return acc;
    }, {});
    const tmp = {
      ...node,
      id: newId,
      data: {
        ...node.data,
        parent: newParentId || node.data.parent,
        nodes: childNodes,
        linkedNodes,
      },
    };
    newNodes[newId] = query.parseFreshNode(tmp).toNode();
    return newId;
  };

  const rootNodeId = changeId(tree.nodes[tree.rootNodeId]);
  return { rootNodeId, nodes: newNodes };
}

// 指定ノードを複製して直後に挿入する
export function duplicateNode(query, actions, id) {
  if (!id) return;
  const node = query.node(id).get();
  const parentId = node.data.parent;
  if (!parentId) return; // ROOT は複製しない
  const parent = query.node(parentId).get();
  const index = parent.data.nodes.indexOf(id);
  const tree = cloneTree(query, id);
  actions.addNodeTree(tree, parentId, index + 1);
}
