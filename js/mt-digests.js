/* ============================================================
   📚 The Case Digest Library: every mass tort case digest deck, apart from the five-day lesson.
   The dashboard shows a Case Digests bar with a dropdown of every case (grouped by kind). Picking one opens the
   library on one screen: the case's facts on the left (defendants, court, injuries, summary, the deck's sections),
   the digest's slides on the right (← → keys, the arrows, or a click on either half of the slide).

   The decks are digests/<slug>/NN.webp (1280×720). Their facts are content/digests.json, which
   tools/build_platform.py writes into js/mt-digests-data.js (window.MT_DIGESTS). Which slide a trainee reached in
   each digest is kept in their progress (progress.digests[slug] = the furthest slide), so ✓ marks follow them.
   ============================================================ */
(function(){
"use strict";
const E = (t) => window.esc(t);
const PROGRESS_CHECKED = "December 2026";
const MONTHS = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
// "2026-11-04" → "Nov 4, 2026"; "2026-11" → "Nov 2026"
function fmtDate(t){ const m = /^(\d{4})-(\d{2})(?:-(\d{2}))?$/.exec(t || ""); return !m ? (t || "") : `${MONTHS[+m[2] - 1]}${m[3] ? " " + (+m[3]) + "," : ""} ${m[1]}`; }
// the status's first sentence (a sentence ends at ". " before a capital, not inside "Oct. 26" or "U.S.")
// (a very short one, like "On appeal.", takes the next sentence with it)
function firstSentence(t){
  let out = "", rest = t || "";
  while(rest && out.length < 60){ const m = /^(.+?[a-z0-9)%][.!?])\s+(?=[A-Z])/.exec(rest); if(!m){ out += (out ? " " : "") + rest; break; } out += (out ? " " : "") + m[1]; rest = rest.slice(m[0].length); }
  return out;
}
// the facts panel's Latest progress box: the phase, where the case stands now, and the dated timeline a click away
function latest(d){
  const g = d.progress; if(!g) return "";
  return `<div class="dg-latest"><div class="dl-h"><b>📈 Latest progress</b><span class="mono">as of ${E(g.asof)}</span></div>
    <span class="dp-phase">${E(g.phase)}</span><p>${E(firstSentence(g.status))}</p>
    <button type="button" class="btn btn-sm dl-more" onclick="MTDigests.progress('${d.slug}')">Timeline &amp; sources →</button></div>`;
}
const all = () => window.MT_DIGESTS || [];
const bySlug = (s) => all().find((d) => d.slug === s);
const pad = (n) => String(n).padStart(2, "0");
const cur = { slug: null, n: 1 };
function seen(){ return (((window.state || {}).progress || {}).digests) || {}; }
function mark(slug, n){
  const st = window.state; if(!st || st.isAdmin || !st.progress) return;
  const d = st.progress.digests = st.progress.digests || {};
  if((d[slug] || 0) >= n) return;
  d[slug] = n;
  clearTimeout(mark.t); mark.t = setTimeout(() => window.saveProgress && window.saveProgress(), 1500);
}
function options(sel){
  const groups = {};
  all().forEach((d) => (groups[d.category] = groups[d.category] || []).push(d));
  const s = seen();
  return `<option value="">Choose a case digest…</option>` + Object.keys(groups).sort().map((g) => `<optgroup label="${E(g)}">${groups[g].map((d) => {
    const done = (s[d.slug] || 0) >= d.slides;
    return `<option value="${d.slug}"${d.slug === sel ? " selected" : ""}>${d.icon} ${E(d.name)}${done ? "  ✓" : ""}</option>`; }).join("")}</optgroup>`).join("");
}
// the summary in short paragraphs of a sentence or two, so a paged facts panel fills each page
function sentences(t){
  const out = [], parts = String(t).match(/[^.!?]+(?:[.!?]+(?=\s|$)|$)\s*/g) || [t];
  let cur = "";
  parts.forEach((x) => { if((cur + x).length > 170 && cur){ out.push(cur.trim()); cur = x; } else cur += x; });
  if(cur.trim()) out.push(cur.trim());
  return out;
}
function viewedCount(){ const s = seen(); return all().filter((d) => (s[d.slug] || 0) >= d.slides).length; }

window.MTDigests = {
  // the dashboard bar (kept for other layouts; the dashboard uses card())
  banner(){
    if(!all().length) return "";
    const v = viewedCount();
    return `<div class="kt-card dg-card"><span class="kt-card-ic" aria-hidden="true">📚</span><div><b>Case Digests</b><small>${all().length} mass tort case digests. Pick a case to study.${window.state && !window.state.isAdmin ? ` · ${v} of ${all().length} read` : ""}</small></div>
      <label class="dg-pick"><span class="sr-only">Case digest</span><select id="dg-select" onchange="MTDigests.open(this.value)">${options("")}</select></label>
      <button type="button" class="btn btn-ghost" onclick="MTDigests.open(document.getElementById('dg-select').value || '${all()[0].slug}')">Open</button></div>`;
  },
  // LSH Academy View 1, Tier 3: the Case Digests card in the module grid (a dropdown of every case, then Open)
  card(){
    if(!all().length) return "";
    const v = viewedCount();
    return `<div class="module-card day-card mc-clean xc-card xc-digest">
      <div class="module-head"><div class="mh-day">Library</div><div class="mh-title">Case Digests</div></div>
      <div class="module-body"><div class="module-icon" aria-hidden="true">📚</div><label class="dg-pick"><span class="sr-only">Case digest</span><select id="dg-select" onchange="MTDigests.open(this.value)">${options("")}</select></label>
        <div class="dc-status"><b>${all().length}</b> mass tort cases${window.state && !window.state.isAdmin ? ` · <b>${v}</b> read` : ""}</div></div>
      <div class="mc-grid"><button type="button" class="btn btn-navy module-start-btn" onclick="MTDigests.open(document.getElementById('dg-select').value || '${all()[0].slug}')">Open</button>
        <span class="xc-foot xc-note">📚 Pick a case, then Open</span></div>
    </div>`;
  },
  open(slug, n){
    if(!slug || !bySlug(slug)) return;
    cur.slug = slug; cur.n = Math.max(1, Math.min(bySlug(slug).slides, Number(n) || 1));
    mark(slug, cur.n);
    if(window.state.view !== "digests") window.goto("digests"); else window.render();
  },
  go(delta){
    const d = bySlug(cur.slug); if(!d) return;
    const n = Math.max(1, Math.min(d.slides, cur.n + delta)); if(n === cur.n) return;
    cur.n = n; mark(d.slug, n); this.paint();
  },
  jump(n){ const d = bySlug(cur.slug); if(!d) return; cur.n = Math.max(1, Math.min(d.slides, n)); mark(d.slug, cur.n); this.paint(); },
  nextCase(delta){
    const l = all(), i = l.findIndex((d) => d.slug === cur.slug);
    this.open(l[(i + delta + l.length) % l.length].slug, 1);
  },
  // only the slide, counter and section highlight change when paging (no full re-render, no flicker)
  paint(){
    const d = bySlug(cur.slug), img = document.getElementById("dg-img"); if(!d || !img) return;
    img.src = `/digests/${d.slug}/${pad(cur.n)}.webp`; img.alt = `${d.name}, slide ${cur.n} of ${d.slides}`;
    document.getElementById("dg-count").textContent = `Slide ${cur.n} of ${d.slides}`;
    document.getElementById("dg-bar").style.width = (100 * cur.n / d.slides) + "%";
    document.getElementById("dg-prev").disabled = cur.n <= 1;
    document.getElementById("dg-next").disabled = cur.n >= d.slides;
    const secs = d.sections || [];
    const at = secs.reduce((a, s, i) => (s.start <= cur.n ? i : a), 0);
    document.querySelectorAll(".dg-secs button").forEach((b, i) => b.classList.toggle("on", i === at));
    const nx = new Image(); if(cur.n < d.slides) nx.src = `/digests/${d.slug}/${pad(cur.n + 1)}.webp`;
  },
  // 📈 the case's latest progress: what has happened since the deck was made, each step dated and sourced
  progress(slug){
    const d = bySlug(slug || cur.slug), g = d && d.progress; if(!g) return;
    const host = (u) => { try { return new URL(u).hostname.replace(/^www\./, ""); } catch(e){ return "source"; } };
    window.overlay(`<div class="mh-day">📈 Latest progress · as of ${E(g.asof)}</div><div class="mh-title">${d.icon} ${E(d.name)}</div>`,
      `<div class="dp-wrap"><p class="dp-now"><span class="dp-phase">${E(g.phase)}</span> ${E(g.status)}</p>
        <ol class="dp-time">${(g.events || []).map((x) => `<li><span class="dp-date mono">${E(fmtDate(x.date))}</span><p>${E(x.text)}${x.source ? ` <a href="${E(x.source)}" target="_blank" rel="noopener">${E(host(x.source))} ↗</a>` : ""}</p></li>`).join("")}</ol>
        ${g.next ? `<p class="dp-next"><b>Next up</b> ${E(g.next)}</p>` : ""}
        <p class="dp-note">Checked ${E(PROGRESS_CHECKED)}. Schedules and case counts change often: confirm on the court's docket before you rely on a date.</p></div>`);
  },
  view(){
    if(!bySlug(cur.slug)) cur.slug = all()[0].slug;
    const d = bySlug(cur.slug);
    setTimeout(() => this.paint(), 0);
    return `<div class="dg-head">
        <div class="dg-title"><span class="mono">📚 Case Digest Library · ${all().length} cases</span><h1>${d.icon} ${E(d.name)}</h1></div>
        <div class="dg-tools">
          <button type="button" class="btn btn-ghost btn-sm" onclick="MTDigests.nextCase(-1)" title="Previous case">◀ Case</button>
          <label class="dg-pick"><span class="sr-only">Case digest</span><select onchange="MTDigests.open(this.value)">${options(d.slug).replace('<option value="">Choose a case digest…</option>', "")}</select></label>
          <button type="button" class="btn btn-ghost btn-sm" onclick="MTDigests.nextCase(1)" title="Next case">Case ▶</button>
          <button type="button" class="btn btn-navy btn-sm" onclick="goto('dashboard')">⟵ Dashboard</button>
        </div>
      </div>
      <div class="dg-body">
        <aside class="dg-info">
          <span class="dg-chip">${E(d.category)}</span>
          ${latest(d)}
          ${d.defendants ? `<div class="dg-fact"><b>Defendants</b><span>${E(d.defendants)}</span></div>` : ""}
          ${d.court ? `<div class="dg-fact"><b>Court</b><span>${E(d.court)}</span></div>` : ""}
          ${d.injuries ? `<div class="dg-fact"><b>Injuries</b><span>${E(d.injuries)}</span></div>` : ""}
          ${d.summary ? sentences(d.summary).map((t) => `<p class="dg-sum">${E(t)}</p>`).join("") : ""}
          ${(d.sections || []).length ? `<div class="dg-secs"><b>In this digest</b>${d.sections.map((s) => `<button type="button" onclick="MTDigests.jump(${s.start})"><span>${s.start}</span>${E(s.title)}</button>`).join("")}</div>` : ""}
        </aside>
        <section class="dg-stage">
          <div class="dg-frame-box"><div class="dg-frame">
            <img id="dg-img" src="/digests/${d.slug}/${pad(cur.n)}.webp" alt="${E(d.name)}, slide ${cur.n}">
            <button type="button" class="dg-half prev" id="dg-prev" aria-label="Previous slide" onclick="MTDigests.go(-1)"></button>
            <button type="button" class="dg-half next" id="dg-next" aria-label="Next slide" onclick="MTDigests.go(1)"></button>
          </div></div>
          <div class="dg-nav"><button type="button" class="btn btn-ghost" onclick="MTDigests.go(-1)">← Previous</button>
            <div class="dg-prog"><span id="dg-count" class="mono">Slide ${cur.n} of ${d.slides}</span><i><em id="dg-bar"></em></i></div>
            <button type="button" class="btn btn-primary" onclick="MTDigests.go(1)">Next →</button></div>
        </section>
      </div>`;
  }
};
document.addEventListener("keydown", (e) => {
  if(!window.state || window.state.view !== "digests" || /input|select|textarea/i.test((e.target || {}).tagName || "")) return;
  if(e.key === "ArrowRight" || e.key === "PageDown"){ e.preventDefault(); window.MTDigests.go(1); }
  if(e.key === "ArrowLeft" || e.key === "PageUp"){ e.preventDefault(); window.MTDigests.go(-1); }
});
})();
