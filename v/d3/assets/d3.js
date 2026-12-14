const key = 'mj-order-v1';
const affogato = {
  id: 'coffee-affogato',
  v: 'price-1',
  name: { ar: null, en: 'Affogato' },
  label: null,
  price: 90,
};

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

function showOrder() {
  const count = loadOrder().reduce((total, line) => total + line.qty, 0);
  countLabel.textContent = count;
  orderLink.hidden = count === 0;
  review.href = count ? review.dataset.checkout : '#menu';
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
showOrder();

const lazyPlate = new IntersectionObserver((entries, observer) => {
  for (const entry of entries) {
    if (entry.isIntersecting) {
      observer.unobserve(entry.target);
      prepareReveal(entry.target);
    }
  }
}, { rootMargin: '240px' });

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
lazyPlate.observe(document.querySelector('.juice'));
