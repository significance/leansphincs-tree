// Work in screen pixels after the simulation settles. Labels never exert forces.
function overlaps(a, b) {
  return (
    a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top
  );
}
function box(x, y, w, h) {
  return {
    left: x - w / 2,
    right: x + w / 2,
    top: y - h / 2,
    bottom: y + h / 2,
  };
}
function crosses(rect, [a, b]) {
  if (
    Math.max(a.x, b.x) < rect.left ||
    Math.min(a.x, b.x) > rect.right ||
    Math.max(a.y, b.y) < rect.top ||
    Math.min(a.y, b.y) > rect.bottom
  )
    return false;
  // The segment's bounding box overlaps. Check the remaining separating axis.
  const side = (x, y) => (x - a.x) * (b.y - a.y) - (y - a.y) * (b.x - a.x);
  const corners = [
    side(rect.left, rect.top),
    side(rect.left, rect.bottom),
    side(rect.right, rect.top),
    side(rect.right, rect.bottom),
  ];
  return Math.min(...corners) <= 0 && Math.max(...corners) >= 0;
}

export function placeLabels(
  nodes,
  links,
  lit,
  scale,
  bounds,
  obstacles,
  focus,
  show,
) {
  const occupied = [...obstacles];
  const points = new Map();
  for (const node of nodes) {
    const point = {
      x: node.x * scale,
      y: node.y * scale,
      r: (node.r + 4) * scale + 2,
    };
    points.set(node.id, point);
    occupied.push(box(point.x, point.y, point.r * 2, point.r * 2));
  }
  const segments = links.map((l) => [
    points.get(l.source.id),
    points.get(l.target.id),
  ]);
  const message = points.get("msg");
  if (message) segments.push([{ x: message.x, y: 0 }, message]);
  const labels = [];
  const candidates = nodes.filter(
    (n) =>
      n.id === focus ||
      (show &&
        lit.has(n.id) &&
        n.id !== "msg" &&
        (lit.get(n.id) !== "lime" || n.id === "m1r")),
  );
  candidates.sort((a, b) => Number(b.id === focus) - Number(a.id === focus));
  for (const node of candidates) {
    const { x, y, r } = points.get(node.id);
    const text = node.info.val;
    const width = 7 * text.length + 8,
      height = 18;
    const dx = r + width / 2 + 3,
      dy = r + height / 2 + 3;
    const choices = [
      [dx, 0],
      [-dx, 0],
      [0, dy],
      [0, -dy],
      [dx, dy],
      [-dx, dy],
      [dx, -dy],
      [-dx, -dy],
    ];
    for (const [ox, oy] of choices) {
      const rect = box(x + ox, y + oy, width + 4, height + 3);
      if (
        rect.left < bounds.left ||
        rect.top < bounds.top ||
        rect.right > bounds.right ||
        rect.bottom > bounds.bottom
      )
        continue;
      if (
        occupied.some((b) => overlaps(rect, b)) ||
        segments.some((s) => crosses(rect, s))
      )
        continue;
      occupied.push(rect);
      labels.push({ id: node.id, text, x: x + ox, y: y + oy });
      break;
    }
  }
  return labels;
}
