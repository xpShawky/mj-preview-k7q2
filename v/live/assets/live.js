/* Martin Juice home page: order storage, the Affogato pour/inside switch, the shelf tabs, links that pick a section. Base D5. */
const key = 'mj-order-v1';
const affogato = { id: 'coffee-affogato', v: 'price-1', name: { ar: null, en: 'Affogato' }, label: null, price: 90 };

function loadOrder() {
  try {
    const lines = JSON.parse(localStorage.getItem(key));
    return Array.isArray(lines) ? lines : [];
  } catch {
    return [];
  }
}

const orderLink = document.querySelector('[data-order]');
const countLabel = document.querySelector('[data-count]');
const review = document.querySelector('[data-review]');
const dock = document.querySelector('[data-dock]');
const dockLabel = document.querySelector('[data-dock-label]');
const dockText = dockLabel.textContent;
let picked = '';

function showOrder() {
  const count = loadOrder().reduce((total, line) => total + (line.qty || 0), 0);
  countLabel.textContent = count;
  orderLink.hidden = count === 0;
  review.href = count ? review.dataset.checkout : '#menu';
  dock.href = count ? dock.dataset.checkout : picked || dock.getAttribute('href');
  dockLabel.textContent = count ? `${dock.dataset.cart} (${count})` : dockText;
}

function showLabel(button, alternate) {
  const [initial, changed] = button.querySelectorAll('span');
  initial.setAttribute('aria-hidden', String(alternate));
  changed.setAttribute('aria-hidden', String(!alternate));
}

const add = document.querySelector('[data-add]');
const feedback = document.querySelector('[data-feedback]');
let reset;
add.addEventListener('click', () => {
  const lines = loadOrder();
  const existing = lines.find(line => line.id === affogato.id && line.v === affogato.v);
  if (existing) existing.qty += 1;
  else lines.push({ ...affogato, qty: 1 });
  try {
    localStorage.setItem(key, JSON.stringify(lines));
  } catch {
    feedback.textContent = add.dataset.error;
    return;
  }
  showOrder();
  showLabel(add, true);
  feedback.textContent = add.dataset.added;
  clearTimeout(reset);
  reset = setTimeout(() => {
    showLabel(add, false);
    feedback.textContent = '';
  }, 1100);
});

window.addEventListener('pageshow', showOrder);
window.addEventListener('storage', event => {
  if (event.key === key || event.key === null) showOrder();
});

/* The Affogato feature: switch between the pour and its parts once both pictures are decoded. */
async function prepareReveal(scene) {
  const button = scene.querySelector('[data-reveal]');
  const caption = scene.querySelector('figcaption');
  const finished = scene.querySelector('.finished');
  const detail = scene.querySelector('.detail');
  try {
    await finished.querySelector('img').decode();
    await detail.querySelector('img').decode();
  } catch {
    return;
  }
  button.disabled = false;
  button.addEventListener('click', () => {
    const on = scene.classList.toggle('inside');
    button.setAttribute('aria-pressed', String(on));
    showLabel(button, on);
    finished.setAttribute('aria-hidden', String(on));
    detail.setAttribute('aria-hidden', String(!on));
    caption.textContent = on ? scene.dataset.inside : scene.dataset.finished;
    caption.classList.remove('caption-in');
    requestAnimationFrame(() => caption.classList.add('caption-in'));
  });
}
prepareReveal(document.querySelector('.coffee'));

/* The shelf: pick a section, its panel opens in place. Tabs pattern; arrow keys follow the reading direction. */
const tabs = [...document.querySelectorAll('.shelf [role=tab]')];
const rtl = document.dir === 'rtl';
function pick(tab, focus) {
  for (const t of tabs) {
    const on = t === tab;
    const pane = document.getElementById(t.getAttribute('aria-controls'));
    t.setAttribute('aria-selected', String(on));
    t.tabIndex = on ? 0 : -1;
    if (on && pane.hidden) {
      pane.hidden = false;
      pane.classList.remove('in');
      void pane.offsetWidth;
      pane.classList.add('in');
    } else if (!on) pane.hidden = true;
  }
  if (focus) tab.focus();
  picked = tab.dataset.href;
  showOrder();
}
tabs.forEach((tab, i) => {
  tab.addEventListener('click', () => pick(tab));
  tab.addEventListener('keydown', e => {
    let n = null;
    if (e.key === 'ArrowRight') n = rtl ? i - 1 : i + 1;
    else if (e.key === 'ArrowLeft') n = rtl ? i + 1 : i - 1;
    else if (e.key === 'Home') n = 0;
    else if (e.key === 'End') n = tabs.length - 1;
    if (n === null) return;
    e.preventDefault();
    n = (n + tabs.length) % tabs.length;
    pick(tabs[n], true);
    tabs[n].scrollIntoView({ block: 'nearest', inline: 'nearest' });
  });
});

/* Header "Fresh juices": open the shelf with fresh juices picked. */
for (const link of document.querySelectorAll('[data-pick]')) {
  link.addEventListener('click', () => {
    const tab = document.getElementById(`t-${link.dataset.pick}`);
    if (tab) {
      pick(tab);
      tab.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    }
  });
}

picked = tabs[0].dataset.href;
showOrder();
