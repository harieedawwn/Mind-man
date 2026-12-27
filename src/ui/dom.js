// Two helpers for touching the page.
export const $ = (id) => document.getElementById(id);
export function element(tag, props = {}, ...children) {
  const el = Object.assign(document.createElement(tag), props);
  el.append(...children);
  return el;
}
