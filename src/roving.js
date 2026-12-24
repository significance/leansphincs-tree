const MOVES = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 };

// A diagram has hundreds of nodes, so it takes a single tab stop.
export function roving(root) {
  const items = () => [...root.querySelectorAll("[data-key]")];
  function onKey(event) {
    const all = items(),
      at = all.indexOf(event.target);
    if (at < 0) return;
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      event.target.dispatchEvent(new MouseEvent("click", { bubbles: true }));
      return;
    }
    let next;
    if (event.key === "Home") next = 0;
    else if (event.key === "End") next = all.length - 1;
    else if (event.key in MOVES)
      next = (at + MOVES[event.key] + all.length) % all.length;
    else return;
    event.preventDefault();
    all[next].focus();
  }
  function onFocus(event) {
    const all = items();
    if (!all.includes(event.target)) return;
    for (const item of all)
      item.setAttribute("tabindex", item === event.target ? "0" : "-1");
  }
  root.addEventListener("keydown", onKey);
  root.addEventListener("focusin", onFocus);
  return {
    refresh() {
      const all = items();
      if (!all.some((item) => item.getAttribute("tabindex") === "0"))
        all[0]?.setAttribute("tabindex", "0");
    },
    dispose() {
      root.removeEventListener("keydown", onKey);
      root.removeEventListener("focusin", onFocus);
    },
  };
}
