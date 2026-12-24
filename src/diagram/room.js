import * as d3 from "d3";
export function drawRoom(element) {
  const R = d3.select(element),
    Wd = 1200,
    Ht = 980,
    vx = 600,
    vy = 490,
    k = 0.6;
  const g = R.append("g").attr("pointer-events", "none"),
    defs = R.append("defs");
  const bx0 = vx - vx * k,
    bx1 = vx + (Wd - vx) * k,
    by0 = vy - vy * k,
    by1 = vy + (Ht - vy) * k;
  const NEAR = "#13255f",
    FAR = "#02050f";
  const grad = (id, x1, y1, x2, y2) => {
    const lg = defs
      .append("linearGradient")
      .attr("id", id)
      .attr("gradientUnits", "userSpaceOnUse")
      .attr("x1", x1)
      .attr("y1", y1)
      .attr("x2", x2)
      .attr("y2", y2);
    lg.append("stop").attr("offset", "0").attr("stop-color", NEAR);
    lg.append("stop").attr("offset", "1").attr("stop-color", FAR);
  };
  grad("gTop", 0, -200, 0, by0);
  grad("gBot", 0, Ht + 200, 0, by1);
  grad("gL", -200, 0, bx0, 0);
  grad("gR", Wd + 200, 0, bx1, 0);
  const wall = (pts, fill) =>
    g
      .append("polygon")
      .attr("points", pts.map((p) => p.join(",")).join(" "))
      .attr("fill", fill);
  wall(
    [
      [0, 0],
      [Wd, 0],
      [bx1, by0],
      [bx0, by0],
    ],
    "url(#gTop)",
  );
  wall(
    [
      [0, Ht],
      [Wd, Ht],
      [bx1, by1],
      [bx0, by1],
    ],
    "url(#gBot)",
  );
  wall(
    [
      [0, 0],
      [bx0, by0],
      [bx0, by1],
      [0, Ht],
    ],
    "url(#gL)",
  );
  wall(
    [
      [Wd, 0],
      [bx1, by0],
      [bx1, by1],
      [Wd, Ht],
    ],
    "url(#gR)",
  );
  g.append("rect")
    .attr("x", bx0)
    .attr("y", by0)
    .attr("width", bx1 - bx0)
    .attr("height", by1 - by0)
    .attr("fill", FAR);
  // line fade: bright near the viewer, gone at the back wall
  const lg = defs
    .append("radialGradient")
    .attr("id", "fadeIn")
    .attr("gradientUnits", "userSpaceOnUse")
    .attr("cx", vx)
    .attr("cy", vy)
    .attr("r", Math.hypot(vx, vy));
  lg.append("stop")
    .attr("offset", "0")
    .attr("stop-color", "#2a47a8")
    .attr("stop-opacity", 0.05);
  lg.append("stop")
    .attr("offset", ".6")
    .attr("stop-color", "#2a47a8")
    .attr("stop-opacity", 0.35);
  lg.append("stop")
    .attr("offset", "1")
    .attr("stop-color", "#3b5cc9")
    .attr("stop-opacity", 0.9);
  const line = (a, b, w = 1) =>
    g
      .append("line")
      .attr("x1", a[0])
      .attr("y1", a[1])
      .attr("x2", b[0])
      .attr("y2", b[1])
      .attr("stroke", "url(#fadeIn)")
      .attr("stroke-width", w);
  // Each division continues across the back wall and the opposite face.
  const back = (a, b) =>
    line(a, b).attr("stroke", "#17296a").attr("stroke-opacity", 0.3);
  const columns = 20,
    rows = 16;
  for (let i = 0; i <= columns; i++) {
    const x = (Wd * i) / columns,
      bx = bx0 + x * k;
    line([x, 0], [bx, by0]);
    line([x, Ht], [bx, by1]);
    if (i > 0 && i < columns) back([bx, by0], [bx, by1]);
  }
  for (let i = 1; i < rows; i++) {
    const y = (Ht * i) / rows,
      by = by0 + y * k;
    line([0, y], [bx0, by]);
    line([Wd, y], [bx1, by]);
    back([bx0, by], [bx1, by]);
  }
  // Equal depth steps in perspective, from the back wall to the viewport.
  for (let i = 0; i < 7; i++) {
    const t = 1 / (1 / k + ((1 - 1 / k) * i) / 7);
    g.append("rect")
      .attr("x", vx * (1 - t))
      .attr("y", vy * (1 - t))
      .attr("width", Wd * t)
      .attr("height", Ht * t)
      .attr("fill", "none")
      .attr("stroke", "#2a47a8")
      .attr("stroke-opacity", 0.25 + (0.3 * i) / 7);
  }
}
