export type ScrollbarStyle = "subtle" | "bold";

const KEY = "aero-scrollbar-style";

export function getScrollbarStyle(): ScrollbarStyle {
  if (typeof window === "undefined") return "subtle";
  const v = localStorage.getItem(KEY);
  return v === "bold" ? "bold" : "subtle";
}

export function applyScrollbarStyle(style: ScrollbarStyle) {
  if (typeof document === "undefined") return;
  document.documentElement.setAttribute("data-scrollbar", style);
}

export function setScrollbarStyle(style: ScrollbarStyle) {
  localStorage.setItem(KEY, style);
  applyScrollbarStyle(style);
  window.dispatchEvent(new CustomEvent("aero-scrollbar-change", { detail: style }));
}

export function initScrollbarStyle() {
  applyScrollbarStyle(getScrollbarStyle());
}
