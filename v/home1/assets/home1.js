(() => {
  const html = document.documentElement;
  const $ = (selector) => document.querySelector(selector);
  const modes = [...document.querySelectorAll('[data-mode]')];
  const languageLinks = [...document.querySelectorAll('[data-lang]')];
  const hero = $('[data-hero-art]');
  const wide = matchMedia('(min-width: 700px)');
  const categories = $('[data-home-categories]'), feature = $('[data-home-feature]');

  function placeFeature() {
    if (wide.matches) categories.after(feature);
    else categories.before(feature);
  }
  wide.addEventListener('change', placeFeature);
  placeFeature();

  function syncUrl() {
    const params = new URLSearchParams(location.search);
    for (const mode of modes) {
      params.set('h', mode.dataset.mode);
      mode.href = '?' + params;
      mode.dataset.ready = '';
      if (mode.dataset.mode === html.dataset.hero) mode.setAttribute('aria-current', 'true');
      else mode.removeAttribute('aria-current');
    }
    for (const link of languageLinks) link.search = location.search;
  }

  function switchHero() {
    const value = new URLSearchParams(location.search).get('h');
    const mode = ['2', '3'].includes(value) ? value : '1';
    if (html.dataset.hero !== mode) {
      html.dataset.hero = mode;
      hero.replaceChildren($('#hero-' + mode).content.cloneNode(true));
    }
    syncUrl();
  }
  for (const mode of modes) mode.addEventListener('click', (event) => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    if (mode.dataset.mode === html.dataset.hero) return;
    history.pushState(null, '', mode.href);
    switchHero();
    document.dispatchEvent(new Event('mj:preview-change'));
  });
  addEventListener('popstate', switchHero);
  document.addEventListener('mj:preview-change', syncUrl);
  syncUrl();

  // Use the same cart and first-variant shape as the site's menu.
  const cart = 'mj-order-v1';
  const count = $('[data-cart-count]');
  const readCart = () => {
    try {
      const lines = JSON.parse(localStorage.getItem(cart));
      return Array.isArray(lines) ? lines : [];
    } catch {
      return [];
    }
  };
  const paintCart = (lines = readCart()) => {
    count.textContent = lines.reduce((sum, line) => sum + (Number(line.qty) || 0), 0);
  };
  document.addEventListener('mj:wheel-add', ({ detail: item }) => {
    const lines = readCart();
    const { id, v, ar, en, price, label } = item;
    const same = lines.find((line) => line.id === id && line.v === v);
    if (same) same.qty += 1;
    else lines.push({ id, v, name: { ar, en }, price, label, qty: 1 });
    try {
      localStorage.setItem(cart, JSON.stringify(lines));
      paintCart(lines);
    } catch {
      // The existing checkout needs persistent browser storage.
      const message = html.lang === 'ar' ? 'السلة محتاجة تخزين المتصفح.' : 'The cart needs browser storage.';
      count.setAttribute('aria-label', message);
    }
  });
  addEventListener('storage', (event) => { if (event.key === cart || event.key === null) paintCart(); });
  addEventListener('pageshow', () => paintCart());
  paintCart();

  let prompt;
  const install = $('[data-install]');
  const help = $('[data-install-help]');
  const installed = $('[data-installed]');
  const finishInstall = () => {
    install.disabled = true;
    help.hidden = true;
    installed.hidden = false;
  };
  addEventListener('beforeinstallprompt', (event) => {
    event.preventDefault();
    prompt = event;
  });
  addEventListener('appinstalled', finishInstall);
  if (matchMedia('(display-mode: standalone)').matches || navigator.standalone) finishInstall();
  install.addEventListener('click', async () => {
    if (!prompt) {
      help.hidden = !help.hidden;
      return;
    }
    const current = prompt;
    prompt = null;
    try {
      await current.prompt();
      const choice = await current.userChoice;
      if (choice.outcome === 'accepted') finishInstall();
    } catch {
      help.hidden = false;
    }
  });
})();
