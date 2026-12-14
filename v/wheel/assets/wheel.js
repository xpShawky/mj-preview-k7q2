// The wheel, a direction sketch. The browser scrolls; this reads positions once per frame and sets scale and dimming,
// and gives one tick (sound + haptic) each time a new item reaches the middle.
(() => {
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const D = window.MJ, T = window.TXT, lang = document.documentElement.lang;
  let soundOn = localStorage.getItem('mj-tick') !== 'off', ctx = null;
  const sndBtn = $('[data-sound]');
  const paint = () => sndBtn.setAttribute('aria-pressed', String(soundOn)); paint();
  sndBtn.addEventListener('click', () => { soundOn = !soundOn; localStorage.setItem('mj-tick', soundOn ? 'on' : 'off'); paint(); if (soundOn) tick(1); });
  // A tick is made, not played from a file: 3 ms of filtered noise for the "click" and a 1.9 kHz ping that dies in 30 ms.
  const tick = (strength = 0.6) => {
    if (soundOn) try {
      ctx = ctx || new (window.AudioContext || window.webkitAudioContext)();
      if (ctx.state === 'suspended') ctx.resume();
      const t = ctx.currentTime, g = ctx.createGain(); g.connect(ctx.destination);
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.09 * strength, t + 0.002); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.032);
      const o = ctx.createOscillator(); o.type = 'sine'; o.frequency.setValueAtTime(1900, t); o.frequency.exponentialRampToValueAtTime(1200, t + 0.03); o.connect(g); o.start(t); o.stop(t + 0.04);
      const n = ctx.createBufferSource(), buf = ctx.createBuffer(1, 160, ctx.sampleRate), ch = buf.getChannelData(0);
      for (let i = 0; i < ch.length; i++) ch[i] = (Math.random() * 2 - 1) * (1 - i / ch.length);
      const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 3200; n.buffer = buf; n.connect(f); f.connect(g); n.start(t);
    } catch (e) {}
    if (navigator.vibrate) navigator.vibrate(5); else { const h = $('[data-haptic]'); if (h) h.parentElement.click(); }   // Android: vibration; iPhone: the switch control's own haptic, where Safari allows it
  };
  // One wheel: `track` scrolls on `axis`; the item nearest the middle is "at"; onChange fires when it changes.
  const wheel = (track, axis, onChange) => {
    const items = () => [...track.children];
    let at = -1, raf = 0;
    const read = () => {
      raf = 0; const box = track.getBoundingClientRect(), mid = axis === 'x' ? box.left + box.width / 2 : box.top + box.height / 2;
      let best = 0, bestD = 1e9;
      items().forEach((el, i) => {
        const r = el.getBoundingClientRect(), size = axis === 'x' ? r.width : r.height, c = axis === 'x' ? r.left + r.width / 2 : r.top + r.height / 2;
        const d = Math.abs(c - mid), k = Math.max(0, 1 - d / (size * (axis === 'x' ? 1.25 : 2.4))), e = k * k * (3 - 2 * k);
        if (axis === 'x') { el.style.transform = `translateY(${(1 - e) * 7}%) scale(${0.5 + 0.5 * e})`; el.style.opacity = 0.45 + 0.55 * e; el.style.zIndex = Math.round(e * 10); }
        else { el.style.transform = `scale(${0.72 + 0.28 * e})`; el.style.opacity = 0.3 + 0.7 * e; }
        if (d < bestD) { bestD = d; best = i; }
      });
      if (best !== at) { const first = at < 0; at = best; onChange(at, first); }
    };
    const ask = () => { if (!raf) raf = requestAnimationFrame(read); };
    track.addEventListener('scroll', ask, { passive: true }); addEventListener('resize', ask);
    const go = (i, smooth = true) => { const el = items()[Math.max(0, Math.min(items().length - 1, i))]; if (!el) return; el.scrollIntoView({ behavior: smooth ? 'smooth' : 'instant', block: axis === 'y' ? 'center' : 'nearest', inline: axis === 'x' ? 'center' : 'nearest' }); };
    track.addEventListener('keydown', (e) => {
      const fwd = axis === 'x' ? (getComputedStyle(track).direction === 'rtl' ? 'ArrowLeft' : 'ArrowRight') : 'ArrowDown', back = axis === 'x' ? (fwd === 'ArrowLeft' ? 'ArrowRight' : 'ArrowLeft') : 'ArrowUp';
      if (e.key === fwd) { e.preventDefault(); go(at + 1); } else if (e.key === back) { e.preventDefault(); go(at - 1); }
    });
    return { go, ask, get at() { return at; } };
  };
  // Level 1: the sections.
  const track = $('[data-wheel]'), name = $('[data-name]'), meta = $('[data-meta]');
  const top = wheel(track, 'x', (i, first) => { const s = D[i]; name.textContent = s[lang]; meta.textContent = `${s.items.length} ${T.count} · ${T.frm} ${s.from} ${T.cur}`; if (!first) tick(); });
  $$('.cup', track).forEach((b, i) => b.addEventListener('click', () => (i === top.at ? openSheet() : top.go(i))));
  $$('[data-step]').forEach((b) => b.addEventListener('click', () => top.go(top.at + +b.dataset.step)));
  // The mouse has no flick: dragging the wheel scrolls it.
  let drag = null;
  track.addEventListener('pointerdown', (e) => { if (e.pointerType === 'mouse') drag = { x: e.clientX, left: track.scrollLeft, moved: false }; });
  addEventListener('pointermove', (e) => { if (!drag) return; const dx = e.clientX - drag.x; if (Math.abs(dx) > 4) { drag.moved = true; track.style.scrollSnapType = 'none'; track.scrollLeft = drag.left - dx; } });
  addEventListener('pointerup', () => { if (!drag) return; const m = drag.moved; drag = null; track.style.scrollSnapType = ''; if (m) top.go(top.at); });
  track.addEventListener('click', (e) => { if (drag && drag.moved) e.stopPropagation(); }, true);
  requestAnimationFrame(() => { top.go(0, false); top.ask(); });
  // Level 2: a section's items.
  const sheet = $('[data-sheet]'), names = $('[data-names]'), pic = $('[data-pic]'), nopic = $('[data-nopic]'), price = $('[data-price]'), bag = $('[data-bag]');
  let sec = null, count = 0;
  const inner = wheel(names, 'y', (i, first) => {
    const it = sec.items[i]; if (!it) return;
    price.textContent = `${it.price} ${T.cur}`; sheet.style.setProperty('--bg', it.bg);
    pic.hidden = !it.pic; nopic.hidden = !!it.pic; if (it.pic) { pic.src = it.pic; pic.className = it.cut ? '' : 'photo'; pic.alt = it[lang]; }
    if (!first) tick(0.45);
  });
  const openSheet = () => {
    sec = D[top.at]; $('[data-sheet-name]').textContent = sec[lang];
    names.replaceChildren(...sec.items.map((it) => { const r = document.createElement('div'); r.className = 'row'; r.innerHTML = `<span></span><small>${it.price} ${T.cur}</small>`; r.firstChild.textContent = it[lang]; return r; }));
    $$('.row', names).forEach((r, i) => r.addEventListener('click', () => inner.go(i)));
    sheet.showModal(); tick(1); names.scrollTop = 0; requestAnimationFrame(() => { inner.go(0, false); inner.ask(); });
  };
  $('[data-open]').addEventListener('click', openSheet);
  $('[data-close]').addEventListener('click', () => sheet.close());
  $('[data-add]').addEventListener('click', () => { bag.textContent = ++count; tick(1); });
})();
