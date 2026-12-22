/* The CM course's layout and navigation, on the Mass Tort course (visual and navigation layer only):
   - the top bar's 🧰 Tools ▾ and 📚 Guides ▾ menus (as on the CM course), drawn by topbar() in index.html through MTNav.menu();
   - 🧪 Practice: one page for the week's practice, by day (the CM course's Practice page): each day's Practice Lab
     activities, its Knowledge Check and the simulator missions for that day's claimant, each with OPEN →;
   - 🔔 Open your tools before you start: once per sign-in, on the dashboard (the CM course's js/cm-know-tools.js loginPrompt).
   Additive: one new view ("practice"), one sessionStorage flag (mt_tools_prompted). No route, key, handler or score changes. */
(function(){
  const E = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({"&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"}[c]));
  const C = () => (typeof COURSE !== "undefined" ? COURSE : window.LN_COURSE);
  const isTrainee = () => typeof state !== "undefined" && !state.isAdmin && !!state.traineeId;
  // the claimant whose file each day's Practice Lab works (the simulators' missions follow the same days)
  const DAY_CLAIMANT = { 1: "CL260412", 2: "HR260388", 3: "CP260351", 4: "RU260297", 5: "PG230117" };
  const P = { day: null, menu: null, page: 0 };

  /* ---------- the top bar's menus ---------- */
  function items(kind){
    if(kind === "tools"){
      const apps = window.MTSims ? MTSims.apps() : [];
      return [["🧰 Know Your Tools", "MTNav.go('tools')", state.view === "tools"]]
        .concat(apps.length ? [["head", "🖥 Simulators"]] : [])
        .concat(apps.map((a) => [`${a.icon || "🖥"} ${a.name}`, `MTNav.sim('${a.id}')`, state.view === "sims" && MTNav.simOn(a.id)]))
        .concat(apps.length ? [["🖥 All simulators", "MTNav.go('sims')", false]] : []);
    }
    const out = [];
    if(window.MT_DIGESTS && MT_DIGESTS.length) out.push(["⚖️ Case Digests", "MTNav.go('digests')", state.view === "digests"]);
    if(C().expectations) out.push(["📋 Training Expectations", "MTNav.close(true);showExpectations()", false]);
    out.push(["📚 LSH Atlas ↗", null, false, (typeof PORTAL_HOME !== "undefined" ? PORTAL_HOME : "https://cm-training-activity.pages.dev/") + "api/launch?tool=kb"]);
    return out;
  }
  function menu(kind){
    const label = kind === "tools" ? "🧰 Tools" : "📚 Guides";
    const on = kind === "tools" ? ["tools", "sims"].includes(state.view) : state.view === "digests";
    const list = items(kind).map(([t, click, active, href]) => t === "head" ? `<span class="nm-head">${E(click)}</span>`
      : href ? `<a class="nm-item" href="${E(href)}" target="_blank" rel="noopener" onclick="MTNav.close(true)">${E(t)}</a>`
      : `<button type="button" class="nm-item${active ? " on" : ""}" onclick="${click}">${E(t)}</button>`).join("");
    return `<span class="nav-menu${P.menu === kind ? " open" : ""}" data-menu="${kind}"><button type="button" class="nm-btn${on ? " active" : ""}" aria-haspopup="true" aria-expanded="${P.menu === kind}" onclick="MTNav.toggle('${kind}',event)">${label} <i aria-hidden="true">▾</i></button><span class="nm-list" role="menu">${list}</span></span>`;
  }
  function setOpen(kind){
    P.menu = kind;
    document.querySelectorAll(".topbar .nav-menu").forEach((m) => { const o = m.dataset.menu === kind; m.classList.toggle("open", o); const b = m.querySelector(".nm-btn"); if(b) b.setAttribute("aria-expanded", String(o)); });
  }
  document.addEventListener("click", (e) => { if(P.menu && !(e.target.closest && e.target.closest(".nav-menu"))) setOpen(null); });
  document.addEventListener("keydown", (e) => { if(e.key === "Escape" && P.menu) setOpen(null); });
  // a phone's ☰ menu closes after a choice that doesn't redraw the page (as toggleMobileNav() in index.html shows it)
  function phoneNavClose(){
    if(typeof state === "undefined") return; state.mobileNavOpen = false;
    const tb = document.querySelector(".topbar"); if(tb) tb.classList.remove("nav-open");
    const btn = document.querySelector(".mobile-menu-btn"); if(btn){ btn.setAttribute("aria-expanded", "false"); if(btn.firstChild) btn.firstChild.textContent = "☰"; }
  }

  /* ---------- 🧪 Practice ---------- */
  // a lab or Knowledge Check is done once a run of it is finished and scored (progress:<id> practice[<module id>], as on
  // My Scorecard), not when the trainee only clicked past its step
  const dayDone = (d, id) => { try{ const p = ((state.progress || {}).practice || {})[id]; return !!(p && p.runs > 0 && typeof p.best === "number"); }catch(e){ return false; } };
  function firstOpenDay(){
    const days = C().days;
    for(const d of days) if(d.modules.some((m) => m.kind === "practice" && !dayDone(d, m.id))) return d.day;
    return days[days.length - 1].day;
  }
  function simOf(m){ const all = (window.CSPractice && CSPractice.sims && CSPractice.sims()) || window.CS_PRACTICE || {}; return all[m.sim] || null; }
  function cards(d){
    const out = [], cid = DAY_CLAIMANT[d.day];
    d.modules.filter((m) => m.kind === "practice").forEach((m) => {
      const sim = simOf(m), done = dayDone(d, m.id);
      if(sim && sim.scenarios && !/check/.test(m.sim || m.id)){
        sim.scenarios.forEach((sc, i) => out.push({ k: `${d.day}.${i + 1} · ${m.title.replace(/^Practice Lab:\s*/, "")}`, t: sc.title, tag: `🧪 Skill activity ${i + 1} of ${sim.scenarios.length}`, tagc: "skill",
          meta: `<span>🗂 Case desk</span><span>✎ ${sc.steps.length} step${sc.steps.length === 1 ? "" : "s"}</span>`, done, click: `openModule(${d.day},'${m.id}')` }));
      } else {
        const n = sim && sim.scenarios ? sim.scenarios.reduce((a, s) => a + s.steps.length, 0) : 0;
        out.push({ k: `${d.day} · ${m.title}`, t: `Day ${d.day} Knowledge Check`, tag: "✅ Knowledge Check", tagc: "kc",
          meta: `<span>🏅 Scored</span>${n ? `<span>✎ ${n} questions</span>` : ""}`, done, click: `openModule(${d.day},'${m.id}')` });
      }
    });
    if(window.MTSims && cid){
      MTSims.apps().forEach((a) => { const mine = (a.missions || []).filter((x) => x.c === cid); if(!mine.length) return;
        const got = mine.filter((x) => MTSims.isDone && MTSims.isDone(a.id, x.id)).length;
        out.push({ k: `${d.day} · Simulator`, t: `${a.name}: ${mine.length} mission${mine.length === 1 ? "" : "s"}`, tag: `${a.icon || "🖥"} Simulator`, tagc: "sim",
          meta: `<span>🖥 ${E(a.name.replace(/^LSH /, ""))}</span><span>${got}/${mine.length} done</span>`, done: got === mine.length, click: `MTNav.sim('${a.id}','${cid}')` }); });
    }
    return out;
  }
  function view(){
    const days = C().days, at = days.some((d) => d.day === P.day) ? P.day : firstOpenDay(), d = days.find((x) => x.day === at);
    const list = cards(d), quick = [
      ["🖥 Simulators", "goto('sims')"], ["⚖️ Case Digests", "goto('digests')"], ["🧰 Know Your Tools", "goto('tools')"], [state.isAdmin ? "🏅 Scorecards" : "🏅 My Scorecard", state.isAdmin ? "CSScore.openAdmin()" : "goto('scorecard')"],
    ];
    const lab = d.modules.find((m) => m.kind === "practice" && simOf(m) && !/check/.test(m.sim || m.id));
    return `<div class="pr-page">
      <header class="pr-head"><div><h1>🧪 Practice</h1><p>Each day's Practice Lab activities, Knowledge Check and simulator missions.</p></div>
        <div class="pr-quick">${quick.map(([t, c]) => `<button type="button" class="pr-q" onclick="${c}">${t}<i aria-hidden="true">↗</i></button>`).join("")}</div></header>
      <nav class="pr-days" aria-label="Days">${days.map((x) => { const all = x.modules.filter((m) => m.kind === "practice"), n = all.filter((m) => dayDone(x, m.id)).length;
        return `<button type="button" class="pr-day${x.day === at ? " on" : ""}" onclick="MTNav.day(${x.day})"${x.day === at ? ' aria-current="true"' : ""}><b>Day ${x.day}${n === all.length && all.length ? " ✓" : ""}</b><small>${E(x.title)}</small></button>`; }).join("")}</nav>
      <section class="pr-body">
        <div class="pr-bar"><h2>Day ${d.day} · ${E(d.title)}</h2>${lab ? `<span class="pr-pill">🗂 ${E(lab.title.replace(/^Practice Lab:\s*/, ""))}</span>` : ""}<span class="pr-count">${list.filter((x) => x.done).length} of ${list.length} done</span></div>
        <div class="pr-grid">${list.map((x) => `<article class="pr-card${x.done ? " done" : ""}"><small class="pr-k">${E(x.k)}</small><h3>${E(x.t)}</h3><div class="pr-row"><span class="pr-tag ${x.tagc}">${x.tag}</span>
          <span class="pr-meta">${x.meta}${x.done ? '<span class="pr-ok">✓ Done</span>' : ""}</span></div><button type="button" class="pr-open" onclick="${x.click}">${x.done ? "Review" : "Open"} →</button></article>`).join("")}</div>
        <div class="pr-pager" id="pr-pager"></div>
      </section></div>`;
  }

  // the cards fill the page without a scroll bar: what does not fit goes on a next page (‹ Prev / Next ›)
  function fitGrid(){
    const g = document.querySelector(".pr-grid"), pg = document.getElementById("pr-pager"); if(!g || !pg) return;
    const cards = [...g.children]; cards.forEach((c) => c.classList.remove("pr-hide")); pg.innerHTML = "";
    if(window.matchMedia("(max-width:1000px)").matches || g.scrollHeight <= g.clientHeight + 1 || !cards.length) return;
    pg.innerHTML = `<button type="button" disabled>‹ Prev</button><span>Page 1 of 2</span><button type="button">Next ›</button>`;
    const cols = getComputedStyle(g).gridTemplateColumns.split(" ").filter(Boolean).length || 1, gap = parseFloat(getComputedStyle(g).rowGap) || 10;
    const rowH = Math.max(...cards.map((c) => c.offsetHeight)), rows = Math.max(1, Math.floor((g.clientHeight + gap) / (rowH + gap))), per = cols * rows;
    const pages = Math.ceil(cards.length / per); P.page = Math.max(0, Math.min(P.page, pages - 1));
    cards.forEach((c, i) => c.classList.toggle("pr-hide", Math.floor(i / per) !== P.page));
    pg.innerHTML = `<button type="button" ${P.page ? "" : "disabled"} onclick="MTNav.page(${P.page - 1})">‹ Prev</button><span>Page ${P.page + 1} of ${pages}</span><button type="button" ${P.page < pages - 1 ? "" : "disabled"} onclick="MTNav.page(${P.page + 1})">Next ›</button>`;
  }
  window.addEventListener("resize", () => { if(typeof state !== "undefined" && state.view === "practice") fitGrid(); });

  /* ---------- 🔔 at every sign-in: open your tools ---------- */
  function loginPrompt(){
    if(!isTrainee() || state.view !== "dashboard" || document.getElementById("mtToolsPrompt") || document.getElementById("overlay")) return;
    try{ if(sessionStorage.getItem("mt_tools_prompted") === "1") return; sessionStorage.setItem("mt_tools_prompted", "1"); }catch(e){ return; }
    const day = firstOpenDay(), cid = DAY_CLAIMANT[day], apps = window.MTSims ? MTSims.apps().filter((a) => (a.missions || []).some((x) => x.c === cid)).slice(0, 4) : [];
    const o = document.createElement("div"); o.id = "mtToolsPrompt"; o.className = "mt-modal"; o.setAttribute("role", "dialog"); o.setAttribute("aria-modal", "true"); o.setAttribute("aria-label", "Open your tools");
    o.innerHTML = `<div class="mt-box"><h3>🔔 Open your tools before you start</h3><p>Day ${day}'s Practice Lab works in these tools. Warm up in their simulators, or start the day; they are always under 🧰 Tools.</p>
      <div class="mt-daily">${apps.map((a) => `<button type="button" class="btn btn-navy" onclick="MTNav.closePrompt();MTNav.sim('${a.id}','${cid}')">${a.icon || "🖥"} ${E(a.name)}</button>`).join("")}</div>
      <div class="mt-box-foot"><button type="button" class="btn btn-ghost btn-sm" onclick="MTNav.closePrompt();goto('tools')">🧰 What each one is for</button><button type="button" class="btn btn-primary" onclick="MTNav.closePrompt()">Got it: let's start</button></div></div>`;
    o.addEventListener("click", (e) => { if(e.target === o) o.remove(); });
    document.body.appendChild(o);
  }
  // Escape closes it, as it closes the other pop-ups
  document.addEventListener("keydown", (e) => { if(e.key === "Escape" && document.getElementById("mtToolsPrompt")) window.MTNav.closePrompt(); });

  window.MTNav = {
    menu, view,
    toggle(kind, e){ if(e) e.stopPropagation(); setOpen(P.menu === kind ? null : kind); },
    close(all){ setOpen(null); if(all) phoneNavClose(); },
    go(v){ setOpen(null); goto(v); },
    sim(app, cid){ setOpen(null); phoneNavClose();   // a phone's ☰ menu closes, as goto() does
      if(window.MTSims){ if(cid && MTSims.claimant) MTSims.setClaimant(cid); MTSims.open(app); } },
    simOn(app){ return !!(window.MTSims && MTSims.current && MTSims.current() === app); },
    // redraws the menus in the top bar in place (a simulator opened from inside the simulators page doesn't redraw the page)
    mark(){ document.querySelectorAll(".topbar .nav-menu").forEach((m) => { const k = m.dataset.menu; const t = document.createElement("span"); t.innerHTML = menu(k); if(t.firstElementChild) m.replaceWith(t.firstElementChild); }); },
    day(n){ P.day = n; P.page = 0; if(typeof render === "function") render(); },
    page(n){ P.page = n; fitGrid(); },
    closePrompt(){ const o = document.getElementById("mtToolsPrompt"); if(o) o.remove(); },
    // called by render() after each page draw
    after(){ setOpen(null); if(state.view === "practice"){ fitGrid(); if(document.fonts && document.fonts.ready) document.fonts.ready.then(fitGrid); }
      if(state.view === "dashboard") setTimeout(loginPrompt, 400); else this.closePrompt(); },
    dayClaimant: (d) => DAY_CLAIMANT[d],
  };
})();
