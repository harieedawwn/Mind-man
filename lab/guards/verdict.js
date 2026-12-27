// Like, not and a note for every guard of every cast, kept on the device, copied as text for the chat.
const KEY = 'mindman-guards-1';
const WORD = { like: 'THÍCH', no: 'không' };
const el = (tag, props = {}, ...kids) => {
  const e = Object.assign(document.createElement(tag), props);
  e.append(...kids);
  return e;
};
function read() {
  try {
    return JSON.parse(localStorage[KEY] || '{}');
  } catch {
    return {}; // private mode
  }
}
/** rows: [{ id, title, group }] in the order of the copied text. */
export function makeVerdict(rows, copy, out) {
  const V = read();
  const given = () => rows.filter(({ id }) => V[id]?.v || V[id]?.note?.trim());
  const count = () => (copy.textContent = given().length ? `Chép nhận xét (${given().length})` : 'Chép nhận xét');
  function set(id, more) {
    V[id] = { ...V[id], ...more };
    try {
      localStorage[KEY] = JSON.stringify(V);
    } catch {
      // private mode: kept until the page closes
    }
    count();
  }
  const text = () => {
    const lines = given().map(({ id, title }) => {
      const note = V[id].note?.trim();
      return `- ${title}: ${WORD[V[id].v] || 'chưa chấm'}${note ? ` · ${note}` : ''}`;
    });
    return ['MIND-MAN · CHỌN DÀN LÍNH GÁC', ...(lines.length ? lines : ['- chưa chấm'])].join('\n');
  };
  copy.onclick = async () => {
    try {
      await navigator.clipboard.writeText(text());
      copy.textContent = 'Đã chép, dán vào chat';
      setTimeout(count, 1800);
    } catch {
      Object.assign(out, { hidden: false, value: text() });
      out.select();
      copy.textContent = 'Giữ vào chữ ở trên để chép';
    }
  };
  count();
  /** The buttons and the note for one row. */
  return (id, title) => {
    const say = (v, label) => {
      const b = el('button', { type: 'button', textContent: label });
      b.dataset.v = v;
      b.onclick = () => {
        set(id, { v: V[id]?.v === v ? '' : v });
        paint();
      };
      return b;
    };
    const all = [say('like', 'Thích'), say('no', 'Không')];
    const paint = () => all.forEach((b) => b.setAttribute('aria-pressed', V[id]?.v === b.dataset.v));
    paint();
    const note = el('textarea', { value: V[id]?.note || '', placeholder: 'Ghi chú (không bắt buộc)', rows: 1 });
    note.setAttribute('aria-label', `Ghi chú ${title}`);
    note.oninput = () => set(id, { note: note.value });
    return el('div', { className: 'say' }, ...all, note);
  };
}
