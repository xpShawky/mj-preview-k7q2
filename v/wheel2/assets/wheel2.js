// The wheel, sketch 2. One number, the wheel's position p, decides everything: where each cup sits, how large and
// how bright it is, and which one is "in front". A drag moves p; letting go lets it coast and settle on a whole cup.
(() => {
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const D = window.MJ, T = window.TXT, lang = document.documentElement.lang, rtl = document.documentElement.dir === 'rtl', sign = rtl ? -1 : 1;
  const root = $('[data-pickr]'), stage = $('[data-stage]'), ringEl = $('[data-ring]'), big = $('[data-big]'), nameEl = $('[data-name]'), metaEl = $('[data-meta]'), cta = $('[data-cta]'), back = $('[data-back]'), h2 = $('[data-h2]'), curtain = $('[data-curtain]');
  // --- the tick: sound made on the spot, a short vibration where the phone allows it ---
  let soundOn = localStorage.getItem('mj-tick') !== 'off', ctx = null, lastTick = 0;
  const sndBtn = $('[data-sound]'); const paint = () => sndBtn.setAttribute('aria-pressed', String(soundOn)); paint();
  sndBtn.addEventListener('click', () => { soundOn = !soundOn; localStorage.setItem('mj-tick', soundOn ? 'on' : 'off'); paint(); if (soundOn) tick(1, true); });
  const tick = (strength = 0.6, force = false) => {
    const now = performance.now(); if (!force && now - lastTick < 55) return; lastTick = now;       // never more than about 18 a second
    if (soundOn) try {
      ctx = ctx || new (window.AudioContext || window.webkitAudioContext)(); if (ctx.state === 'suspended') ctx.resume();
      const t = ctx.currentTime, g = ctx.createGain(); g.connect(ctx.destination);
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.085 * strength, t + 0.002); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.03);
      const o = ctx.createOscillator(); o.type = 'sine'; o.frequency.setValueAtTime(strength > 0.9 ? 1300 : 1900, t); o.frequency.exponentialRampToValueAtTime(strength > 0.9 ? 900 : 1250, t + 0.03); o.connect(g); o.start(t); o.stop(t + 0.04);
      const n = ctx.createBufferSource(), buf = ctx.createBuffer(1, 150, ctx.sampleRate), ch = buf.getChannelData(0);
      for (let i = 0; i < ch.length; i++) ch[i] = (Math.random() * 2 - 1) * (1 - i / ch.length);
      const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 3200; n.buffer = buf; n.connect(f); f.connect(g); n.start(t);
    } catch (e) {}
    if (navigator.vibrate) navigator.vibrate(strength > 0.9 ? 9 : 5);
  };
  // --- the three shapes: where a cup that is d places away from the front goes ---
  // Rules for every shape (owner, 2026-12-14): two cups never touch or overlap, and a cup is never shown cut: it is
  // faded out before any part of it would cross the stage's edge. H and s are a cup's height and slot width in pixels.
  const along = (a, xs) => { const i = Math.min(xs.length - 2, Math.floor(a)); return xs[i] + (xs[i + 1] - xs[i]) * (a - i); };
  const shapes = {
    // the arc: the cups ride the top of a large wheel; each step out is smaller and a little lower
    a: (d, w, h, n, H, s) => { const a = Math.abs(d); if (a > 2.6) return null; const g = Math.max(16, s * 0.18), k = Math.max(0.5, 1 - 0.32 * a);
      return { x: Math.sign(d) * along(a, [0, 0.84 * s + g, 1.43 * s + 2 * g, 1.93 * s + 3 * g, 2.43 * s + 4 * g]), y: 0.07 * H * Math.pow(a, 1.7), k, r: d * 4, o: a > 2.1 ? 1 - (a - 2.1) / 0.5 : 1, z: 100 - Math.round(a * 20), b: 1 }; },
    // the turntable: five places on a circle seen from above: one in front, two at the sides and higher, two at the back
    // and higher still, each clear of the others; cups further back are smaller and a little dimmer
    b: (d, w, h, n, H, s) => { const a = Math.abs(d), wide = w >= 700, far = wide ? 2 : 1.15; if (a > far + 0.4) return null; const th = d * (2 * Math.PI / 5), depth = (Math.cos(th) + 1) / 2;
      return { x: Math.sin(th) * geo.rx, y: -(1 - Math.cos(th)) * geo.ry, k: 0.4 + 0.6 * Math.pow(depth, 1.1), r: 0, o: a > far ? 1 - (a - far) / 0.4 : 1, z: Math.round(depth * 100), b: 0.82 + 0.18 * depth }; },
    // the dial: small cups on a curve under the thumb, a clear gap between them; the large drink above is a separate picture
    c: (d, w, h, n, H, s) => { const a = Math.abs(d); if (a > 4.5) return null; const bend = w >= 700 ? 0.1 : 0.18, stepPx = s + 18, R = stepPx / bend, th = d * bend;
      return { x: Math.sin(th) * R, y: (1 - Math.cos(th)) * R, k: a < 0.5 ? 1.2 - 0.4 * a : 1, r: d * 5, o: 1, z: 100 - Math.round(a * 10), b: 1 }; },
  };
  // --- the turntable's set: the photograph is placed so its platform sits in the stage, and the ring of cups takes the
  // platform's own ellipse (measured once from each picture), so the cups stand on the stone, not in front of it ---
  const PLATE = { stage_wide: { W: 1536, H: 1024, cx: 0.498, cy: 0.694, a: 0.3125, b: 0.077 }, stage_tall: { W: 1024, H: 1536, cx: 0.503, cy: 0.613, a: 0.444, b: 0.093 } };
  const geo = { rx: 150, ry: 50 };
  const fitPlate = () => { const set = $('.set'), w = stage.clientWidth, h = stage.clientHeight; set.style.backgroundImage = ''; set.style.backgroundSize = ''; set.style.backgroundPosition = ''; stage.style.removeProperty('--base');
    if (variant() !== 'b') return; const key = w >= 700 ? 'stage_wide' : 'stage_tall', m = PLATE[key], src = (window.STAGE || {})[key];
    const k = Math.max(w / m.W, (w >= 700 ? Math.min(w * 0.62, 900) : w * 0.92) / (2 * m.a * m.W)), cy = h * (w >= 700 ? 0.56 : 0.52);
    if (src) { set.style.backgroundImage = `url(${src})`; set.style.backgroundSize = `${(m.W * k).toFixed(0)}px auto`; set.style.backgroundPosition = `${(w / 2 - m.cx * m.W * k).toFixed(0)}px ${(cy - m.cy * m.H * k).toFixed(0)}px`; }
    geo.rx = 0.78 * m.a * m.W * k; geo.ry = 0.74 * m.b * m.H * k; stage.style.setProperty('--base', `${(h - cy - geo.ry).toFixed(0)}px`); };
  // --- the wheel ---
  let items = [], els = [], p = 0, v = 0, target = null, front = -1, raf = 0, last = 0, drag = null, level = 0, sec = null;
  const variant = () => root.dataset.v;
  const rel = (i) => { const n = items.length; let d = i - p; d = ((d + n / 2) % n + n) % n - n / 2; return d; };
  const draw = () => {
    const w = ringEl.clientWidth, h = ringEl.clientHeight, n = items.length, shape = shapes[variant()], H = els[0] ? els[0].offsetHeight : 200, slot = els[0] ? els[0].offsetWidth : 130;
    els.forEach((el, i) => { const s = shape(rel(i), w, h, n, H, slot); if (s) { const room = w / 2 - 4 - (Math.abs(s.x) + s.k * slot / 2); s.o = room <= 0 ? 0 : s.o * Math.min(1, room / 14); }
      if (!s || s.o <= 0.01) { el.style.visibility = 'hidden'; return; }
      el.style.visibility = ''; el.style.transform = `translate3d(calc(-50% + ${(s.x * sign).toFixed(1)}px), ${s.y.toFixed(1)}px, 0) rotate(${(s.r * sign).toFixed(1)}deg) scale(${s.k.toFixed(3)})`;
      el.style.opacity = s.o.toFixed(2); el.style.zIndex = s.z; el.style.filter = s.b < 0.995 ? `brightness(${s.b.toFixed(2)})` : ''; });
    const f = ((Math.round(p) % n) + n) % n; if (f !== front) { const first = front < 0; front = f; onFront(first); }
  };
  const step = (t) => { raf = 0; const dt = Math.min(34, t - last) / 16.7; last = t;
    if (!drag) {
      if (target !== null) { const diff = target - p; p += diff * Math.min(1, 0.22 * dt); if (Math.abs(diff) < 0.003) { p = target; target = null; v = 0; draw(); tick(1, true); return; } }
      else { p += v * dt; v *= Math.pow(0.945, dt); if (Math.abs(v) < 0.02) target = Math.round(p); }
    }
    draw(); if (!drag) kick(); };
  const kick = () => { if (!raf) { last = performance.now(); raf = requestAnimationFrame(step); } };
  const go = (i) => { target = Math.round(p + rel(i)); kick(); };
  const stepPx = () => { const slot = els[0] ? els[0].offsetWidth : 130; return variant() === 'c' ? slot + 18 : slot * 1.15; };
  ringEl.addEventListener('pointerdown', (e) => { drag = { x: e.clientX, p, lx: e.clientX, lt: e.timeStamp, moved: false }; v = 0; target = null; try { ringEl.setPointerCapture(e.pointerId); } catch (x) {} });
  ringEl.addEventListener('pointermove', (e) => { if (!drag) return; const dx = e.clientX - drag.x; if (Math.abs(dx) > 6) drag.moved = true;
    p = drag.p - sign * dx / stepPx(); const dt = Math.max(1, e.timeStamp - drag.lt) / 16.7; v = 0.6 * v + 0.4 * (-sign * (e.clientX - drag.lx) / stepPx() / dt); drag.lx = e.clientX; drag.lt = e.timeStamp; kick(); });
  const release = (e) => { if (!drag) return; const d = drag; drag = null; v = Math.max(-0.9, Math.min(0.9, v));
    if (!d.moved && e.type === 'pointerup') { v = 0; const hit = document.elementFromPoint(e.clientX, e.clientY), cup = hit && hit.closest('.cup'); const i = cup ? els.indexOf(cup) : -1; if (i === front) pick(); else if (i >= 0) go(i); else target = Math.round(p); }
    kick(); };
  ringEl.addEventListener('pointerup', release); ringEl.addEventListener('pointercancel', release);
  ringEl.addEventListener('wheel', (e) => { if (Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return; e.preventDefault(); target = null; v += sign * e.deltaX / 900; kick(); }, { passive: false });
  ringEl.addEventListener('keydown', (e) => { const fwd = rtl ? 'ArrowLeft' : 'ArrowRight', bk = rtl ? 'ArrowRight' : 'ArrowLeft';
    if (e.key === fwd) { e.preventDefault(); go(front + 1); } else if (e.key === bk) { e.preventDefault(); go(front - 1 + items.length); } else if (e.key === 'Enter') pick(); });
  addEventListener('resize', () => { fitPlate(); draw(); });
  // --- what is in front ---
  const onFront = (first) => { const it = items[front]; if (!it) return;
    root.style.setProperty('--tint', it.bg); nameEl.textContent = it[lang];
    if (level === 0) { metaEl.textContent = `${it.items.length} ${T.count} · ${T.frm} ${it.from} ${T.cur}`; cta.textContent = T.open; }
    else { metaEl.textContent = `${it.price} ${T.cur}` + (it.kind === 'temp' ? ` · ${T.temp}` : ''); cta.textContent = `${T.add} · ${it.price} ${T.cur}`; }
    big.src = it.pic; big.className = 'big' + (it.kind === 'photo' ? ' photo' : '');
    if (!first) tick(); };
  const fill = (list, startAt = 0) => { items = list; front = -1; p = startAt; v = 0; target = null;
    els = list.map((it) => { const el = document.createElement('div'); el.className = 'cup ' + it.kind; const im = new Image(); im.src = it.pic; im.alt = ''; im.decoding = 'async'; el.append(im); return el; });
    ringEl.replaceChildren(...els); draw(); };
  const pick = () => { if (level === 0) { sec = front; level = 1; back.hidden = false; h2.textContent = D[sec][lang]; tick(1, true); fill(D[sec].items); } else { tick(1, true); cta.animate([{ scale: 1 }, { scale: 1.06 }, { scale: 1 }], 220); } };
  cta.addEventListener('click', pick);
  back.addEventListener('click', () => { level = 0; back.hidden = true; h2.textContent = h2.dataset.title; fill(D, sec || 0); tick(0.6, true); });
  h2.dataset.title = h2.textContent;
  $$('[data-set]').forEach((b) => b.addEventListener('click', () => { root.dataset.v = b.dataset.set; history.replaceState(null, '', '?v=' + b.dataset.set); fitPlate(); draw(); tick(0.6, true); }));
  const want = new URLSearchParams(location.search).get('v'); if (shapes[want]) root.dataset.v = want;
  fitPlate();
  // --- together, not one after another: the wheel is covered until the front cup and its two neighbours are decoded,
  // 0.7 s at most; the cups further round are already loading behind them ---
  fill(D);
  const ready = Promise.all([0, 1, D.length - 1].map((i) => { const im = new Image(); im.src = D[i].pic; return im.decode ? im.decode().catch(() => {}) : Promise.resolve(); }));
  Promise.race([ready, new Promise((r) => setTimeout(r, 700))]).then(() => { curtain.classList.add('gone'); draw(); });
})();
