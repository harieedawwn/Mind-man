// Helpers for touching the page.
export const $ = (id) => document.getElementById(id);
export function element(tag, props = {}, ...children) {
  const el = Object.assign(document.createElement(tag), props);
  el.append(...children);
  return el;
}
/** localStorage, or a stand-in that forgets where it is blocked. */
export function deviceStorage() {
  try {
    return localStorage;
  } catch {
    return { getItem: () => null, setItem: () => {} };
  }
}
