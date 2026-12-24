const profile = new URLSearchParams(globalThis.location?.search).get("profile");
export const midi = profile === "midi";
export const full = profile === "full" || profile === "standard";
