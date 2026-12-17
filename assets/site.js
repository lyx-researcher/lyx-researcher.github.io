"use strict";
const $ = selector => document.querySelector(selector);
const $$ = selector => Array.from(document.querySelectorAll(selector));
const motion = () => !matchMedia("(prefers-reduced-motion: reduce)").matches;

const modeButton = $("#mode");
modeButton.setAttribute("aria-pressed", document.documentElement.dataset.mode === "dark");
modeButton.onclick = () => {
  const dark = document.documentElement.dataset.mode !== "dark";
  document.documentElement.dataset.mode = dark ? "dark" : "light";
  modeButton.setAttribute("aria-pressed", dark);
  try {localStorage.setItem("yx-coupling-theme", document.documentElement.dataset.mode)} catch {}
};

$("#contents").onclick = () => {
  $("#directory").showModal();
  const active = $("#tocList .current");
  if (active) active.scrollIntoView({block:"nearest"});
  else $("#directory").scrollTop = 0;
};
for (const dialog of $$("dialog")) {
  dialog.querySelector("[data-close]").onclick = () => dialog.close();
  dialog.addEventListener("click", e => {
    const rect = dialog.getBoundingClientRect();
    if (e.target.closest("a") || e.clientX < rect.left || e.clientX > rect.right ||
      e.clientY < rect.top || e.clientY > rect.bottom) dialog.close();
  });
}

const viewer = $("#big"), photo = $("#big img");
const wide = $("#big .wide-view"), zoom = $("#big .resize");
function magnify(on, x=.5, y=.5) {
  photo.classList.toggle("pixel", on);
  zoom.textContent = on ? "适合窗口" : "放大细读";
  zoom.setAttribute("aria-pressed", on);
  wide.scrollLeft = photo.offsetWidth*x - wide.clientWidth/2;
  wide.scrollTop = photo.offsetHeight*y - wide.clientHeight/2;
}
zoom.onclick = () => magnify(!photo.classList.contains("pixel"));
photo.onclick = e => {
  const box = photo.getBoundingClientRect();
  magnify(!photo.classList.contains("pixel"), (e.clientX-box.left)/box.width, (e.clientY-box.top)/box.height);
};
document.addEventListener("click", event => {
  const node = event.target.closest("[data-zoom]");
  if (!node) return;
  const image = node.querySelector("img");
  const label = node.dataset.label || image.alt;
  photo.src = node.dataset.src || image.src;
  photo.alt = label;
  viewer.querySelector("p").textContent = label;
  viewer.showModal();
  viewer.scrollTop = 0;
  magnify(false);
});

const links = $$("nav a");
function updateProgress() {
  const ratio = Math.max(0, Math.min(1,scrollY/Math.max(1,document.documentElement.scrollHeight-innerHeight)));
  $("#progress").style.width = ratio * 100 + "%";
  let active = -1;
  links.forEach((a,i) => { if ($(a.hash).getBoundingClientRect().top < 150) active=i; });
  if (ratio >= .997) active = links.length-1;
  links.forEach((a,i) => {
    a.classList.toggle("picked", i === active);
    if (i===active) a.setAttribute("aria-current","location");
    else a.removeAttribute("aria-current");
  });
}
addEventListener("scroll",updateProgress,{passive:true});
addEventListener("resize",updateProgress);
addEventListener("load",updateProgress);
if("ResizeObserver" in window) new ResizeObserver(updateProgress).observe(document.body);
updateProgress();

