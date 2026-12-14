(() => {
  const $ = (selector) => document.querySelector(selector);
  const html = document.documentElement;
  const { sections, images, byHour, words } = JSON.parse($('#wheel-data').textContent);
  const params = new URLSearchParams(location.search);
  const lang = html.lang, sign = html.dir === 'rtl' ? -1 : 1;
  const stage = $('.stage[data-stage]'), ring = $('[data-ring]'), room = $('.pickr');
  const home = html.hasAttribute('data-home');
  const heading = $('[data-h2]'), name = $('[data-name]');
  const meta = $('[data-meta]'), cta = $('[data-cta]'), back = $('[data-back]');
  const all = $('[data-all]'), groupBar = $('[data-groups]');
  const stageButtons = [...document.querySelectorAll('[data-stage-mode]')];
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const wide = matchMedia('(min-width: 900px)');
  const asset = '/mj-preview-k7q2/v/wheel3/assets/';
  const sectionTitle = heading.textContent;
  const wrap = (value, size) => ((value % size) + size) % size;
  const read = (key) => {
    try { return localStorage.getItem(key); } catch { return null; }
  };
  const remember = (key, value) => {
    try { localStorage.setItem(key, value); } catch { /* storage is optional */ }
  };
  const decode = (img) => {
    if (img.decode) return img.decode().then(() => true, () => false);
    if (img.complete) return Promise.resolve(img.naturalWidth > 0);
    return new Promise((resolve) => {
      img.addEventListener('load', () => resolve(true), { once: true });
      img.addEventListener('error', () => resolve(false), { once: true });
    });
  };

  function syncStage() {
    const search = new URLSearchParams(location.search);
    const value = search.get('s');
    html.dataset.stage = ['1', '2', '3'].includes(value) ? value :
      home && search.get('h') === '3' ? '2' : '1';
    for (const button of stageButtons) {
      button.setAttribute('aria-pressed', String(button.dataset.stageMode === html.dataset.stage));
    }
  }
  for (const button of stageButtons) button.addEventListener('click', () => {
    if (html.dataset.stage === button.dataset.stageMode) return;
    const url = new URL(location.href);
    url.searchParams.set('s', button.dataset.stageMode);
    history.pushState(null, '', url);
    syncStage();
    document.dispatchEvent(new Event('mj:preview-change'));
  });
  addEventListener('popstate', syncStage);
  document.addEventListener('mj:preview-change', syncStage);
  syncStage();

  function openWithLogo() {
    const cover = $('[data-cover]'), mark = $('[data-mark]'), fill = $('[data-fill]');
    const topLogo = $('[data-top-logo]');
    const previous = read('mj-wheel3-opening');
    const forced = params.get('open');
    const move = ['1', '2', '3'].includes(forced) ? forced : ({ '1': '2', '2': '3', '3': '1' }[previous] || '1');
    remember('mj-wheel3-opening', move);
    cover.dataset.move = move;
    const forcedHour = params.get('hour');
    const demoHour = /^(?:[01]?[0-9]|2[0-3])$/.test(forcedHour ?? '');
    const hour = demoHour ? Number(forcedHour) : new Date().getHours();
    const lastSection = sections.find(({ id }) => id === read('mj-wheel3-section'));
    const timeColor = byHour[hour < 12 ? 0 : hour < 18 ? 1 : 2];
    cover.style.setProperty('--drink', ((!demoHour && lastSection) ? lastSection.color : timeColor));
    const slow = params.get('slow') === '1';
    const demoStart = performance.now();
    const pour = () => {
      if (html.hasAttribute('data-opening') && !reduced.matches) cover.setAttribute('data-pouring', '');
    };
    const pourTimer = setTimeout(pour, slow ? 0 : 150);
    const meter = (fraction) => {
      if (!html.hasAttribute('data-opening')) return;
      // The lockup's wordmark ink spans y=38.75 to 237.25 in the 275-unit viewBox.
      const surface = 87 - 73.5 * fraction;
      const tilt = 3 * Math.sin(Math.PI * fraction);
      fill.style.setProperty('--left', (surface - tilt) + '%');
      fill.style.setProperty('--right', (surface + tilt) + '%');
      mark.setAttribute('aria-valuenow', Math.round(fraction * 100));
    };

    window.dockOpening = () => {
      clearTimeout(pourTimer);
      html.setAttribute('data-docking', '');
      meter(1);
      mark.setAttribute('aria-hidden', 'true');
      const easing = getComputedStyle(cover).getPropertyValue('--settle').trim();
      let flight, reveal, toOfficial;
      const finish = () => {
        clearTimeout(toOfficial);
        cover.removeAttribute('data-pouring');
        html.removeAttribute('data-docking');
        flight?.cancel();
        reveal?.cancel();
        removeEventListener('resize', finish);
        reduced.removeEventListener('change', finish);
      };
      if (!mark.animate) {
        finish();
      } else if (reduced.matches) {
        // The mark stays put while the content and header return.
        cover.removeAttribute('data-pouring');
        reveal = cover.animate({ opacity: [1, 0] }, { duration: 150, easing, fill: 'forwards' });
        reveal.onfinish = finish;
      } else {
        const from = mark.getBoundingClientRect(), to = topLogo.getBoundingClientRect();
        reveal = cover.firstElementChild.animate({ opacity: [1, 0] },
                                                { duration: 220, easing, fill: 'forwards' });
        flight = mark.animate([
          { transform: 'none' },
          { transform: 'translate(' + (to.left - from.left) + 'px,' + (to.top - from.top) +
              'px) scale(' + (to.width / from.width) + ',' + (to.height / from.height) + ')' },
        ], { duration: 350, easing, fill: 'forwards' });
        const showOfficial = () => cover.setAttribute('data-arriving', '');
        if (cover.hasAttribute('data-pouring')) toOfficial = setTimeout(showOfficial, 60);
        else showOfficial();
        flight.onfinish = finish;
      }
      if (flight || reveal) {
        addEventListener('resize', finish);
        reduced.addEventListener('change', finish);
      }
    };

    return (tasks) => {
      if (!html.hasAttribute('data-opening')) return Promise.resolve();
      let done = 0;
      return Promise.all(tasks.map(async (task, index) => {
        await task;
        // The demo spreads completed work across 2.5 seconds. Live progress only counts actual work.
        if (slow) {
          const showAt = demoStart + 2500 * (index + 1) / tasks.length;
          await new Promise((resolve) => setTimeout(resolve, Math.max(0, showAt - performance.now())));
        }
        meter(++done / tasks.length);
      })).then(window.releaseOpening);
    };
  }
  const waitForLogo = openWithLogo();

  // The original sketch's tick, rate-limited and activated by wheel input.
  const snd = $('[data-sound]');
  let soundOn = read('mj-tick') !== 'off', audio, lastTick = -Infinity;
  const paintSound = () => snd.setAttribute('aria-pressed', String(soundOn));
  paintSound();
  function tick(strength = 0.6) {
    const now = performance.now();
    if (now - lastTick < 55) return;
    lastTick = now;
    if (soundOn && navigator.userActivation?.hasBeenActive) {
      try {
        audio ||= new (window.AudioContext || window.webkitAudioContext)();
        if (audio.state === 'suspended') audio.resume().catch(() => {});
        const t = audio.currentTime, gain = audio.createGain(), tone = audio.createOscillator();
        gain.connect(audio.destination);
        gain.gain.setValueAtTime(0.0001, t);
        gain.gain.exponentialRampToValueAtTime(0.085 * strength, t + 0.002);
        gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.03);
        tone.frequency.setValueAtTime(strength > 0.9 ? 1300 : 1900, t);
        tone.frequency.exponentialRampToValueAtTime(strength > 0.9 ? 900 : 1250, t + 0.03);
        tone.connect(gain);
        tone.start(t);
        tone.stop(t + 0.04);
        const noise = audio.createBufferSource(), buffer = audio.createBuffer(1, 150, audio.sampleRate);
        const channel = buffer.getChannelData(0), band = audio.createBiquadFilter();
        for (let i = 0; i < channel.length; i++) channel[i] = (Math.random() * 2 - 1) * (1 - i / channel.length);
        band.type = 'bandpass';
        band.frequency.value = 3200;
        noise.buffer = buffer;
        noise.connect(band).connect(gain);
        noise.start(t);
      } catch { /* the wheel still works without audio */ }
    }
    if (navigator.userActivation?.hasBeenActive) navigator.vibrate?.(strength > 0.9 ? 9 : 5);
  }
  snd.addEventListener('click', () => {
    soundOn = !soundOn;
    paintSound();
    remember('mj-tick', soundOn ? 'on' : 'off');
    if (soundOn) tick(1);
  });

  let items = [], cups = [], p = 0, v = 0, target = null, front = -1;
  let frame = 0, last = 0, drag = null, section = null, motion = 1;
  const initialSection = home ? Math.max(0, sections.findIndex(({ id }) => id === 'milk-shake')) : 0;
  const dim = {
    '0': [[1, 1, 1], [1, 1, 1]],
    '1': [[1, 0.92, 0.84], [1, 0.98, 0.94]],
    '2': [[1, 0.82, 0.70], [1.04, 0.94, 0.87]],
  }[html.dataset.dim];
  const relative = (index) => wrap(index - p + items.length / 2, items.length) - items.length / 2;
  const along = (a, values) => {
    const i = Math.min(values.length - 2, Math.floor(a));
    return values[i] + (values[i + 1] - values[i]) * (a - i);
  };
  const pictureFor = (key) => {
    const [avif, webp] = images[key], picture = document.createElement('picture'), im = new Image();
    im.alt = '';
    im.decoding = 'async';
    if (avif) {
      const source = document.createElement('source');
      source.type = 'image/avif';
      source.srcset = asset + avif;
      picture.append(source);
    }
    im.src = asset + webp;
    picture.append(im);
    return { picture, im };
  };
  function loadCup(cup) {
    if (cup.ready) return cup.ready;
    const { item, element, floor, cast } = cup;
    if (!item.pic) return cup.ready = Promise.resolve(true);
    const { picture, im } = pictureFor(item.pic);
    element.append(picture);
    cast.src = asset + images[item.pic][2];
    const photo = decode(im).then((ok) => {
      if (ok) element.classList.add('ready');
      return ok;
    });
    Promise.all([photo, decode(cast)]).then(([ok]) => {
      if (ok) floor.classList.add('ready');
    });
    return cup.ready = photo;
  }
  function nearby(list, index, radius) {
    const indices = [index];
    for (let offset = 1; offset <= radius; offset++) {
      indices.push(wrap(index + offset, list.length), wrap(index - offset, list.length));
    }
    return [...new Set(indices)].map((i) => list[i]);
  }
  function prepareFirst() {
    if (home) return [];
    const visible = cups.filter(({ element }) => element.style.visibility !== 'hidden').length;
    const radius = Math.floor(visible / 2) + 1;
    return nearby(cups, front, radius).map(loadCup);
  }
  function idle(work) {
    if (window.requestIdleCallback) requestIdleCallback(work, { timeout: 500 });
    else setTimeout(work, 80);
  }
  let prefetched;
  let preloadRun = 0;
  function prepareSection() {
    if (home || section !== null) return;
    const selected = items[front];
    idle(() => {
      if (section !== null || items[front] !== selected || prefetched === selected) return;
      prefetched = selected;
      nearby(selected.items, 0, wide.matches ? 2 : 1).forEach((item) => {
        if (!item.pic) return;
        const { picture } = pictureFor(item.pic);
        // Detached pictures request the same formats used when the section opens.
        decode(picture.lastElementChild);
      });
    });
  }
  function prepareRest() {
    if (home || section !== null) return;
    const run = ++preloadRun;
    const loadNext = () => {
      if (run !== preloadRun || section !== null || drag || frame) return;
      const next = cups.filter(cup => !cup.ready).map(cup => ({ cup, d: relative(cups.indexOf(cup)) }))
        .sort((a, b) => Math.abs(a.d) - Math.abs(b.d) || motion * (b.d - a.d))[0];
      if (next) loadCup(next.cup).then(() => idle(loadNext));
    };
    idle(loadNext);
  }

  function onFront(first) {
    const item = items[front];
    name.textContent = item[lang];
    const tone = (section === null ? item : sections[section]).room;
    for (const [part, colour] of Object.entries(tone)) {
      room.style.setProperty('--section-' + part, colour);
    }
    if (section === null) {
      meta.textContent = item.items.length + ' ' + words.count + ' · ' + words.frm + ' ' + item.from + ' ' + words.cur +
        (item.kind === 'photo' ? ' · ' + words.source : '');
      cta.textContent = words.open;
    } else {
      meta.textContent = item.price + ' ' + words.cur + (item.standin ? ' · ' + words.source : '');
      cta.textContent = words.add + ' · ' + item.price + ' ' + words.cur;
    }
    if (html.hasAttribute('data-open')) prepareSection();
    if (!first) tick();
  }

  function draw() {
    if (!cups.length) return;
    const width = ring.clientWidth, height = cups[0].element.offsetHeight, slot = cups[0].element.offsetWidth;
    const gap = Math.max(16, slot * 0.18);
    const arc = [0, 0.84 * slot + gap, 1.43 * slot + 2 * gap, 1.93 * slot + 3 * gap];
    const visible = [];
    cups.forEach((cup, i) => {
      const distance = relative(i), a = Math.abs(distance);
      const { element, floor, cast, item } = cup;
      if (a >= 2.6) {
        element.style.visibility = floor.style.visibility = 'hidden';
        return;
      }
      const x = sign * Math.sign(distance) * along(a, arc);
      const y = 0.07 * height * Math.min(a, 2) ** 1.7;
      const k = Math.max(0.5, 1 - 0.32 * a);
      const angle = sign * distance * 4;
      const tilt = angle * Math.PI / 180;
      const [, , , ratio, baseX, baseY, baseWidth] = images[item.pic] ?? [null, null, null, 1, .5, 1, 0];
      const imageHeight = Math.min(height, slot / ratio);
      const imageWidth = imageHeight * ratio;
      const half = k * imageWidth / 2 * Math.cos(tilt);
      const lean = k * imageHeight * Math.sin(tilt);
      const left = x - half + Math.min(0, lean), right = x + half + Math.max(0, lean);
      const margin = Math.min(width / 2 - 4 - (Math.abs(x) + k * slot / 2),
                              left + width / 2 - 4, width / 2 - 4 - right);
      const opacity = Math.max(0, Math.min(1, margin / 14)) * (a > 2.1 ? 1 - (a - 2.1) / 0.5 : 1);
      if (opacity <= 0.01) {
        element.style.visibility = floor.style.visibility = 'hidden';
        return;
      }
      loadCup(cup);
      element.style.visibility = floor.style.visibility = '';
      element.style.opacity = floor.style.opacity = opacity.toFixed(3);
      element.style.transform = 'translate3d(calc(-50% + ' + x + 'px), ' + y + 'px, 0) rotate(' + angle + 'deg) scale(' + k + ')';
      element.style.zIndex = 100 - Math.round(a * 20);
      const light = Math.min(2, a);
      element.style.filter = 'brightness(' + along(light, dim[0]) + ') saturate(' +
        along(light, dim[1]) + ')';
      // Project the traced foot through the cup's rotation. The light itself stays fixed in the room.
      const footX = imageWidth * (baseX - 0.5), footY = imageHeight * (baseY - 1);
      const shadowX = x + k * (footX * Math.cos(tilt) - footY * Math.sin(tilt));
      const shadowY = y + k * (footX * Math.sin(tilt) + footY * Math.cos(tilt));
      const scale = k * imageHeight / 100;
      floor.style.transform = 'translate3d(' + shadowX + 'px,' + shadowY + 'px,0) scale(' + scale + ')';
      floor.style.setProperty('--foot', baseWidth * 100 + 'px');
      cast.style.opacity = along(light, [0.28, 0.16, 0.10]);
      visible.push({ x, floor, left, right, shadowX, scale });
    });
    visible.sort((a, b) => a.x - b.x);
    visible.forEach(({ floor, shadowX, scale }, i) => {
      const left = ((visible[i - 1]?.right ?? -width / 2) + 2 - shadowX) / scale;
      const right = ((visible[i + 1]?.left ?? width / 2) - 2 - shadowX) / scale;
      floor.style.setProperty('--cast-left', (left + 65) + 'px');
      floor.style.setProperty('--cast-right', (right + 65) + 'px');
      floor.style.clipPath = 'polygon(' + left + 'px -30px,' + right + 'px -30px,' +
        right + 'px 30px,' + left + 'px 30px)';
    });
    const index = wrap(Math.round(p), items.length);
    if (index !== front) {
      const first = front < 0;
      front = index;
      onFront(first);
    }
  }
  function fill(list, start = 0) {
    cancelAnimationFrame(frame);
    frame = 0;
    items = list;
    front = -1;
    p = start;
    v = 0;
    target = null;
    drag = null;
    cups = list.map((item) => {
      const element = document.createElement('div'), floor = document.createElement('div');
      const layers = document.createElement('div'), cast = new Image();
      const ambient = document.createElement('span'), contact = document.createElement('span');
      element.className = 'cup ' + item.kind;
      if (item.kind === 'photo') element.style.setProperty('--image-ratio', images[item.pic][3]);
      if (item.kind === 'text') element.textContent = item[lang];
      floor.className = 'floor-shadow';
      floor.setAttribute('aria-hidden', 'true');
      layers.className = 'shadow-layers';
      cast.className = 'cast';
      cast.alt = '';
      ambient.className = 'ambient';
      contact.className = 'contact';
      layers.append(cast, ambient, contact);
      floor.append(layers);
      return { item, element, floor, cast };
    });
    ring.replaceChildren(...cups.flatMap(({ element, floor }) => [floor, element]));
    draw();
    return prepareFirst();
  }

  function kick() {
    if (!frame) {
      last = performance.now();
      frame = requestAnimationFrame(step);
    }
  }
  function step(t) {
    frame = 0;
    const dt = Math.min(34, t - last) / 16.7;
    last = t;
    if (target !== null) {
      const diff = target - p;
      if (Math.abs(diff) < 0.003 || reduced.matches) {
        p = wrap(target, items.length);
        target = null;
        v = 0;
        draw();
        tick(1);
        prepareRest();
        return;
      }
      p += diff * Math.min(1, 0.22 * dt);
    } else {
      p += v * dt;
      v *= Math.pow(0.945, dt);
      if (Math.abs(v) < 0.02 || reduced.matches) target = Math.round(p);
    }
    draw();
    frame = requestAnimationFrame(step);
  }
  const go = (index) => {
    target = Math.round(p + relative(index));
    motion = Math.sign(target - p) || motion;
    kick();
  };
  function showGroups(selected) {
    groupBar.replaceChildren();
    groupBar.hidden = !selected?.groups.length;
    if (groupBar.hidden) return;
    const choices = [{ id: 'all', [lang]: words.everything }, ...selected.groups];
    for (const group of choices) {
      const button = document.createElement('button');
      button.type = 'button';
      button.dataset.group = group.id;
      button.textContent = group[lang];
      button.setAttribute('aria-pressed', String(group.id === 'all'));
      button.addEventListener('click', () => {
        if (button.getAttribute('aria-pressed') === 'true') return;
        groupBar.querySelector('[aria-pressed="true"]').setAttribute('aria-pressed', 'false');
        button.setAttribute('aria-pressed', 'true');
        fill(group.items ? selected.items.filter(({ id }) => group.items.includes(id)) : selected.items);
        tick();
      });
      groupBar.append(button);
    }
  }
  function pick() {
    if (!items.length) return;
    if (section !== null) {
      if (home) document.dispatchEvent(new CustomEvent('mj:wheel-add', { detail: items[front] }));
      tick(1);
      if (!reduced.matches) cta.animate([{ transform: 'scale(.97)' }, { transform: 'none' }], 160);
      return;
    }
    section = front;
    const selected = sections[section];
    remember('mj-wheel3-section', selected.id);
    back.hidden = false;
    heading.textContent = selected[lang];
    all.href = '/' + lang + '/' + selected.id + '/?look=rounds#items';
    all.textContent = words.section_list;
    showGroups(selected);
    tick(1);
    fill(selected.items);
  }

  ring.addEventListener('pointerdown', (e) => {
    if (!items.length || !e.isPrimary || e.button !== 0) return;
    cancelAnimationFrame(frame);
    frame = 0;
    drag = { id: e.pointerId, x: e.clientX, p, lastX: e.clientX, time: e.timeStamp, moved: false };
    target = null;
    v = 0;
    ring.setPointerCapture(e.pointerId);
  });
  ring.addEventListener('pointermove', (e) => {
    if (drag?.id !== e.pointerId) return;
    const dx = e.clientX - drag.x, stride = cups[0].element.offsetWidth * 1.15;
    if (Math.abs(dx) > 6) drag.moved = true;
    if (!drag.moved) return;
    p = drag.p - sign * dx / stride;
    const dt = Math.max(1, e.timeStamp - drag.time) / 16.7;
    v = 0.6 * v + 0.4 * (-sign * (e.clientX - drag.lastX) / stride / dt);
    motion = Math.sign(v) || motion;
    drag.lastX = e.clientX;
    drag.time = e.timeStamp;
    draw();
  });
  function release(e) {
    if (drag?.id !== e.pointerId) return;
    const moved = drag.moved;
    if (e.timeStamp - drag.time > 80 || e.type !== 'pointerup') v = 0;
    else v = Math.max(-0.9, Math.min(0.9, v));
    drag = null;
    if (!moved && e.type === 'pointerup') {
      v = 0;
      const hit = document.elementFromPoint(e.clientX, e.clientY)?.closest('.cup');
      const index = cups.findIndex(({ element }) => element === hit);
      if (index === front) return pick();
      if (index >= 0) return go(index);
      target = Math.round(p);
    }
    kick();
  }
  ring.addEventListener('pointerup', release);
  ring.addEventListener('pointercancel', release);
  ring.addEventListener('lostpointercapture', release);
  ring.addEventListener('wheel', (e) => {
    if (!items.length || Math.abs(e.deltaX) <= Math.abs(e.deltaY) || drag) return;
    e.preventDefault();
    target = null;
    v += sign * e.deltaX / 900;
    motion = Math.sign(v) || motion;
    kick();
  }, { passive: false });
  ring.addEventListener('keydown', (e) => {
    if (!items.length) return;
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
      e.preventDefault();
      go((target ?? front) + sign * (e.key === 'ArrowRight' ? 1 : -1));
    } else if (e.key === 'Enter') {
      e.preventDefault();
      pick();
    }
  });
  addEventListener('resize', () => {
    draw();
    prepareFirst();
  });
  cta.addEventListener('click', pick);
  back.addEventListener('click', () => {
    const index = section;
    section = null;
    back.hidden = true;
    heading.textContent = sectionTitle;
    all.href = '/' + lang + '/menu/?look=rounds';
    all.textContent = words.all;
    showGroups(null);
    fill(sections, index);
    ring.focus({ preventScroll: true });
    prepareRest();
    tick();
  });

  const fonts = document.fonts?.ready;
  if (home) {
    const tasks = [...document.querySelectorAll('[data-hero-image]')].map(decode);
    waitForLogo([...tasks, fonts]);
    const start = () => {
      observer.disconnect();
      if (!items.length) fill(sections, initialSection);
    };
    const observer = new IntersectionObserver((entries) => {
      if (entries.some((entry) => entry.isIntersecting)) start();
    }, { rootMargin: '65px' });
    observer.observe(stage);
    ring.addEventListener('focus', start, { once: true });
    cta.addEventListener('focus', start, { once: true });
  } else {
    const dayPlate = html.dataset.stage === '1' ? [decode($('[data-stage-image]'))] : [];
    waitForLogo([...dayPlate, ...fill(sections), fonts]);
  }
  const afterRelease = () => {
    prepareRest();
    prepareSection();
  };
  if (html.hasAttribute('data-open')) afterRelease();
  else {
    const observer = new MutationObserver(() => {
      observer.disconnect();
      afterRelease();
    });
    observer.observe(html, { attributeFilter: ['data-open'] });
  }
})();