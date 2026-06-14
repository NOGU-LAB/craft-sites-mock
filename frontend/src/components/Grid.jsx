import { Row, Col } from "react-bootstrap";
import { useNode, Element } from "@craftjs/core";
import { Container } from "./Container.jsx";

// Bootstrap グリッドによる N カラムレイアウト。
// 各カラムが独立した canvas (ドロップ先) になる。カラム数は生成時に固定し、
// linked node の ID を安定させる (後から増減すると中身が失われるため)。
export const Grid = ({ columns, gap }) => {
  const {
    connectors: { connect },
  } = useNode();
  const span = Math.floor(12 / columns);
  const cols = Array.from({ length: columns });

  return (
    <div ref={connect} style={{ width: "100%" }}>
      <Row className={`g-${gap}`} style={{ margin: 0 }}>
        {cols.map((_, i) => (
          <Col key={i} md={span} xs={12}>
            <Element
              id={`grid-col-${i}`}
              canvas
              is={Container}
              padding={12}
              background="#fafafa"
            />
          </Col>
        ))}
      </Row>
    </div>
  );
};

const GridSettings = () => {
  const {
    gap,
    columns,
    actions: { setProp },
  } = useNode((node) => ({
    gap: node.data.props.gap,
    columns: node.data.props.columns,
  }));
  return (
    <>
      <div className="selected-hint">{columns} カラム (固定)</div>
      <label>カラム間隔 (Bootstrap g-{gap})</label>
      <input
        type="range"
        min="0"
        max="5"
        value={gap}
        onChange={(e) => setProp((p) => (p.gap = parseInt(e.target.value, 10)))}
      />
    </>
  );
};

Grid.craft = {
  displayName: "グリッド",
  props: { columns: 2, gap: 3 },
  related: { settings: GridSettings },
};
