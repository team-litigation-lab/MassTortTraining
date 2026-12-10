/* ============================================================
   📐 One screen, no scrolling: long content is paged, never scrolled, and type stays big.
   After each render, every fixed-height panel is checked. If its content is taller than the panel:
     1. the content is scaled down a little (CSS zoom, never below the panel's floor, so type stays big and bold);
     2. if it still does not fit, it is split into pages with ◀ Page 1 of N ▶ at the panel's foot
        (a work document by its lines, a list or a facts panel by its blocks).
   Panels: the case desk's document pane, the task side, the digest facts panel, the Know Your Tools tab, a pop-up's body, the stage body.
   Panels never scroll (css/mt-fit.css). Visual layer only: no route, state, storage key or scoring is touched.
   ============================================================ */
(function(){
"use strict";
const STEP = 0.02;
// panel → its zoom floor, and what it is paged by (lines of a document, or blocks)
// outer panels first, then the panels inside them (fitting an outer panel resets what is inside it)
const PANELS = [
  { sel: ".stage-body", min: 0.8, items: ".tools-grid > *, .ho-list > *" },
  { sel: ".overlay-body", min: 0.9, items: ".overlay-body > * > li, .overlay-body > * > .sm-item, .overlay-body > *:not(ol):not(ul)" },
  { sel: ".obj-wrap", min: 0.6 },
  { sel: ".ag-list", min: 0.62 },
  { sel: ".ag-focus", min: 0.75 },
  { sel: ".stage-done .done-box", min: 0.75 },
  { sel: ".tools-body", min: 0.9, items: ".tools-grid > *" },
  { sel: ".dg-info", min: 0.9, items: ".dg-chip, .dg-latest, .dg-fact, .dg-sum, .dg-secs > b, .dg-secs > button" },
  { sel: ".px-work", min: 0.8, items: ".px-opts > .px-opt, .px-order > li" },   // long answer choices are paged; the question, feedback and Next stay
  { sel: ".px-pane", min: 0.9, lines: ".px-doc pre", items: ".px-task > *" }
];
const pageOf = {};           // a panel's paging key -> its current page
let busy = false, queued = false;

const px = (v) => parseFloat(v) || 0;
const room = (c) => { const s = getComputedStyle(c); return c.clientHeight - px(s.paddingTop) - px(s.paddingBottom); };
const kids = (c) => [...c.children].filter((k) => !k.classList.contains("fit-nav") && getComputedStyle(k).position !== "absolute" && getComputedStyle(k).display !== "none");
function contentHeight(c){
  const ks = [...c.children].filter((k) => getComputedStyle(k).position !== "absolute" && getComputedStyle(k).display !== "none"); if(!ks.length) return 0;
  const top = c.getBoundingClientRect().top + c.clientTop + px(getComputedStyle(c).paddingTop);
  return Math.max(...ks.map((k) => k.getBoundingClientRect().bottom + px(getComputedStyle(k).marginBottom))) - top;
}
const fits = (c) => contentHeight(c) <= room(c) + 2 && c.scrollHeight <= c.clientHeight + 2;
const setZoom = (c, z) => kids(c).forEach((k) => { k.style.zoom = z >= 1 ? "" : String(z); });

function reset(c){
  c.querySelectorAll(".fit-nav").forEach((n) => n.remove());
  c.querySelectorAll("[data-fit-hidden]").forEach((e) => { e.style.display = ""; e.removeAttribute("data-fit-hidden"); });
  c.querySelectorAll("pre[data-full]").forEach((p) => { p.textContent = p.dataset.full; });
  setZoom(c, 1);
}
function nav(c, key, p, n, into){
  const el = document.createElement(into ? "span" : "div");
  el.className = "fit-nav" + (into ? " fit-nav-in" : "");
  el.innerHTML = `<button type="button" aria-label="Previous page" ${p === 0 ? "disabled" : ""}>◀</button><b>Page ${p + 1} of ${n}</b><button type="button" aria-label="Next page" ${p === n - 1 ? "disabled" : ""}>▶</button>`;
  const [a, b] = el.querySelectorAll("button");
  a.onclick = () => { pageOf[key] = p - 1; fitAll(); };
  b.onclick = () => { pageOf[key] = p + 1; fitAll(); };
  (into || c).appendChild(el);
  return el;
}
const keyOf = (c) => (c.querySelector(".px-doc-h, .px-task h4, .dg-title, .tool-card b, .px-q, h1, h2, h3, h4") || c).textContent.slice(0, 80) + "|" + c.className;

// a document: pages of its lines
function pageLines(c, pre){
  const full = pre.dataset.full || pre.textContent; pre.dataset.full = full;
  const lines = full.split("\n"), key = keyOf(c) + "|" + full.length;
  const head = c.querySelector(".px-doc-h");   // a document's pager sits in its title line
  const probe = nav(c, key, 0, 2, head);
  const bounds = []; let start = 0;
  while(start < lines.length){
    let lo = start + 1, hi = lines.length, best = start + 1;
    while(lo <= hi){ const mid = (lo + hi) >> 1; pre.textContent = lines.slice(start, mid).join("\n"); if(fits(c)){ best = mid; lo = mid + 1; } else hi = mid - 1; }
    bounds.push([start, best]); start = best;
  }
  probe.remove();
  const p = Math.max(0, Math.min(pageOf[key] || 0, bounds.length - 1));
  pre.textContent = lines.slice(bounds[p][0], bounds[p][1]).join("\n");
  if(bounds.length > 1) nav(c, key, p, bounds.length, head); else pre.textContent = full;
}
// a list or facts panel: pages of its blocks
function pageItems(c, sel){
  const items = [...c.querySelectorAll(sel)].filter((e) => getComputedStyle(e).display !== "none"); if(items.length < 2) return;
  const key = keyOf(c) + "|" + items.length;
  const probe = nav(c, key, 0, 2);
  const show = (from, to) => items.forEach((e, i) => { const on = i >= from && i < to; e.style.display = on ? "" : "none"; if(on) e.removeAttribute("data-fit-hidden"); else e.setAttribute("data-fit-hidden", ""); });
  const bounds = []; let start = 0;
  while(start < items.length){
    let end = start + 1;
    while(end < items.length){ show(start, end + 1); if(!fits(c)) break; end++; }
    bounds.push([start, end]); start = end;
  }
  probe.remove();
  const p = Math.max(0, Math.min(pageOf[key] || 0, bounds.length - 1));
  if(bounds.length > 1){ show(bounds[p][0], bounds[p][1]); nav(c, key, p, bounds.length); } else show(0, items.length);
}

function fitOne(c, spec){
  if(!c.isConnected || !c.clientHeight) return;
  reset(c);
  if(fits(c)) return;
  let z = 1;
  while(z - STEP >= spec.min && !fits(c)){ z = Math.round((z - STEP) * 100) / 100; setZoom(c, z); }
  if(fits(c)) return;
  const pre = spec.lines && c.querySelector(spec.lines);
  if(pre) pageLines(c, pre); else if(spec.items) pageItems(c, spec.items);
  // the last resort for one block taller than the panel: scale it down further rather than scroll
  while(z - STEP >= 0.6 && !fits(c)){ z = Math.round((z - STEP) * 100) / 100; setZoom(c, z); }
}
function fitAll(){
  if(window.matchMedia("(max-width: 1000px)").matches) return;   // a phone keeps the normal flow
  busy = true;
  try{ PANELS.forEach((spec) => document.querySelectorAll(spec.sel).forEach((c) => fitOne(c, spec))); }
  finally{ setTimeout(() => { busy = false; }, 0); }
}
function schedule(){ if(busy || queued) return; queued = true; requestAnimationFrame(() => requestAnimationFrame(() => { queued = false; fitAll(); })); }

// What still does not fit (the checks call this): a panel whose content is taller than it, any element that scrolls,
// or a page taller or wider than the window.
function problems(){
  const out = [], name = (e) => e.tagName.toLowerCase() + (e.id ? "#" + e.id : "") + (typeof e.className === "string" && e.className.trim() ? "." + e.className.trim().split(/\s+/).join(".") : "");
  PANELS.forEach((spec) => document.querySelectorAll(spec.sel).forEach((c) => { if(c.clientHeight && !fits(c)) out.push(`${spec.sel} content ${Math.round(contentHeight(c))}px > ${Math.round(room(c))}px`); }));
  document.querySelectorAll("#app *, #overlay *").forEach((e) => { const s = getComputedStyle(e);
    if(/(auto|scroll)/.test(s.overflowY) && e.scrollHeight > e.clientHeight + 2) out.push(`${name(e)} scrolls (${e.scrollHeight} > ${e.clientHeight})`); });
  const d = document.documentElement;
  if(d.scrollHeight > window.innerHeight + 1) out.push(`the page scrolls (${d.scrollHeight} > ${window.innerHeight})`);
  if(d.scrollWidth > window.innerWidth + 1) out.push(`the page scrolls sideways (${d.scrollWidth} > ${window.innerWidth})`);
  return out;
}
window.MTFit = { fitAll, schedule, problems };

function start(){
  new MutationObserver(schedule).observe(document.body, { childList: true, subtree: true });
  window.addEventListener("resize", schedule);
  if(document.fonts && document.fonts.ready) document.fonts.ready.then(schedule);
  schedule();
}
if(document.readyState === "loading") document.addEventListener("DOMContentLoaded", start); else start();
})();
