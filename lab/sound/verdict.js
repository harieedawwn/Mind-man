// Like or not and a note for every sound, kept on the device, copied as text for the chat.
const KEY = 'mindman-sound-2';
const WORD = { like: 'thích', no: 'không' };

function read() {
  try {
    return JSON.parse(localStorage[KEY] || '{}');
  } catch {
    return {}; // private mode
  }
}
export function makeVerdict(el, copy, out) {
  const V = read();
  const names = {};
  const given = () => Object.keys(names).filter((id) => V[id]?.v || V[id]?.note?.trim());
  const count = () => (copy.textContent = given().length ? `Chép nhận xét (${given().length})` : 'Chép nhận xét');
  function set(id, more, button) {
    V[id] = { ...V[id], ...more };
    if (button) button.dataset.v = V[id].v || '';
    try {
      localStorage[KEY] = JSON.stringify(V);
    } catch {
      // private mode: kept until the page closes
    }
    count();
  }
  function text() {
    const lines = given().map((id) => {
      const note = V[id].note?.trim();
      return `- ${names[id]} [${id}]: ${WORD[V[id].v] || 'chưa chấm'}${note ? ` · ${note}` : ''}`;
    });
    return ['MIND-MAN · MỎ ĐÁ TRONG GAME', ...(lines.length ? lines : ['- chưa chấm'])].join('\n');
  }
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
  return {
    /** Gives a sound its name in the copied text. Returns the choice made earlier. */
    name(id, title) {
      names[id] = title;
      count();
      return V[id]?.v || '';
    },
    ask(box, id, title, button) {
      const choice = (v, label) => {
        const b = el('button', { textContent: label });
        b.setAttribute('aria-pressed', V[id]?.v === v);
        b.onclick = () => {
          set(id, { v: V[id]?.v === v ? '' : v }, button);
          for (const o of box.querySelectorAll('button')) o.setAttribute('aria-pressed', o === b && V[id].v === v);
        };
        return b;
      };
      const note = el('textarea', { value: V[id]?.note || '', placeholder: 'Ghi chú (không bắt buộc)', rows: 1 });
      note.setAttribute('aria-label', `Ghi chú ${title}`);
      note.oninput = () => set(id, { note: note.value });
      box.hidden = false;
      box.replaceChildren(el('span', { textContent: title }), choice('like', 'Thích'), choice('no', 'Không'), note);
    },
  };
}
