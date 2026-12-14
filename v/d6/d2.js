for (const input of document.querySelectorAll(".seam input")) {
  const seam = input.closest(".seam");
  const [before, after] = input.dataset.sides.split("|");
  const update = () => {
    const value = input.valueAsNumber;
    seam.style.setProperty("--p", value);
    input.setAttribute("aria-valuetext", `${before} ${value}%, ${after} ${100 - value}%`);
  };
  input.addEventListener("input", update);
  if (!seam.hasAttribute("data-hint") || navigator.connection?.saveData) continue;
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  let stopped = false;
  for (const type of ["pointerdown", "keydown"]) input.addEventListener(type, () => { stopped = true; });
  addEventListener("load", () => {
    const start = performance.now();
    const animate = (now) => {
      if (stopped || reduced.matches) return;
      const progress = Math.min(1, (now - start) / 900);
      input.value = Math.round(44 + 16 * Math.sin(Math.PI * progress) ** 2);
      update();
      if (progress < 1) requestAnimationFrame(animate);
    };
    requestAnimationFrame(animate);
  }, { once: true });
}

const fresh = document.querySelector(".fresh-media");
const freshLink = document.querySelector(".fresh .pill");
function loadFresh(event) {
  if (event?.skipped) return;
  for (const img of fresh.querySelectorAll("img[data-src]")) {
    img.srcset = img.dataset.srcset;
    img.src = img.dataset.src;
  }
  freshLink.removeEventListener("contentvisibilityautostatechange", loadFresh);
}
if ("ContentVisibilityAutoStateChangeEvent" in window) freshLink.addEventListener("contentvisibilityautostatechange", loadFresh);
else loadFresh();
