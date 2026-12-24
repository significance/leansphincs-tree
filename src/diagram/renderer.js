import { midi } from "../profile";
import { placeLabels } from "./labels";
import * as d3 from "d3";
import { roving } from "../roving";

export function createRenderer(element, onSelect) {
  const svg = d3.select(element);
  const keys = roving(element);
  const wire = svg
    .append("line")
    .attr("x1", 600)
    .attr("y1", 0)
    .attr("stroke", "#2a3c86")
    .attr("stroke-width", 1)
    .attr("stroke-dasharray", "2 3");
  const linkLayer = svg.append("g"),
    nodeLayer = svg.append("g"),
    labelLayer = svg.append("g");
  svg
    .append("defs")
    .append("filter")
    .attr("id", "glow")
    .html(
      '<feGaussianBlur stdDeviation="2.2" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge>',
    );
  let simulation = null,
    nodes = [],
    links = [],
    byId = new Map();
  const color = {
    base: "#1a2a63",
    cyan: "#22e4ff",
    mag: "#ff3fd8",
    amber: "#ffb027",
    lime: "#9dff57",
    red: "#ff4d6d",
  };
  let lit = new Map(),
    litLinks = new Set();

  const values = svg
    .append("g")
    .attr("pointer-events", "none")
    .attr("class", "hash-labels");
  let selected,
    hovered,
    show = false;
  function renderLabels() {
    const focus = hovered ?? selected;
    values.selectAll("*").remove();
    if ((!show && !focus) || svg.attr("data-settled") !== "true") return;
    const { a: scale, e, f } = element.getScreenCTM();
    const stage = element.parentElement;
    const local = (rect) => ({
      left: rect.left - e,
      right: rect.right - e,
      top: rect.top - f,
      bottom: rect.bottom - f,
    });
    const obstacles = labelLayer
      .selectAll("text")
      .nodes()
      .map((n) => local(n.getBoundingClientRect()));
    obstacles.push(
      local(stage.querySelector(".hash-toggle").getBoundingClientRect()),
    );
    const bounds = local(element.getBoundingClientRect());
    const labels = placeLabels(
      nodes,
      links,
      lit,
      scale,
      bounds,
      obstacles,
      focus,
      show,
    );
    // For a densely packed node use a fixed readout in the free top corner.
    if (focus && byId.has(focus) && !labels.some((l) => l.id === focus)) {
      labels.push({
        id: focus,
        text: byId.get(focus).info.val,
        x: bounds.left + 46,
        y: bounds.top + 24,
      });
    }
    values
      .attr("transform", `scale(${1 / scale})`)
      .selectAll("text")
      .data(labels)
      .join("text")
      .attr("x", (d) => d.x)
      .attr("y", (d) => d.y)
      .attr("data-node", (d) => d.id)
      .attr("fill", (d) => color[lit.get(d.id)] || "#92a6ce")
      .attr("text-anchor", "middle")
      .attr("dominant-baseline", "central")
      .attr("font-family", "monospace")
      .attr("font-size", 11)
      .attr("paint-order", "stroke")
      .attr("stroke", "#02050f")
      .attr("stroke-width", 3)
      .text((d) => d.text);
  }
  const resize = new ResizeObserver(renderLabels);
  resize.observe(element.parentElement);
  function moving() {
    svg.attr("data-settled", "false");
    values.selectAll("*").remove();
  }
  function update(graph) {
    // D3 mutates positions and resolves link IDs to objects. Keep these copies private.
    nodes = graph.nodes.map((node) => {
      const old = byId.get(node.id);
      return {
        ...node,
        x: old?.x ?? node.tx + (Math.random() - 0.5) * 20,
        y: old?.y ?? node.ty + (Math.random() - 0.5) * 20,
      };
    });
    links = graph.links.map((link) => ({ ...link }));
    byId = new Map(nodes.map((n) => [n.id, n]));
    lit = graph.lit;
    litLinks = graph.litLinks;
    hovered = null;
    moving();
    if (simulation) simulation.stop();
    simulation = d3
      .forceSimulation(nodes)
      .force(
        "link",
        d3
          .forceLink(links)
          .id((d) => d.id)
          // Dense MIDI chains need their designed spacing even on long diagonal links.
          .distance(({ source, target, kind }) =>
            midi
              ? Math.hypot(source.tx - target.tx, source.ty - target.ty)
              : kind === "chain"
                ? 28
                : 46,
          )
          .strength(0.3),
      )
      .force("x", d3.forceX((d) => d.tx).strength(0.35))
      .force("y", d3.forceY((d) => d.ty).strength(0.6))
      .force(
        "charge",
        d3
          .forceManyBody()
          .strength(midi ? -6 : -30)
          .distanceMax(70),
      )
      .force(
        "collide",
        d3.forceCollide((d) => d.r + 3),
      )
      .alpha(0.9)
      .alphaDecay(0.05)
      .on("tick", tick)
      .on("end", () => {
        svg.attr("data-settled", "true");
        renderLabels();
      });
    draw();
  }
  function draw() {
    const linkJoin = linkLayer
      .selectAll("line")
      .data(
        links,
        (d) => (d.source.id || d.source) + ">" + (d.target.id || d.target),
      );
    linkJoin.exit().remove();
    linkJoin.enter().append("line").attr("stroke-width", 1.2);
    const nodeJoin = nodeLayer.selectAll("path").data(nodes, (d) => d.id);
    nodeJoin.exit().remove();
    nodeJoin
      .enter()
      .append("path")
      .attr("data-id", (d) => d.id)
      .attr("data-key", "")
      .attr("tabindex", -1)
      .attr("role", "button")
      .on("focus", (e, d) => {
        hovered = d.id;
        renderLabels();
      })
      .on("blur", () => {
        hovered = null;
        renderLabels();
      })
      // Pointers select on pointerdown; a click with no detail is a key press.
      .on("click", (e, d) => {
        if (!e.detail) onSelect(d.id);
      })
      .style("cursor", "pointer")
      .on("pointerenter", (e, d) => {
        if (e.pointerType === "mouse") {
          hovered = d.id;
          renderLabels();
        }
      })
      .on("pointerleave", () => {
        hovered = null;
        renderLabels();
      })
      .on("pointerdown", (e, d) => {
        onSelect(d.id);
      })
      .call(
        d3
          .drag()
          .on("start", (e, d) => {
            d.fx = d.x;
            d.fy = d.y;
          })
          .on("drag", (e, d) => {
            if (svg.attr("data-settled") === "true") moving();
            simulation.alphaTarget(0.2).restart();
            d.fx = e.x;
            d.fy = e.y;
          })
          .on("end", (e, d) => {
            simulation.alphaTarget(0);
            d.fx = null;
            d.fy = null;
          }),
      );
    nodeLayer
      .selectAll("path")
      .attr("aria-label", (d) =>
        `${d.label || d.id} ${d.info?.val ?? ""}`.trim(),
      );
    keys.refresh();
    const labelJoin = labelLayer.selectAll("text").data(
      nodes.filter(
        (n) =>
          n.kind === "root" ||
          n.kind === "msgnode" ||
          n.id === "fpk" ||
          n.id.startsWith("w1pk"),
      ),
      (d) => d.id,
    );
    labelJoin.exit().remove();
    labelJoin
      .enter()
      .append("text")
      .attr("font-size", 12)
      .attr("font-family", "ui-monospace,Menlo,monospace")
      .attr("text-anchor", "middle")
      .attr("dy", ({ id }) =>
        id === "msg" || id === "m1r" || id.startsWith("w1pk") ? -21 : -16,
      )
      .attr("pointer-events", "none");
    labelLayer.selectAll("text").text((d) => d.label);
    paint();
  }
  const hexPath = (r) =>
    d3
      .range(6)
      .map((i) => {
        const a = (Math.PI / 3) * i;
        return (
          (i ? "L" : "M") +
          (r * Math.cos(a)).toFixed(2) +
          "," +
          (r * Math.sin(a)).toFixed(2)
        );
      })
      .join("") + "Z";
  const shapeOf = (d) => {
    const c = lit.get(d.id);
    if (c === "cyan") return d3.symbol(d3.symbolTriangle, d.r * d.r * 3.6)();
    if (c === "amber") return d3.symbol(d3.symbolSquare, d.r * d.r * 3.2)();
    if (d.id === "m1r") return hexPath(d.r + 3);
    return d3.symbol(d3.symbolCircle, Math.PI * d.r * d.r)();
  };
  function paint() {
    nodeLayer
      .selectAll("path")
      .attr("d", shapeOf)
      .attr("fill", (d) => {
        const c = lit.get(d.id);
        return c ? color[c] : d.kind === "secret" ? "#0b1740" : color.base;
      })
      .attr("stroke", (d) =>
        d.id === selected
          ? "#fff"
          : lit.get(d.id)
            ? color[lit.get(d.id)]
            : "#2b3f8a",
      )
      .attr("stroke-width", (d) => (d.id === selected ? 2.5 : 1.2))
      .attr("filter", (d) => (lit.has(d.id) ? "url(#glow)" : null))
      .attr("opacity", (d) => (lit.has(d.id) || d.id === selected ? 1 : 0.6));
    linkLayer
      .selectAll("line")
      .attr("stroke", (d) => {
        const k = d.source.id + ">" + d.target.id;
        if (litLinks.has(k)) {
          const c = lit.get(d.target.id);
          return color[c] || color.cyan;
        }
        return d.kind === "msg" ? "#2a3c86" : "#162459";
      })
      .attr("stroke-dasharray", (d) => (d.kind === "msg" ? "3 4" : null))
      .attr("opacity", (d) =>
        litLinks.has(d.source.id + ">" + d.target.id) ? 1 : 0.6,
      );
    labelLayer
      .selectAll("text")
      .attr("fill", (d) => (lit.has(d.id) ? color[lit.get(d.id)] : "#5b6b99"));
  }
  function tick() {
    wire
      .attr("x2", byId.get("msg")?.x ?? 600)
      .attr("y2", byId.get("msg")?.y ?? 40);
    linkLayer
      .selectAll("line")
      .attr("x1", (d) => d.source.x)
      .attr("y1", (d) => d.source.y)
      .attr("x2", (d) => d.target.x)
      .attr("y2", (d) => d.target.y);
    nodeLayer
      .selectAll("path")
      .attr("transform", (d) => `translate(${d.x},${d.y})`);
    labelLayer
      .selectAll("text")
      .attr("x", (d) => d.x)
      .attr("y", (d) => d.y);
  }

  return {
    update,
    showHashes(enabled) {
      show = enabled;
      renderLabels();
    },
    select(id) {
      selected = id;
      renderLabels();
      paint();
    },
    dispose() {
      resize.disconnect();
      keys.dispose();
      simulation?.stop();
      svg.selectAll("*").remove();
    },
  };
}
