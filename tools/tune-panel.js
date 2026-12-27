// Live tuning panel: the owner drags sliders on a phone and copies the numbers, instead of a paid round per change.
// Dev or ?tune only:  if (new URLSearchParams(location.search).has('tune')) import('./tune-panel.js').then(m => m.tune({ CAMERA, FEEL }))
// Edits the objects in place, so code must read them each frame (or pass onChange). Numbers, booleans and '#rrggbb' strings.
// ranges: { 'CAMERA.fov': [30, 90, 1] } overrides the automatic [0, 3x] range.
export function tune(groups, { ranges = {}, onChange = () => {}, key = 'tune-panel' } = {}) {
  const start = {}, rows = [];
  let saved = {};
  try { saved = JSON.parse(localStorage.getItem(key) || '{}'); } catch { /* storage blocked */ }
  const root = document.createElement('div');
  root.style.cssText = 'position:fixed;z-index:99999;left:8px;right:8px;bottom:calc(8px + env(safe-area-inset-bottom));max-height:42vh;overflow:auto;background:#fffe;color:#111;font:13px/1.3 system-ui;border:1px solid #999;border-radius:10px;padding:6px 10px;touch-action:pan-y';
  for (const ev of ['pointerdown', 'pointermove', 'pointerup', 'touchstart', 'touchmove', 'touchend', 'keydown', 'click'])
    root.addEventListener(ev, e => e.stopPropagation());               // the game must not read drags on the panel
  const bar = document.createElement('div');
  bar.style.cssText = 'display:flex;gap:6px;position:sticky;top:-6px;background:#fff;padding:4px 0';
  const body = document.createElement('div');
  const btn = (label, fn) => { const b = document.createElement('button'); b.textContent = label; b.style.cssText = 'flex:1;min-height:44px;font:inherit;border:1px solid #999;border-radius:8px;background:#f3f3f3;color:#111'; b.onclick = () => fn(b); bar.append(b); };
  const changed = () => Object.fromEntries(rows.filter(r => r.get() !== start[r.path]).map(r => [r.path, r.get()]));
  const save = () => { try { localStorage.setItem(key, JSON.stringify(changed())); } catch { /* storage blocked */ } };

  const walk = (obj, path) => {
    for (const k of Object.keys(obj)) {
      const p = `${path}.${k}`, v = obj[k], t = typeof v;
      if (v && t === 'object') { walk(v, p); continue; }
      const colour = t === 'string' && /^#[0-9a-f]{6}$/i.test(v);
      if (t !== 'number' && t !== 'boolean' && !colour) continue;
      start[p] = v;
      if (p in saved && typeof saved[p] === t) { try { obj[k] = saved[p]; } catch { continue; } }
      const row = document.createElement('label'), name = document.createElement('span'), input = document.createElement('input'), out = document.createElement('output');
      row.style.cssText = 'display:grid;grid-template-columns:38% minmax(0,1fr) 54px;gap:8px;align-items:center;min-height:40px';
      name.textContent = p; name.style.overflowWrap = 'anywhere';
      const show = () => { if (t === 'boolean') input.checked = obj[k]; else input.value = obj[k]; out.textContent = t === 'number' ? +obj[k].toFixed(4) : ''; };
      if (t === 'number') {
        const span = Math.abs(v) * 3 || 1, [lo, hi, step] = ranges[p] || [v < 0 ? -span : 0, span, Math.pow(10, Math.floor(Math.log10(span)) - 2)];
        Object.assign(input, { type: 'range', min: lo, max: hi, step });
      } else input.type = colour ? 'color' : 'checkbox';
      input.style.cssText = 'width:100%;min-width:0;height:32px';
      input.oninput = () => { obj[k] = t === 'number' ? +input.value : colour ? input.value : input.checked; show(); save(); onChange(p, obj[k]); };
      rows.push({ path: p, get: () => obj[k], reset: () => { obj[k] = start[p]; show(); onChange(p, obj[k]); } });
      show(); row.append(name, input, out); body.append(row);
    }
  };
  for (const g of Object.keys(groups)) walk(groups[g], g);

  btn('Thu gọn', b => { const hide = body.style.display !== 'none'; body.style.display = hide ? 'none' : ''; b.textContent = hide ? 'Mở' : 'Thu gọn'; });
  btn('Về mặc định', () => { rows.forEach(r => r.reset()); save(); });
  btn('Sao chép số', async b => {
    const text = JSON.stringify(changed(), null, 1);
    try { await navigator.clipboard.writeText(text); b.textContent = 'Đã chép'; }
    catch { prompt('Chép đoạn này:', text); }
    setTimeout(() => { b.textContent = 'Sao chép số'; }, 1500);
  });
  root.append(bar, body); document.body.append(root);
  return { changed, remove: () => root.remove() };
}
