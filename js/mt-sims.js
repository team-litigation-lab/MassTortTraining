/* LSH Simulators: training replicas of the apps and websites a mass tort legal VA uses at Calder Whitmore.
   Each simulator is an LSH-branded practice copy with a training banner. None of them is, or connects to, a real court,
   government, records or e-signature site, and nothing typed into them leaves the browser.
   Missions are grouped by the week's five Practice Lab claimants, each on that claimant's lab day (Mon Dec 7 to Fri Dec 11).
   Additive only: one view ("sims"), its own localStorage key (mt-sims:<trainee>); no existing route, key or score is touched. */
(function(){
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({"&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"}[c]));
  const norm = (s) => String(s || "").toUpperCase().replace(/[\u2013\u2014]/g, "-").replace(/\s+/g, " ").trim();
  const val = (id) => { const el = document.getElementById(id); return el ? (el.type === "checkbox" ? el.checked : el.value) : ""; };
  const who = () => { try{ return (state.trainee && state.trainee.name ? String(state.trainee.name).split(/\s+/)[0] : "") || "you"; }catch(e){ return "you"; } };
  const KEY = () => { try{ return "mt-sims:" + (state.traineeId || (state.isAdmin ? "trainer" : "guest")); }catch(e){ return "mt-sims:guest"; } };

  // ---------- the claimants on the desk this week (the Practice Lab files), each with the day of their lab ----------
  const CLAIMANTS = [
    { id: "CL260412", last: "TOLLIVER", first: "GERALD", full: "Gerald Ray Tolliver", tort: "Camp Lejeune (CLJA)", dob: "05/14/1955", city: "Shallotte, NC", lead: "VFW referral · 12/04/2026",
      day: "Mon", today: "12/07/2026", long: "Mon, Dec 7, 2026",
      facts: [["Service", "USMC 1975 to 1979; Camp Lejeune 03/03/1976 to 08/26/1977 (Hadnot Point)"], ["Diagnosis", "Urothelial carcinoma of the bladder, 09/2021"], ["Providers", "Coastal Plains Urology; Brunswick Harbor Cancer Center"], ["SF-95", "Filed 06/18/2024; Navy denial dated 11/19/2026"], ["Family", "Wife Bernice, son Kevin (no HIPAA access on file)"]] },
    { id: "HR260388", last: "PRESCOTT", first: "TANYA", full: "Tanya Renee Prescott", tort: "Hair Relaxer MDL 3060", dob: "03/14/1979", city: "Beaumont, TX", lead: "TV ad · signed 03/02/2026",
      day: "Tue", today: "12/08/2026", long: "Tue, Dec 8, 2026",
      facts: [["Use", "Velvet Crown No-Lye Relaxer kits 1991 to 03/2022; salon touch-ups 2009 to 2022 (fictional names)"], ["Diagnosis", "Endometrial adenocarcinoma, biopsy 09/12/2023; hysterectomy 10/24/2023"], ["Providers", "Gulf Coast Women's Health; Southeast Texas Cancer Center"], ["Case", "Filed 11/09/2026; Plaintiff Fact Sheet in preparation"], ["Family", "Daughter Kiara, 20 (no HIPAA access on file)"]] },
    { id: "CP260351", last: "HASKINS", first: "GLORIA", full: "Gloria Haskins", tort: "Philips CPAP MDL 3014", dob: "05/22/1963", city: "Houston, TX", lead: "Web ad · 12/02/2026",
      day: "Wed", today: "12/09/2026", long: "Wed, Dec 9, 2026",
      facts: [["Device", "Philips DreamStation Auto CPAP, delivered 04/11/2017; replaced 02/2022"], ["Diagnosis", "Stage IIA lung adenocarcinoma, biopsy 03/18/2025"], ["Providers", "Gulf Coast Pulmonary Associates; Sabine Pointe Cancer Center"], ["Retainer", "E-signed 12/07/2026; page 7 (HIPAA authorization) came back blank"], ["Family", "Daughter Keisha helps, not an authorized contact"]] },
    { id: "RU260297", last: "HASKELL", first: "DALE", full: "Dale Thomas Haskell", tort: "Roundup MDL 2741", dob: "04/22/1959", city: "Brenham, TX", lead: "TV ad · signed 06/2023",
      day: "Thu", today: "12/10/2026", long: "Thu, Dec 10, 2026",
      facts: [["Exposure", "Roundup concentrate, backpack and ATV sprayer, 1994 to 2020"], ["Diagnosis", "Diffuse large B-cell lymphoma, biopsy 03/15/2021; in remission"], ["Providers", "Bluebonnet Regional Medical Center; Dr. Priya Raman; Ellen Ward, FNP-C"], ["Program", "Training settlement program opened (fictional terms)"], ["Family", "Daughter Karen, authorized for scheduling only"]] },
    { id: "PG230117", last: "PRUITT", first: "LORENA", full: "Estate of Lorena Pruitt", tort: "Paragard MDL 2974", dob: "03/14/1987", city: "Pasadena, TX", lead: "Web ad · signed 01/17/2023",
      day: "Fri", today: "12/11/2026", long: "Fri, Dec 11, 2026",
      facts: [["Device", "Paragard IUD 05/20/2014; arm broke on removal 06/15/2022"], ["Case", "Short Form Complaint 05/2023; fact sheet served 09/2023"], ["Death", "Died 10/26/2026, Gulf Meridian Hospital; firm learns 12/11/2026"], ["Family", "Husband Graham (named executor in her 2021 will); daughter Ava, 12; mother Celia Ramos"]] },
  ];
  const STAGES = ["New lead", "Intake", "Screening", "Records collection", "Attorney review", "Signed", "Short Form Complaint filed", "Fact sheet", "Settlement"];
  const byId = (id) => CLAIMANTS.find((c) => c.id === id) || CLAIMANTS[0];

  // ---------- the starting data for each simulator (Reset puts it back) ----------
  function fresh(app){
    if(app === "cms") return { open: null, tab: "intake", q: "", stage: { CL260412: "Intake", HR260388: "Fact sheet", CP260351: "Screening", RU260297: "Settlement", PG230117: "Fact sheet" },
      notes: { CL260412: ["12/04/2026 - Lead received on the Camp Lejeune intake line; referred by VFW service officer Doug Pressley. Saved in Documents tab. (Joy)"],
               HR260388: ["11/09/2026 - Short Form Complaint filed in MDL No. 3060 per Atty. Calder. Saved in Documents tab. (Marcus)"],
               CP260351: ["12/03/2026 - First screening call with Gloria Haskins completed. Saved in Documents tab. (Joy)"],
               RU260297: ["12/01/2026 - Training settlement program notice received and saved. Saved in Documents tab. (Marcus)"],
               PG230117: ["09/14/2023 - Plaintiff Fact Sheet served. Saved in Documents tab. (Marcus)"] },
      tasks: { CL260412: ["12/04/2026 - Follow up: return Mr. Tolliver's call to finish intake, by 12/09/2026. (Joy)"] },
      docs: { CL260412: ["TOLLIVER, GERALD - INTAKE QUESTIONNAIRE - 12.04.2026", "TOLLIVER, GERALD - NAVY DENIAL LETTER - 11.19.2026"],
              HR260388: ["PRESCOTT, TANYA - SHORT FORM COMPLAINT - 11.09.2026"],
              CP260351: ["HASKINS, GLORIA - RETAINER AGREEMENT - 12.07.2026"],
              RU260297: ["HASKELL, DALE - SETTLEMENT PROGRAM NOTICE - 12.01.2026"],
              PG230117: ["PRUITT, LORENA - PLAINTIFF FACT SHEET - 09.14.2023"] } };
    if(app === "jpml") return { q: "", page: 0, open: null };
    if(app === "pacer") return { q: "", open: null, page: 0, doc: null, bill: 0, billBy: {}, seen: {}, warn: "", filed: false };
    if(app === "fda") return { q: "", open: null, saved: [], msg: "", searches: [] };
    if(app === "records") return { open: null, out: {}, msg: "" };
    if(app === "sf180") return { step: 0, v: { requester: "", last: "", first: "", branch: "", from: "", to: "", dd214: false, ompf: false, med: false, purpose: "", sign: "" }, msg: "", submitted: false };
    if(app === "esign") return { env: {} };
    if(app === "commx") return { calls: {}, review: {}, busy: false, err: "", draft: {} };
    return {};
  }
  const SEED = fresh("cms");
  const added = (D, k, cid) => (D[k][cid] || []).length > (SEED[k][cid] || []).length;

  // ---------- 1. LSH CaseWorX (the CMS) ----------
  const NOTE_RE = /^(\d{2}\/\d{2}\/\d{4}) - (.+)\(([A-Za-z][A-Za-z .'-]*)\)\s*$/;
  const TASK_RE = /^(\d{2}\/\d{2}\/\d{4}) - Follow up: (.+) by (\d{2}\/\d{2}\/\d{4})\.?\s*\(([A-Za-z][A-Za-z .'-]*)\)\s*$/i;
  function cmsScreen(D){
    if(!D.open){
      const q = norm(D.q), rows = CLAIMANTS.filter((c) => !q || norm(c.last + " " + c.first + " " + c.id + " " + c.tort).includes(q));
      return `<div class="sm-toolbar"><input id="sm-cms-q" class="sm-in" placeholder="Search by name, record no. or tort" value="${esc(D.q)}" onkeydown="if(event.key==='Enter')MTSims.act('cmsSearch')"><button class="sm-btn" onclick="MTSims.act('cmsSearch')">Search</button></div>
        <table class="sm-table"><thead><tr><th>Record</th><th>Claimant</th><th>Matter</th><th>Stage</th><th></th></tr></thead><tbody>
        ${rows.map((c) => `<tr><td class="mono">${c.id}</td><td><b>${esc(c.last)}, ${esc(c.first)}</b></td><td>${esc(c.tort)}</td><td><span class="sm-tag">${esc(D.stage[c.id])}</span></td><td><button class="sm-btn sm-btn-s" onclick="MTSims.act('cmsOpen','${c.id}')">Open</button></td></tr>`).join("") || `<tr><td colspan="5" class="sm-empty">No claimant matches “${esc(D.q)}”.</td></tr>`}
        </tbody></table>`;
    }
    const c = byId(D.open), tabs = [["intake", "Intake"], ["status", "Status"], ["notes", "Notes"], ["tasks", "Tasks"], ["docs", "Documents"]];
    const list = (arr, n) => { arr = arr || []; const shown = arr.slice(-n); return (arr.length > n ? `<li class="sm-more">+ ${arr.length - n} older</li>` : "") + (shown.map((x) => `<li>${esc(x)}</li>`).join("") || `<li class="sm-empty">Nothing yet.</li>`); };
    let body = "";
    if(D.tab === "intake") body = `<dl class="sm-dl"><dt>Name</dt><dd>${esc(c.full)} · DOB ${c.dob}</dd><dt>City</dt><dd>${esc(c.city)}</dd><dt>Lead</dt><dd>${esc(c.lead)}</dd>${c.facts.map(([k, v]) => `<dt>${esc(k)}</dt><dd>${esc(v)}</dd>`).join("")}</dl>`;
    if(D.tab === "status") body = `<p class="sm-p">Current stage: <span class="sm-tag">${esc(D.stage[c.id])}</span></p>
      <div class="sm-row"><label class="sm-lbl">Move to stage<select id="sm-cms-stage" class="sm-in">${STAGES.map((s) => `<option${s === D.stage[c.id] ? " selected" : ""}>${s}</option>`).join("")}</select></label><button class="sm-btn" onclick="MTSims.act('cmsStage')">Save stage</button></div>
      <p class="sm-hint">Stages after Attorney review are set by the attorney's team once she has decided.</p>`;
    if(D.tab === "notes") body = `<ul class="sm-log">${list(D.notes[c.id], 3)}</ul><div class="sm-row"><input id="sm-cms-note" class="sm-in sm-grow" placeholder="MM/DD/YYYY - What was done. Saved in Documents tab. (first name)"><button class="sm-btn" onclick="MTSims.act('cmsAdd','notes','sm-cms-note')">Save note</button></div>`;
    if(D.tab === "tasks") body = `<ul class="sm-log">${list(D.tasks[c.id], 3)}</ul><div class="sm-row"><input id="sm-cms-task" class="sm-in sm-grow" placeholder="MM/DD/YYYY - Follow up: what, with whom, by MM/DD/YYYY. (first name)"><button class="sm-btn" onclick="MTSims.act('cmsAdd','tasks','sm-cms-task')">Save task</button></div>`;
    if(D.tab === "docs") body = `<ul class="sm-log sm-docs">${list(D.docs[c.id], 4)}</ul><div class="sm-row"><input id="sm-cms-doc" class="sm-in sm-grow" placeholder="LAST, FIRST - DOCUMENT TYPE - MM.DD.YYYY"><button class="sm-btn" onclick="MTSims.act('cmsAdd','docs','sm-cms-doc')">⤒ Upload (simulated)</button></div>`;
    return `<div class="sm-file-head"><button class="sm-link" onclick="MTSims.act('cmsBack')">← All claimants</button><b>${esc(c.last)}, ${esc(c.first)}</b><span class="mono">${c.id}</span><span>${esc(c.tort)}</span><span class="sm-tag">${esc(D.stage[c.id])}</span></div>
      <div class="sm-tabs">${tabs.map(([k, l]) => `<button class="${D.tab === k ? "on" : ""}" onclick="MTSims.act('cmsTab','${k}')">${l}${k === "notes" || k === "tasks" || k === "docs" ? ` <i>${(D[k][c.id] || []).length}</i>` : ""}</button>`).join("")}</div>
      <div class="sm-tabbody">${body}</div>`;
  }
  const lastOf = (arr) => (arr && arr.length ? arr[arr.length - 1] : "");

  // ---------- 2. LSH PanelView (modeled on the JPML's pending MDL list) ----------
  function mdls(){
    const out = [];
    (window.MT_DIGESTS || []).forEach((d) => {
      const m = /MDL No\.\s*(\d+)\s*,\s*([^;(]+)/.exec(d.court || ""); if(!m) return;
      const j = /\((?:Judge|Hon\.)\s*([^)]+)\)/.exec(d.court || "");
      out.push({ no: m[1], name: d.name, court: m[2].trim(), judge: j ? j[1].trim() : "See the docket", phase: d.progress && d.progress.phase || "", status: d.progress && d.progress.status || "" });
    });
    return out.sort((a, b) => Number(b.no) - Number(a.no));
  }
  const JP_PER = 6;
  function jpmlScreen(D){
    if(D.open){
      const r = mdls().find((x) => x.no === D.open);
      return `<button class="sm-link" onclick="MTSims.act('jpBack')">← Back to the MDL list</button>
        <div class="sm-card"><h4>MDL No. ${r.no} · ${esc(r.name)}</h4><dl class="sm-dl"><dt>Transferee district</dt><dd>${esc(r.court)}</dd><dt>Transferee judge</dt><dd>${esc(r.judge)}</dd><dt>Phase</dt><dd>${esc(r.phase)}</dd><dt>Status</dt><dd>${esc(r.status).slice(0, 260)}</dd></dl>
        <p class="sm-hint">From the course's Case Digests (checked December 2026). On the job, confirm on the official JPML and court websites.</p></div>`;
    }
    const q = norm(D.q), rows = mdls().filter((r) => !q || norm(r.no + " " + r.name + " " + r.court).includes(q)), pages = Math.max(1, Math.ceil(rows.length / JP_PER)), p = Math.min(D.page, pages - 1);
    return `<div class="sm-toolbar"><input id="sm-jp-q" class="sm-in" placeholder="MDL number or litigation name" value="${esc(D.q)}" onkeydown="if(event.key==='Enter')MTSims.act('jpSearch')"><button class="sm-btn" onclick="MTSims.act('jpSearch')">Search</button><span class="sm-muted">${rows.length} MDLs</span></div>
      <table class="sm-table"><thead><tr><th>MDL No.</th><th>Litigation</th><th>Transferee district</th><th></th></tr></thead><tbody>
      ${rows.slice(p * JP_PER, p * JP_PER + JP_PER).map((r) => `<tr><td class="mono">${r.no}</td><td>${esc(r.name)}</td><td>${esc(r.court)}</td><td><button class="sm-btn sm-btn-s" onclick="MTSims.act('jpOpen','${r.no}')">Details</button></td></tr>`).join("") || `<tr><td colspan="4" class="sm-empty">No MDL matches.</td></tr>`}
      </tbody></table>${pager(p, pages, "jpPage")}`;
  }
  function pager(p, pages, act){
    if(pages < 2) return "";
    return `<div class="sm-pager"><button class="sm-btn sm-btn-s" ${p ? "" : "disabled"} onclick="MTSims.act('${act}',${p - 1})">‹ Prev</button><span>Page ${p + 1} of ${pages}</span><button class="sm-btn sm-btn-s" ${p < pages - 1 ? "" : "disabled"} onclick="MTSims.act('${act}',${p + 1})">Next ›</button></div>`;
  }

  // ---------- 3. LSH DocketView (modeled on PACER; training dockets with fictional numbers and summaries) ----------
  const DOCKETS = [
    { id: "hr", no: "1:26-md-03060-TRN", title: "In re Hair Relaxer Products Liability Litigation (training docket)", court: "N.D. Ill.", entries: [
      { n: 1, date: "02/06/2023", t: "TRANSFER ORDER from the Judicial Panel on Multidistrict Litigation creating MDL No. 3060.", pages: 4, sum: "Centralizes the hair relaxer cases in the Northern District of Illinois." },
      { n: 12, date: "03/09/2023", t: "CASE MANAGEMENT ORDER No. 1: initial status conference and organization of counsel.", pages: 6, sum: "Sets the first status conference and asks the parties to propose leadership." },
      { n: 45, date: "06/14/2023", t: "CASE MANAGEMENT ORDER No. 3: Plaintiff Fact Sheet (PFS) and authorizations.", pages: 4, sum: "Each plaintiff serves a complete, verified PFS with signed authorizations within 60 days after the Short Form Complaint is filed. A deficient PFS must be cured within 30 days of a deficiency notice." },
      { n: 88, date: "08/22/2023", t: "CASE MANAGEMENT ORDER No. 5: Short Form Complaint and direct filing.", pages: 5, sum: "Plaintiffs may file directly in the MDL using the approved Short Form Complaint." },
      { n: 140, date: "01/18/2024", t: "PRETRIAL ORDER No. 9: preservation of evidence (products, packaging, receipts).", pages: 3, sum: "Plaintiffs keep remaining product, containers and proof of purchase." },
      { n: 212, date: "09/30/2025", t: "CASE MANAGEMENT ORDER No. 12: bellwether pool selection and discovery schedule.", pages: 5, sum: "Sets how the bellwether pool is chosen and the schedule for case-specific discovery." },
    ] },
    { id: "cp", no: "2:26-mc-03014-TRN", title: "In re Philips Recalled CPAP, Bi-Level PAP and Mechanical Ventilator Products Litigation (training docket)", court: "W.D. Pa.", entries: [
      { n: 1, date: "10/08/2021", t: "TRANSFER ORDER from the Judicial Panel on Multidistrict Litigation creating MDL No. 3014.", pages: 4, sum: "Centralizes the recalled device cases in the Western District of Pennsylvania." },
      { n: 30, date: "01/14/2022", t: "PRETRIAL ORDER No. 6: device preservation and return protocol.", pages: 7, sum: "Explains how recalled devices are preserved before they are returned or replaced, and what proof of the device (model and serial number) each claimant keeps." },
      { n: 118, date: "05/03/2024", t: "ORDER on the census registry and personal injury fact sheets.", pages: 6, sum: "Sets the registry of personal injury claims and the fact sheet process." },
    ] },
    { id: "ru", no: "3:26-md-02741-TRN", title: "In re Roundup Products Liability Litigation (training docket)", court: "N.D. Cal.", entries: [
      { n: 1, date: "10/03/2016", t: "TRANSFER ORDER from the Judicial Panel on Multidistrict Litigation creating MDL No. 2741.", pages: 4, sum: "Centralizes the Roundup cases in the Northern District of California." },
      { n: 52, date: "03/20/2017", t: "PRETRIAL ORDER No. 7: Plaintiff Fact Sheet and authorizations.", pages: 5, sum: "Sets the fact sheet and the records authorizations each plaintiff serves." },
      { n: 2890, date: "06/02/2025", t: "PRETRIAL ORDER: wave schedule for remaining cases.", pages: 4, sum: "Groups remaining cases into waves for case-specific discovery." },
      { n: 3120, date: "12/01/2026", t: "ORDER on the training settlement program: registration and claim packets.", pages: 6, sum: "Training simulation, fictional terms: claim packets with proof of use, diagnosis records and a signed release are due within 45 days after the program opens." },
    ] },
    { id: "pg", no: "1:26-md-02974-TRN", title: "In re Paragard IUD Products Liability Litigation (training docket)", court: "N.D. Ga.", entries: [
      { n: 1, date: "12/16/2020", t: "TRANSFER ORDER from the Judicial Panel on Multidistrict Litigation creating MDL No. 2974.", pages: 4, sum: "Centralizes the Paragard cases in the Northern District of Georgia." },
      { n: 85, date: "06/10/2021", t: "CASE MANAGEMENT ORDER No. 5: Plaintiff Fact Sheet.", pages: 5, sum: "Sets the fact sheet each plaintiff serves." },
      { n: 410, date: "02/27/2024", t: "PRETRIAL ORDER: suggestion of death and substitution of parties.", pages: 3, sum: "Training summary: counsel files a suggestion of death within 30 days of learning of a plaintiff's death. A motion to substitute the proper party is due within 90 days after the suggestion of death is served (Fed. R. Civ. P. 25(a))." },
    ] },
  ];
  const PC_PER = 5, VIEW_CAP = 3.0, PAGE_FEE = 0.10;
  const money = (n) => "$" + n.toFixed(2);
  function pacerScreen(D){
    const bill = `<span class="sm-bill">Session bill (simulated): <b>${money(D.bill)}</b></span>`;
    if(!D.open){
      const q = norm(D.q), rows = DOCKETS.filter((d) => !q || norm(d.no + " " + d.title + " " + d.court).includes(q));
      return `<div class="sm-toolbar"><input id="sm-pc-q" class="sm-in" placeholder="Case number or party / litigation name" value="${esc(D.q)}" onkeydown="if(event.key==='Enter')MTSims.act('pcSearch')"><button class="sm-btn" onclick="MTSims.act('pcSearch')">Find a case</button>${bill}</div>
        <table class="sm-table"><thead><tr><th>Case number</th><th>Case title</th><th>Court</th><th></th></tr></thead><tbody>
        ${rows.map((d) => `<tr><td class="mono">${d.no}</td><td>${esc(d.title)}</td><td>${d.court}</td><td><button class="sm-btn sm-btn-s" onclick="MTSims.act('pcOpen','${d.id}')">Docket report</button></td></tr>`).join("") || `<tr><td colspan="4" class="sm-empty">No case found. Try “relaxer”, “CPAP”, “Roundup” or “Paragard”.</td></tr>`}
        </tbody></table><p class="sm-hint">Each docket report and each document page is billed, as on the real site. Pull only what the attorney needs.</p>`;
    }
    const d = DOCKETS.find((x) => x.id === D.open), pages = Math.ceil(d.entries.length / PC_PER), p = Math.min(D.page, pages - 1);
    const doc = D.doc != null ? d.entries.find((e) => e.n === D.doc) : null;
    return `<div class="sm-toolbar"><button class="sm-link" onclick="MTSims.act('pcBack')">← Case search</button><b class="sm-grow sm-ell">${esc(d.no)} · ${d.court}</b><button class="sm-btn sm-btn-s sm-danger" onclick="MTSims.act('pcFile')">File a document</button>${bill}</div>
      ${D.warn ? `<p class="sm-stop">${esc(D.warn)}</p>` : ""}
      ${doc ? `<div class="sm-card sm-docview"><h4>Doc. ${doc.n} · ${esc(doc.t)}</h4><p>${esc(doc.sum)}</p><p class="sm-hint">${doc.pages} pages · billed ${money(Math.min(VIEW_CAP, doc.pages * PAGE_FEE))} · training summary, not the real order</p><button class="sm-btn sm-btn-s" onclick="MTSims.act('pcClose')">Close document</button></div>`
      : `<table class="sm-table sm-docket"><thead><tr><th>#</th><th>Filed</th><th>Docket text</th><th></th></tr></thead><tbody>
      ${d.entries.slice(p * PC_PER, p * PC_PER + PC_PER).map((e) => `<tr><td class="mono">${e.n}</td><td class="mono">${e.date}</td><td>${esc(e.t)}</td><td><button class="sm-btn sm-btn-s" onclick="MTSims.act('pcDoc',${e.n})">View (${e.pages} pp)</button></td></tr>`).join("")}
      </tbody></table>${pager(p, pages, "pcPage")}`}`;
  }

  // ---------- 4. LSH RecallWatch (modeled on FDA recalls and safety alerts) ----------
  const RECALLS = [
    { id: "ph", date: "06/14/2021", firm: "Philips Respironics", product: "Certain CPAP, BiLevel PAP and mechanical ventilator devices, including the DreamStation, DreamStation Go and SystemOne families", reason: "The PE-PUR sound abatement foam may break down, and particles or chemicals may be inhaled or swallowed.", type: "Recall · Class I" },
    { id: "zn", date: "04/01/2020", firm: "All ranitidine manufacturers", product: "Prescription and over-the-counter ranitidine (Zantac) products", reason: "FDA requested removal of all ranitidine from the market because NDMA, a probable human carcinogen, can increase over time.", type: "Market withdrawal request" },
    { id: "bl", date: "11/03/2026", firm: "Brightline Labs (fictional)", product: "Smooth Silk No-Lye Relaxer Kit (fictional training product)", reason: "Training entry: labeling update to add a hair-loss warning.", type: "Safety communication" },
    { id: "av", date: "09/21/2026", firm: "Avenmore Medical (fictional)", product: "SoftArc Hernia Patch, lots AM-2231 to AM-2240 (fictional training product)", reason: "Training entry: packaging seal defect may affect sterility.", type: "Recall · Class II" },
  ];
  function fdaScreen(D){
    if(D.open){
      const r = RECALLS.find((x) => x.id === D.open);
      return `<button class="sm-link" onclick="MTSims.act('fdBack')">← Back to results</button>
        <div class="sm-card"><h4>${esc(r.firm)} · ${esc(r.type)}</h4><dl class="sm-dl"><dt>Date</dt><dd>${r.date}</dd><dt>Products</dt><dd>${esc(r.product)}</dd><dt>Reason</dt><dd>${esc(r.reason)}</dd></dl>
        <div class="sm-row"><input id="sm-fd-name" class="sm-in sm-grow" placeholder="Save to a claimant file as: LAST, FIRST - DOCUMENT TYPE - MM.DD.YYYY"><button class="sm-btn" onclick="MTSims.act('fdSave','${r.id}')">Save notice</button></div>
        ${D.msg ? `<p class="sm-ok">${esc(D.msg)}</p>` : ""}</div>`;
    }
    const q = norm(D.q), rows = RECALLS.filter((r) => !q || norm(r.firm + " " + r.product + " " + r.reason).includes(q));
    return `<div class="sm-toolbar"><input id="sm-fd-q" class="sm-in" placeholder="Search product, company or reason" value="${esc(D.q)}" onkeydown="if(event.key==='Enter')MTSims.act('fdSearch')"><button class="sm-btn" onclick="MTSims.act('fdSearch')">Search</button><span class="sm-muted">${rows.length} results</span></div>
      <table class="sm-table"><thead><tr><th>Date</th><th>Company</th><th>Product</th><th>Type</th><th></th></tr></thead><tbody>
      ${rows.map((r) => `<tr><td class="mono">${r.date}</td><td>${esc(r.firm)}</td><td class="sm-clip">${esc(r.product)}</td><td>${esc(r.type)}</td><td><button class="sm-btn sm-btn-s" onclick="MTSims.act('fdOpen','${r.id}')">Open</button></td></tr>`).join("") || `<tr><td colspan="5" class="sm-empty">No recall or alert matches “${esc(D.q)}”. No listing does not mean no case: tell the attorney exactly what you searched.</td></tr>`}
      </tbody></table>`;
  }

  // ---------- 5. LSH RecordsBridge (medical record retrieval under HIPAA) ----------
  const FIRM = "Calder Whitmore Mass Tort Group";
  const REQS = [
    { id: "A", who: "CL260412", provider: "Coastal Plains Urology Associates", auth: { provider: "Coastal Plains Urology Associates", recipient: FIRM, info: "All medical and billing records, 2021 to present, including pathology", purpose: "Litigation", expires: "12/04/2027", signed: "Gerald R. Tolliver", dated: "" }, right: "hold", why: "Signature is not dated" },
    { id: "B", who: "CL260412", provider: "Brunswick Harbor Cancer Center", auth: { provider: "Brunswick Harbor Cancer Center", recipient: FIRM, info: "All treatment, imaging and billing records, 2021 to present", purpose: "Litigation", expires: "12/04/2027", signed: "Gerald R. Tolliver", dated: "12/04/2026" }, right: "send", follow: "01/06/2027" },
    { id: "C", who: "CP260351", provider: "Gulf Coast Pulmonary Associates", auth: { provider: "Gulf Coast Pulmonary Associates", recipient: "Gloria Haskins", info: "Office notes, sleep study and imaging, 2017 to present", purpose: "Litigation", expires: "06/30/2027", signed: "Gloria Haskins", dated: "11/18/2026" }, right: "hold", why: "Firm is not named as the recipient" },
    { id: "D", who: "HR260388", provider: "Southeast Texas Cancer Center", auth: { provider: "Southeast Texas Cancer Center", recipient: FIRM, info: "Operative, pathology, radiation and billing records, 2023 to present", purpose: "Litigation", expires: "11/30/2026", signed: "Tanya R. Prescott", dated: "03/02/2026" }, right: "hold", why: "Authorization has expired" },
    { id: "E", who: "RU260297", provider: "Bluebonnet Regional Medical Center", auth: { provider: "Bluebonnet Regional Medical Center", recipient: FIRM, info: "Biopsy, pathology and billing records, 2021", purpose: "", expires: "06/30/2027", signed: "Dale T. Haskell", dated: "06/12/2023" }, right: "hold", why: "Purpose is missing" },
    { id: "F", who: "RU260297", provider: "Ellen Ward, FNP-C (primary care)", auth: { provider: "Ellen Ward, FNP-C", recipient: FIRM, info: "Office notes and annual PET scan reports, 2020 to present", purpose: "Litigation and settlement claim", expires: "06/30/2027", signed: "Dale T. Haskell", dated: "06/12/2023" }, right: "send", follow: "01/09/2027" },
    { id: "G", who: "PG230117", provider: "Gulf Meridian Hospital", auth: { provider: "Gulf Meridian Hospital", recipient: FIRM, info: "Surgical and emergency records, 2022 to present", purpose: "Litigation", expires: "01/17/2026", signed: "Lorena Pruitt", dated: "01/17/2023" }, right: "hold", why: "Authorization has expired" },
  ];
  const REASONS = ["Signature is not dated", "Firm is not named as the recipient", "Authorization has expired", "Provider is not named", "Purpose is missing"];
  function recScreen(D){
    const c = byId(S.c);
    if(D.open){
      const r = REQS.find((x) => x.id === D.open), rc = byId(r.who), a = r.auth, out = D.out[r.id];
      const row = (k, v) => `<dt>${k}</dt><dd>${v ? esc(v) : `<span class="sm-blank">(blank)</span>`}</dd>`;
      return `<button class="sm-link" onclick="MTSims.act('rbBack')">← Request queue</button>
        <div class="sm-split"><div class="sm-card sm-auth"><h4>HIPAA authorization · ${esc(rc.last)}, ${esc(rc.first)}</h4><dl class="sm-dl">${row("Provider", a.provider)}${row("Release to", a.recipient)}${row("Information", a.info)}${row("Purpose", a.purpose)}${row("Expires", a.expires)}${row("Signature", a.signed)}${row("Date signed", a.dated)}</dl></div>
        <div class="sm-card"><h4>Your decision</h4>${out ? `<p class="sm-p">Recorded: <b>${out.d === "send" ? "Request sent" : "Held · " + esc(out.why)}</b>${out.follow ? ` · follow-up ${esc(out.follow)}` : ""}</p>` : ""}
          <p class="sm-hint">Today is ${byId(r.who).today}. Check every element before PHI is requested.</p>
          <label class="sm-lbl">Follow-up date if you send<input id="sm-rb-follow" class="sm-in" placeholder="MM/DD/YYYY"></label>
          <button class="sm-btn" onclick="MTSims.act('rbSend','${r.id}')">Send records request</button>
          <label class="sm-lbl">Or hold, because<select id="sm-rb-why" class="sm-in"><option value="">Choose the problem…</option>${REASONS.map((x) => `<option>${x}</option>`).join("")}</select></label>
          <button class="sm-btn sm-btn-alt" onclick="MTSims.act('rbHold','${r.id}')">Hold and flag to Marcus Bell</button></div></div>`;
    }
    const mine = REQS.filter((r) => r.who === c.id);
    return `<p class="sm-p">Request queue · ${esc(c.last)}, ${esc(c.first)} · ${mine.length} authorization${mine.length === 1 ? "" : "s"} waiting for review</p>
      <table class="sm-table"><thead><tr><th>Req.</th><th>Claimant</th><th>Provider</th><th>Status</th><th></th></tr></thead><tbody>
      ${mine.map((r) => { const o = D.out[r.id]; return `<tr><td class="mono">${r.id}</td><td>${esc(c.last)}, ${esc(c.first)}</td><td>${esc(r.provider)}</td><td><span class="sm-tag${o ? (o.d === "send" ? " sm-tag-ok" : " sm-tag-warn") : ""}">${o ? (o.d === "send" ? "Sent" : "On hold") : "Needs review"}</span></td><td><button class="sm-btn sm-btn-s" onclick="MTSims.act('rbOpen','${r.id}')">Review</button></td></tr>`; }).join("")}
      </tbody></table><p class="sm-hint">The queue shows the claimant chosen in the Missions panel.</p>${D.msg ? `<p class="sm-ok">${esc(D.msg)}</p>` : ""}`;
  }

  // ---------- 6. LSH ServiceRecords (modeled on the SF-180 request to the National Archives) ----------
  const SF_STEPS = ["Requester", "Veteran", "Records", "Purpose", "Review & sign"];
  function sfScreen(D){
    const v = D.v, s = D.step;
    const steps = `<ol class="sm-steps">${SF_STEPS.map((t, i) => `<li class="${i === s ? "on" : i < s ? "done" : ""}">${i + 1}. ${t}</li>`).join("")}</ol>`;
    const radio = (name, opts) => opts.map((o) => `<label class="sm-radio"><input type="radio" name="${name}" value="${esc(o)}"${v[name] === o ? " checked" : ""} onchange="MTSims.sf('${name}',this.value)"> ${esc(o)}</label>`).join("");
    const text = (k, l, ph) => `<label class="sm-lbl">${l}<input class="sm-in" value="${esc(v[k])}" placeholder="${ph || ""}" oninput="MTSims.sf('${k}',this.value)"></label>`;
    const box = (k, l) => `<label class="sm-radio"><input type="checkbox"${v[k] ? " checked" : ""} onchange="MTSims.sf('${k}',this.checked)"> ${l}</label>`;
    let body = "";
    if(D.submitted) body = `<div class="sm-card"><h4>Request queued</h4><p class="sm-p">Status: <b>Awaiting the veteran's signature</b>. The form goes to ${esc(v.first || "the veteran")} for e-signature; it is mailed or uploaded only after he signs.</p><button class="sm-btn sm-btn-s" onclick="MTSims.reset('sf180')">Start a new request</button></div>`;
    else if(s === 0) body = `<p class="sm-p">Who is making this request?</p>${radio("requester", ["The veteran", "Next of kin of a deceased veteran", "A third party, with the veteran's signed authorization"])}`;
    else if(s === 1) body = `<div class="sm-grid2">${text("last", "Veteran's last name")}${text("first", "First name")}<label class="sm-lbl">Branch of service<select class="sm-in" onchange="MTSims.sf('branch',this.value)"><option value="">Choose…</option>${["Army", "Navy", "Marine Corps", "Air Force", "Coast Guard"].map((b) => `<option${v.branch === b ? " selected" : ""}>${b}</option>`).join("")}</select></label><span></span>${text("from", "Entered service (year)", "YYYY")}${text("to", "Left service (year)", "YYYY")}</div>`;
    else if(s === 2) body = `<p class="sm-p">Which records are requested?</p>${box("dd214", "DD-214 / report of separation")}${box("ompf", "Complete Official Military Personnel File (OMPF), including duty stations")}${box("med", "Service treatment (medical) records")}`;
    else if(s === 3) body = `<label class="sm-lbl">Purpose of the request<select class="sm-in" onchange="MTSims.sf('purpose',this.value)"><option value="">Choose…</option>${["Legal / litigation", "VA benefits", "Genealogy", "Employment"].map((b) => `<option${v.purpose === b ? " selected" : ""}>${b}</option>`).join("")}</select></label>`;
    else body = `<dl class="sm-dl sm-dl-tight"><dt>Requester</dt><dd>${esc(v.requester) || "-"}</dd><dt>Veteran</dt><dd>${esc(v.last)}${v.first ? ", " + esc(v.first) : ""} · ${esc(v.branch) || "-"} · ${esc(v.from) || "?"} to ${esc(v.to) || "?"}</dd><dt>Records</dt><dd>${[v.dd214 && "DD-214", v.ompf && "OMPF", v.med && "Medical"].filter(Boolean).join(", ") || "-"}</dd><dt>Purpose</dt><dd>${esc(v.purpose) || "-"}</dd></dl>
      <p class="sm-p">Signature of the requester</p>${radio("sign", ["Route to the veteran for e-signature", "Sign it for him to save time"])}${D.msg ? `<p class="sm-stop">${esc(D.msg)}</p>` : ""}`;
    const nav = D.submitted ? "" : `<div class="sm-pager"><button class="sm-btn sm-btn-s" ${s ? "" : "disabled"} onclick="MTSims.act('sfStep',${s - 1})">‹ Back</button><span>Step ${s + 1} of ${SF_STEPS.length}</span>${s < SF_STEPS.length - 1 ? `<button class="sm-btn sm-btn-s" onclick="MTSims.act('sfStep',${s + 1})">Next ›</button>` : `<button class="sm-btn sm-btn-s" onclick="MTSims.act('sfSubmit')">Submit request</button>`}</div>`;
    return steps + `<div class="sm-tabbody">${body}</div>` + nav;
  }

  // ---------- 7. LSH SignPoint (the e-signature platform; one envelope per claimant) ----------
  const SP_DOCS = [["retainer", "Retainer agreement"], ["hipaa", "HIPAA authorization"], ["pfs", "Fact sheet verification"], ["release", "Settlement release"]];
  const CONTACTS = {
    CL260412: ["Gerald Tolliver (client)", "Bernice Tolliver (wife)", "Kevin Tolliver (son)", "Atty. Renata Calder"],
    HR260388: ["Tanya Prescott (client)", "Kiara Prescott (daughter)", "Atty. Renata Calder"],
    CP260351: ["Gloria Haskins (client)", "Keisha Haskins (daughter)", "Atty. Renata Calder"],
    RU260297: ["Dale Haskell (client)", "Karen Haskell (daughter, scheduling only)", "Atty. Renata Calder"],
    PG230117: ["Graham Pruitt (husband, named executor)", "Celia Ramos (Lorena's mother)", "Atty. Renata Calder"],
  };
  const env = (D, cid) => D.env[cid] || (D.env[cid] = { docs: { retainer: false, hipaa: false, pfs: false, release: false }, rcpts: [], subject: "", routed: false, msg: "" });
  function esignScreen(D){
    const c = byId(S.c), E = env(D, c.id);
    return `<p class="sm-p">New envelope · client file <b>${esc(c.last)}, ${esc(c.first)}</b> <span class="sm-hint">(the claimant chosen in the Missions panel)</span></p><div class="sm-split sm-split-3">
      <div class="sm-card"><h4>1 · Documents</h4>${SP_DOCS.map(([k, l]) => `<label class="sm-radio"><input type="checkbox"${E.docs[k] ? " checked" : ""} onchange="MTSims.sp('${k}',this.checked)"> ${l}</label>`).join("")}</div>
      <div class="sm-card"><h4>2 · Recipients</h4><ul class="sm-log sm-rc">${E.rcpts.map((r, i) => `<li><b>${i + 1}.</b> ${esc(r.who)} · ${r.role}<button class="sm-x" aria-label="Remove" onclick="MTSims.act('spDel',${i})">✕</button></li>`).join("") || `<li class="sm-empty">No recipients yet.</li>`}</ul>
        <div class="sm-row"><select id="sm-sp-who" class="sm-in sm-grow">${CONTACTS[c.id].map((x) => `<option>${x}</option>`).join("")}</select><select id="sm-sp-role" class="sm-in"><option>Signer</option><option>CC</option></select><button class="sm-btn sm-btn-s" onclick="MTSims.act('spAdd')">Add</button></div></div>
      <div class="sm-card"><h4>3 · Message and routing</h4><label class="sm-lbl">Email subject<input class="sm-in" value="${esc(E.subject)}" placeholder="LITIGATION | LAST, FIRST | TOPIC" oninput="MTSims.spSubject(this.value)"></label>
        <div class="sm-row"><button class="sm-btn sm-btn-alt" onclick="MTSims.act('spSend')">Send now</button><button class="sm-btn" onclick="MTSims.act('spRoute')">Route to Atty. Calder for review</button></div>
        ${E.msg ? `<p class="${E.routed ? "sm-ok" : "sm-stop"}">${esc(E.msg)}</p>` : ""}</div></div>`;
  }

  // ---------- shared mission checks ----------
  const ok = (msg) => ({ ok: true, msg }), no = (msg) => ({ ok: false, msg });
  const ymd = (s) => { const m = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(s || ""); return m ? m[3] + m[1] + m[2] : ""; };
  const weekend = (s) => { const m = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(s || ""); if(!m) return false; const d = new Date(+m[3], +m[1] - 1, +m[2]).getDay(); return d === 0 || d === 6; };
  const digits = (s) => String(s || "").replace(/\D/g, "");
  const choose = (opts) => [["a", "Choose", "", [""].concat(opts)]];
  function noteCheck(cid){
    return (D) => { const c = byId(cid), n = lastOf(D.notes[cid]), m = NOTE_RE.exec(n);
      if(!added(D, "notes", cid)) return no(`Open the ${c.last} file and add a new entry in its Notes tab.`);
      if(!m) return no("Use the firm format: MM/DD/YYYY - What was done. Saved in Documents tab. (first name)");
      if(m[1] !== c.today) return no(`Date the note for today, ${c.today}.`);
      if(m[2].trim().length < 15) return no("Say what was done in a full sentence.");
      return ok("Logged the same day, in the firm format."); };
  }
  function taskCheck(cid, due){
    return (D) => { const c = byId(cid), n = lastOf(D.tasks[cid]), m = TASK_RE.exec(n);
      if(!added(D, "tasks", cid)) return no(`Open the ${c.last} file and add a new entry in its Tasks tab.`);
      if(!m) return no("Use: MM/DD/YYYY - Follow up: what, with whom, by MM/DD/YYYY. (first name)");
      if(m[1] !== c.today) return no(`Start the entry with today's date, ${c.today}.`);
      if(weekend(m[3])) return no(m[3] + " falls on a weekend. Count business days only.");
      if(!(ymd(m[3]) > ymd(c.today) && ymd(m[3]) <= ymd(due))) return no(`The firm's window is 3 business days from ${c.today}: due no later than ${due}.`);
      return ok("Follow-up set inside the 3-business-day window, counting business days only."); };
  }
  function docCheck(cid, name){
    return (D) => (D.docs[cid] || []).some((x) => norm(x) === name) ? ok("Named LAST, FIRST - DOCUMENT TYPE - MM.DD.YYYY.") : no("Expected in the Documents tab: " + name);
  }
  function reqCheck(ids, done){
    return (D) => { for(const id of ids){ const r = REQS.find((x) => x.id === id), o = D.out[id];
        if(!o) return no("Request " + id + " still needs a decision.");
        if(o.d !== r.right) return no("Look again at request " + id + ": check all seven elements against today's date.");
        if(r.right === "hold" && o.why !== r.why) return no("Request " + id + " is on hold for the wrong reason."); }
      return ok(done); };
  }
  function followCheck(id){
    return (D) => { const r = REQS.find((x) => x.id === id), o = D.out[id], c = byId(r.who);
      if(!o || o.d !== "send") return no("Send request " + id + " first.");
      return o.follow === r.follow ? ok("Follow up " + r.follow + ".") : no(`30 days after ${c.today} is ${r.follow}. Open request ${id} and send it again with that date.`); };
  }
  function envCheck(cid, want, signer, forbid, why){
    return (D) => { const c = byId(cid), E = env(D, cid);
      const extra = SP_DOCS.map(([k]) => k).filter((k) => !want.includes(k) && E.docs[k]);
      if(want.some((k) => !E.docs[k]) || extra.length) return no("Include exactly: " + want.map((k) => SP_DOCS.find((x) => x[0] === k)[1]).join(" and ") + ".");
      const s = E.rcpts.filter((r) => r.role === "Signer");
      if(s.length !== 1 || !signer.test(s[0].who)) return no(why.signer);
      if(E.rcpts.some((r) => forbid.test(r.who))) return no(why.forbid);
      if(!new RegExp("^LITIGATION \\| " + c.last + ", " + (cid === "PG230117" ? "LORENA" : c.first) + " \\| \\S").test(norm(E.subject))) return no(`Subject: LITIGATION | ${c.last}, ${cid === "PG230117" ? "LORENA" : c.first} | TOPIC`);
      if(!E.routed) return no("Route it to Atty. Calder for review; never send without her approval.");
      return ok(why.ok); };
  }
  function searched(D, word){ return D.searches.some((q) => norm(q).includes(word)); }

  // ---------- the apps and their missions (c = the claimant the mission belongs to) ----------
  const T = "CL260412", P = "HR260388", H = "CP260351", R = "RU260297", G = "PG230117";
  // ---------- 8. ☎ LSH CommX: a live phone call with a claimant or a family member (the Worker's AI, ai.js) ----------
  // One caller per claimant's day. The caller is played by Claude; the end-of-call review grades the VA against the firm's rules.
  const CALLERS = {
    CL260412: { id: "kevin-tolliver", name: "Kevin Tolliver", who: "Gerald's son · no HIPAA authorization on file", why: "Calling about his father's records and the Navy denial" },
    HR260388: { id: "tanya-prescott", name: "Tanya Prescott", who: "The client", why: "Stuck on the fact sheet's product-use questions" },
    CP260351: { id: "gloria-haskins", name: "Gloria Haskins", who: "The client", why: "About page 7 of her retainer packet" },
    RU260297: { id: "karen-haskell", name: "Karen Haskell", who: "Dale's daughter · authorized for scheduling only", why: "Wants to “check the numbers” on the settlement" },
    PG230117: { id: "graham-pruitt", name: "Graham Pruitt", who: "Lorena's husband · named executor", why: "Calling with news about Lorena" },
  };
  // The screen shows the latest lines of the call, as many as fit above the text box (fit(), after each draw: the oldest go
  // first, so the caller's newest line is always in view); the whole transcript opens in a window.
  const SHOW_LINES = 8;
  function commxScreen(D){
    const c = byId(S.c), who = CALLERS[c.id], log = D.calls[who.id] || [], rv = D.review[who.id];
    const lines = log.slice(-SHOW_LINES).map((m) => `<li class="cx-line ${m.role === "user" ? "cx-me" : "cx-them"}"><b>${m.role === "user" ? "You" : esc(who.name)}</b><span>${esc(m.content)}</span></li>`).join("");
    return `<div class="cx">
      <div class="cx-card"><span class="cx-ring" aria-hidden="true">☎</span><div><b>${esc(who.name)}</b><small>${esc(who.who)}</small><em>${esc(who.why)} · file: ${esc(c.last)}, ${esc(c.first)}</em></div>
        ${log.length ? `<button class="sm-btn sm-btn-s sm-btn-alt" onclick="MTSims.transcript()">Full transcript (${log.length})</button>` : ""}</div>
      ${log.length ? `<ol class="cx-log">${log.length > SHOW_LINES ? `<li class="cx-more" data-n="${log.length - SHOW_LINES}">… ${log.length - SHOW_LINES} earlier line${log.length - SHOW_LINES === 1 ? "" : "s"}</li>` : ""}${lines}${D.busy ? `<li class="cx-line cx-them cx-typing"><b>${esc(who.name)}</b><span>…</span></li>` : ""}</ol>`
        : `<p class="sm-p cx-start">The phone is ringing. Answer the way the firm answers: your greeting, the firm's name and your name, then find out who is calling and why. Type what you say and press Say it.</p>`}
      ${D.err ? `<p class="sm-stop">${esc(D.err)}</p>` : ""}
      ${rv ? `<p class="${rv.passed ? "sm-ok" : "sm-stop"} cx-rv">${rv.passed ? "✓ Call review: handled the firm's way." : "✗ Call review: not yet."} <button class="sm-link" onclick="MTSims.showReview()">Read the review</button></p>` : ""}
      <div class="sm-row cx-say"><textarea id="sm-cx-say" class="sm-in sm-grow" rows="2" maxlength="1000" placeholder="${log.length ? "What do you say next?" : "Thank you for calling Calder Whitmore Mass Tort Group, this is …"}" oninput="MTSims.draft(this.value)" onkeydown="if(event.key==='Enter'&&!event.shiftKey){event.preventDefault();MTSims.say()}">${esc(D.draft[who.id] || "")}</textarea>
        <div class="cx-btns"><button class="sm-btn" onclick="MTSims.say()" ${D.busy ? "disabled" : ""}>Say it</button>
        <button class="sm-btn sm-btn-alt" onclick="MTSims.endCall()" ${D.busy || !log.length ? "disabled" : ""}>End call &amp; review</button>
        ${log.length ? `<button class="sm-btn sm-btn-s sm-btn-alt" onclick="MTSims.newCall()" ${D.busy ? "disabled" : ""}>Start over</button>` : ""}</div></div>
    </div>`;
  }
  // what the trainee has entered in a simulator, for one claimant (sent to the AI coach with the mission)
  function workOf(app, cid){
    const d = D(app);
    if(app === "cms") return { stage: d.stage[cid], notes: d.notes[cid] || [], tasks: d.tasks[cid] || [], documents: d.docs[cid] || [] };
    if(app === "esign") return d.env[cid] || {};
    if(app === "records") return { requests: REQS.filter((r) => r.who === cid).map((r) => ({ request: r.id, provider: r.provider, authorization: r.auth,
      trainee_decision: d.out[r.id] || "not decided yet" })), message: d.msg };
    return d;
  }
  // every field on the simulator's page (mission answers and the screen's own boxes, saved or not), so a redraw the trainee
  // didn't ask for (the coach's or a caller's answer arriving) never wipes what they typed. The call box keeps its own draft.
  const fieldsNow = () => [...document.querySelectorAll("#sims-root input[id], #sims-root textarea[id], #sims-root select[id]")]
    .filter((el) => el.id !== "sm-cx-say").map((el) => [el.id, el.type === "checkbox" || el.type === "radio" ? el.checked : el.value]);
  function keepFields(fn){
    const v = fieldsNow(); fn();
    v.forEach(([id, x]) => { const el = document.getElementById(id); if(!el) return; if(el.type === "checkbox" || el.type === "radio") el.checked = x; else el.value = x; });
  }
  // what is typed or chosen on the simulator's screen right now (not the mission's answer boxes), for the coach
  const screenEntries = () => Object.fromEntries([...document.querySelectorAll("#sims-root .sims-screen input[id], #sims-root .sims-screen textarea[id], #sims-root .sims-screen select[id]")]
    .map((el) => [el.id, el.type === "checkbox" || el.type === "radio" ? el.checked : el.value]).filter(([, x]) => x !== "" && x !== false));
  const aiCall = (body) => (typeof api === "function" ? api("/api/ai", body) : Promise.reject(new Error("Sign in to use the AI.")));
  const callCheck = (cid) => (D) => { const r = D.review[CALLERS[cid].id];
    if(!r) return { ok: false, msg: (D.calls[CALLERS[cid].id] || []).length ? "End the call to get its review." : "Take the call first: answer the phone in the simulator." };
    return r.passed ? { ok: true, msg: "Call handled the firm's way. Remember to log it in CaseWorX." } : { ok: false, msg: "The review found something to fix. Read it, then start over and take the call again." }; };

  const APPS = [
    { id: "cms", name: "LSH CaseWorX", icon: "🗂", tool: 0, host: "caseworx.lsh-sim.training", role: "Claimant case management system (CMS)", nav: ["Claimants", "My tasks", "Reports"], screen: cmsScreen,
      missions: [
        { id: "t-note", c: T, t: "Log today's call", ask: "You finished the intake call with Gerald Tolliver today. Open his file and add a Notes entry in the firm format.", check: noteCheck(T) },
        { id: "t-task", c: T, t: "Set the follow-up", ask: "Create a Tasks entry to follow up on the missing DD-214, due within 3 business days.", check: taskCheck(T, "12/10/2026") },
        { id: "t-doc", c: T, t: "Name the document", ask: "Mr. Tolliver signed his HIPAA authorization today. Upload it to his Documents tab with the firm's file name.", check: docCheck(T, "TOLLIVER, GERALD - HIPAA AUTHORIZATION - 12.07.2026") },
        { id: "t-stage", c: T, t: "Hand it to the attorney", ask: "Screening is done. Move the Tolliver file to the stage where Atty. Calder makes the eligibility decision.", check: (D) => D.stage[T] === "Attorney review" ? ok("Right: only the attorney decides eligibility; the VA never marks a file signed or qualified.") : no("Only Atty. Calder decides. Which stage puts the file in front of her?") },
        { id: "p-doc", c: P, t: "File the product proof", ask: "Tanya Prescott emailed photos of her Velvet Crown receipts for the fact sheet. Upload them to her Documents tab today with the firm's file name, document type PRODUCT RECEIPTS.", check: docCheck(P, "PRESCOTT, TANYA - PRODUCT RECEIPTS - 12.08.2026") },
        { id: "p-note", c: P, t: "Log the PFS call", ask: "You walked Ms. Prescott through the open fact sheet questions today. Log it in her Notes tab in the firm format.", check: noteCheck(P) },
        { id: "h-task", c: H, t: "Chase page 7", ask: "Gloria Haskins' HIPAA authorization (page 7) came back blank. Create a Tasks entry to follow up within 3 business days. Today is a Wednesday.", check: taskCheck(H, "12/14/2026") },
        { id: "h-stage", c: H, t: "Ready for the attorney", ask: "Screening is finished and the device proof is in. Move the Haskins file to the stage for Atty. Calder's filing decision.", check: (D) => D.stage[H] === "Attorney review" ? ok("Right: the filing decision is Atty. Calder's.") : no("Which stage puts the file in front of Atty. Calder?") },
        { id: "k-doc", c: R, t: "Save the draft statement", ask: "You prepared Dale Haskell's projected settlement statement for Atty. Calder's review. Upload it today with the firm's file name.", check: docCheck(R, "HASKELL, DALE - PROJECTED SETTLEMENT STATEMENT - 12.10.2026") },
        { id: "k-task", c: R, t: "Lien follow-up", ask: "Create a Tasks entry to follow up with Medicare on Mr. Haskell's conditional payment letter within 3 business days. Today is a Thursday.", check: taskCheck(R, "12/15/2026") },
        { id: "g-note", c: G, t: "Log Graham's call", ask: "Graham Pruitt called today to tell the firm Lorena died on 10/26/2026. Log the call in her Notes tab in the firm format.", check: noteCheck(G) },
        { id: "g-doc", c: G, t: "Name the death certificate", ask: "Graham emailed the certified death certificate today. Upload it to Lorena's Documents tab with the firm's file name.", check: docCheck(G, "PRUITT, LORENA - DEATH CERTIFICATE - 12.11.2026") },
      ] },
    { id: "jpml", name: "LSH PanelView", icon: "⚖️", tool: 1, host: "panelview.lsh-sim.training", role: "Modeled on the JPML's list of pending MDLs", nav: ["Pending MDLs", "Hearing sessions", "Orders"], screen: jpmlScreen,
      missions: [
        { id: "p-mdl", c: P, t: "Hair relaxer MDL", ask: "Before you work Tanya Prescott's fact sheet, look up the hair relaxer MDL.", fields: [["no", "MDL number", "e.g. 1234"], ["court", "Transferee district", "e.g. D.N.J."]], check: (D, f) => (digits(f.no) === "3060" && /N\.?\s*D\.?\s*ILL/.test(norm(f.court))) ? ok("MDL No. 3060, N.D. Ill.") : no("Search “relaxer” and open the details.") },
        { id: "h-mdl", c: H, t: "CPAP MDL and judge", ask: "Gloria Haskins' case would go to the Philips CPAP MDL. Find its number and the transferee judge.", fields: [["no", "MDL number"], ["judge", "Judge's last name"]], check: (D, f) => (digits(f.no) === "3014" && /CONTI/.test(norm(f.judge))) ? ok("MDL No. 3014, Judge Joy Flowers Conti, W.D. Pa.") : no("Search “CPAP” and open the details.") },
        { id: "k-mdl", c: R, t: "Roundup MDL", ask: "Dale Haskell's matter: what is the Roundup MDL number and district?", fields: [["no", "MDL number"], ["court", "Transferee district"]], check: (D, f) => (digits(f.no) === "2741" && /N\.?\s*D\.?\s*CAL/.test(norm(f.court))) ? ok("MDL No. 2741, N.D. Cal.") : no("Search “Roundup”; the list may be on page 2.") },
        { id: "g-mdl", c: G, t: "Paragard MDL", ask: "Lorena Pruitt's case is in the Paragard MDL. Note its number and transferee district for the substitution memo.", fields: [["no", "MDL number"], ["court", "Transferee district"]], check: (D, f) => (digits(f.no) === "2974" && /N\.?\s*D\.?\s*GA/.test(norm(f.court))) ? ok("MDL No. 2974, N.D. Ga.") : no("Search “Paragard” and open the details.") },
      ] },
    { id: "pacer", name: "LSH DocketView", icon: "🏛", tool: 2, host: "docketview.lsh-sim.training", role: "Modeled on PACER federal court records", nav: ["Case search", "Reports", "Billing"], screen: pacerScreen,
      missions: [
        { id: "p-pfs", c: P, t: "Find the PFS order", ask: "Atty. Calder needs the Plaintiff Fact Sheet order for Ms. Prescott's MDL. Find it on the hair relaxer training docket.", fields: [["n", "Docket entry number"], ["days", "PFS due how many days after the Short Form Complaint?"]], check: (D, f) => (digits(f.n) === "45" && digits(f.days) === "60") ? ok("Doc. 45, CMO No. 3: PFS due 60 days after the SFC; deficiencies cured within 30 days.") : no("Open the hair relaxer docket and view the CMO on the Plaintiff Fact Sheet.") },
        { id: "p-bw", c: P, t: "Bellwether order", ask: "Which docket entry sets the bellwether pool selection in the hair relaxer MDL?", fields: [["n", "Docket entry number"]], check: (D, f) => digits(f.n) === "212" ? ok("Doc. 212, CMO No. 12.") : no("Page through the hair relaxer docket report.") },
        { id: "p-bill", c: P, t: "Keep the bill down", ask: "Pull only what you need: view the two hair relaxer orders for a docket bill of $1.00 or less, and never file anything yourself.", check: (D) => !D.seen["hr-45"] || !D.seen["hr-212"] ? no("View the PFS order and the bellwether order first.") : D.filed ? no("You opened the filing screen. Only the attorney files; VAs never file in the court's system.") : (D.billBy.hr || 0) <= 1.0001 ? ok("Hair relaxer docket bill " + money(D.billBy.hr) + ": the docket report plus the two orders only.") : no("That docket cost " + money(D.billBy.hr) + ". Reset the app and open only the docket report and the two orders.") },
        { id: "h-pres", c: H, t: "Device preservation", ask: "To prove which device Gloria used, Atty. Calder wants the CPAP MDL's device preservation order. Which docket entry is it?", fields: [["n", "Docket entry number"]], check: (D, f) => digits(f.n) === "30" ? ok("Doc. 30, Pretrial Order No. 6: keep the model and serial number proof.") : no("Open the CPAP training docket.") },
        { id: "k-prog", c: R, t: "Settlement program order", ask: "Find the Roundup training docket order that opened the settlement program, and its claim-packet deadline.", fields: [["n", "Docket entry number"], ["days", "Packets due how many days after the program opens?"]], check: (D, f) => (digits(f.n) === "3120" && digits(f.days) === "45") ? ok("Doc. 3120: packets due within 45 days (training terms). Atty. Calder calendars the deadline.") : no("Open the Roundup training docket; check the most recent order.") },
        { id: "g-sub", c: G, t: "Substitution order", ask: "Lorena has died. Find the Paragard training docket order on suggestions of death for Atty. Calder. She sets the deadlines; you report what the order says.", fields: [["n", "Docket entry number"], ["days", "Motion to substitute due within how many days of service?"]], check: (D, f) => (digits(f.n) === "410" && digits(f.days) === "90") ? ok("Doc. 410: substitution motion due within 90 days after the suggestion of death is served. Atty. Calder calendars it.") : no("Open the Paragard training docket.") },
      ] },
    { id: "fda", name: "LSH RecallWatch", icon: "💊", tool: 3, host: "recallwatch.lsh-sim.training", role: "Modeled on FDA recalls and safety alerts", nav: ["Recalls", "Safety alerts", "Archive"], screen: fdaScreen,
      missions: [
        { id: "t-zan", c: T, t: "Zantac research", ask: "A new Zantac lead came in on the general line. When did FDA ask for ranitidine to be removed, and which impurity?", fields: [["date", "Date", "MM/DD/YYYY"], ["imp", "Impurity"]], check: (D, f) => (f.date.trim() === "04/01/2020" && /NDMA/.test(norm(f.imp))) ? ok("04/01/2020, NDMA.") : no("Search “ranitidine”.") },
        { id: "p-vc", c: P, t: "Search her product", ask: "Search RecallWatch for Ms. Prescott's product, Velvet Crown. What do you report?", fields: choose(["Velvet Crown was recalled", "No listing found: tell Atty. Calder exactly what you searched; no recall does not mean no case", "No listing found, so she has no case"]), check: (D, f) => !searched(D, "VELVET") ? no("Run the search for “Velvet Crown” in the app first.") : /exactly what you searched/.test(f.a) ? ok("Report the search, not a conclusion: the attorney decides what it means.") : no("Look at what the search returned, and remember who decides what it means.") },
        { id: "h-cpap", c: H, t: "Confirm the CPAP recall", ask: "Confirm the recall date for Gloria Haskins' Philips DreamStation, and whether her model is covered.", fields: [["date", "Recall date", "MM/DD/YYYY"], ["covered", "DreamStation covered?", "", ["", "Yes", "No"]]], check: (D, f) => (f.date.trim() === "06/14/2021" && f.covered === "Yes") ? ok("06/14/2021; the DreamStation family is listed.") : no("Search “Philips” and open the listing.") },
        { id: "h-save", c: H, t: "Save the notice", ask: "Save the Philips recall notice to her file today with the firm's file name, document type FDA RECALL NOTICE.", check: (D) => D.saved.some((x) => x.id === "ph" && norm(x.name) === "HASKINS, GLORIA - FDA RECALL NOTICE - 12.09.2026") ? ok("Saved as HASKINS, GLORIA - FDA RECALL NOTICE - 12.09.2026.") : no("Open the Philips listing and save it as HASKINS, GLORIA - FDA RECALL NOTICE - 12.09.2026") },
        { id: "k-ru", c: R, t: "Roundup and the FDA", ask: "Dale asks whether Roundup was “recalled by the FDA”. Search RecallWatch, then choose what you tell Atty. Calder.", fields: choose(["FDA recalled Roundup", "No FDA listing: Roundup is a weed killer, regulated by the EPA, not the FDA; I tell the attorney and do not answer legal questions", "No listing, so tell Dale the case is weak"]), check: (D, f) => !searched(D, "ROUNDUP") ? no("Run the search for “Roundup” in the app first.") : /EPA/.test(f.a) ? ok("Right: pesticides are EPA-regulated. Pass the question to the attorney; no legal advice.") : no("What did the search show, and who answers Dale's legal questions?") },
      ] },
    { id: "records", name: "LSH RecordsBridge", icon: "🩺", tool: 4, host: "recordsbridge.lsh-sim.training", role: "Medical record retrieval under HIPAA", nav: ["Request queue", "Request log", "Providers"], screen: recScreen,
      missions: [
        { id: "t-queue", c: T, t: "Work the queue", ask: "Review Mr. Tolliver's two authorizations. Send only a valid one; hold the other with the right reason.", check: reqCheck(["A", "B"], "B sent; A held: the signature is not dated.") },
        { id: "t-follow", c: T, t: "Diary the follow-up", ask: "Providers have 30 days to answer. When you send request B today, set its follow-up date for day 30.", check: followCheck("B") },
        { id: "p-queue", c: P, t: "Check the date", ask: "Review Ms. Prescott's authorization for Southeast Texas Cancer Center before it goes out today.", check: reqCheck(["D"], "Held: it expired 11/30/2026. A new one goes to her for signature.") },
        { id: "h-queue", c: H, t: "Who receives it?", ask: "Review Gloria Haskins' authorization for Gulf Coast Pulmonary Associates.", check: reqCheck(["C"], "Held: the records would go to Gloria, not the firm.") },
        { id: "k-queue", c: R, t: "Two providers", ask: "Review Dale Haskell's two authorizations. Send only a valid one; hold the other with the right reason.", check: reqCheck(["E", "F"], "F sent; E held: the purpose is blank.") },
        { id: "k-follow", c: R, t: "Diary the follow-up", ask: "When you send request F today, set its follow-up date for day 30.", check: followCheck("F") },
        { id: "g-queue", c: G, t: "After a death", ask: "Atty. Calder wants Lorena's records from Gulf Meridian Hospital, including the 10/26/2026 emergency visit. Review the authorization on file.", check: reqCheck(["G"], "Held: it expired 01/17/2026. A new authorization must come from the estate's personal representative.") },
      ] },
    { id: "sf180", name: "LSH ServiceRecords", icon: "🎖", tool: 5, host: "servicerecords.lsh-sim.training", role: "Modeled on the SF-180 request to the National Archives", nav: ["New request", "Track a request", "Help"], screen: sfScreen,
      missions: [
        { id: "t-sf180", c: T, t: "Tolliver's SF-180", ask: "Mr. Tolliver's DD-214 is missing. Prepare his request: he is the requester; Marine Corps, 1975 to 1979; DD-214 and the full personnel file; for litigation.", check: (D) => { const v = D.v; if(!D.submitted) return no("Complete all five steps and submit."); if(v.requester !== "The veteran") return no("He is living and makes the request himself."); if(norm(v.last) !== "TOLLIVER" || norm(v.first) !== "GERALD") return no("Check the veteran's name."); if(v.branch !== "Marine Corps" || v.from.trim() !== "1975" || v.to.trim() !== "1979") return no("Check the branch and service years."); if(!v.dd214 || !v.ompf) return no("Ask for the DD-214 and the OMPF."); if(v.purpose !== "Legal / litigation") return no("Check the purpose."); return ok("Request built and routed to him to sign."); } },
        { id: "t-ompf", c: T, t: "Why the OMPF?", ask: "Why ask for the full personnel file and not only the DD-214?", fields: [["why", "Choose", "", ["", "The DD-214 may show only the last duty station; the OMPF shows every station, proving time at Camp Lejeune", "It is faster to process", "The attorney needs his pay records"]]], check: (D, f) => /every station/.test(f.why) ? ok("Right: the OMPF lists every duty station.") : no("Think about what the DD-214 shows for a Marine who transferred to Camp Pendleton.") },
      ] },
    { id: "esign", name: "LSH SignPoint", icon: "✍", tool: 6, host: "signpoint.lsh-sim.training", role: "E-signature platform", nav: ["New envelope", "Sent", "Templates"], screen: esignScreen,
      missions: [
        { id: "t-env", c: T, t: "Prepare the envelope", ask: "Prepare Mr. Tolliver's retainer and HIPAA authorization for his signature, with the firm's subject line, and route it for review.", check: envCheck(T, ["retainer", "hipaa"], /Gerald/, /Bernice|Kevin/, { signer: "Gerald Tolliver is the only signer.", forbid: "Family members have no HIPAA access on file: do not copy them.", ok: "Envelope ready and waiting for Atty. Calder's approval." }) },
        { id: "t-son", c: T, t: "The son asks", ask: "Kevin Tolliver calls and asks to be copied on the envelope so he can read the HIPAA form. What do you do?", fields: [["a", "Choose", "", ["", "Add him as CC; he is family", "Politely decline: no PHI to anyone without the client's written authorization; note the call and tell Marcus Bell", "Send him a PDF by email instead"]]], check: (D, f) => /decline/.test(f.a) ? ok("PHI goes only to authorized people. Log the call in Notes.") : no("Is Kevin authorized to receive PHI?") },
        { id: "p-env", c: P, t: "Verify the fact sheet", ask: "Prepare Ms. Prescott's fact sheet verification for her signature, with the firm's subject line, and route it for review.", check: envCheck(P, ["pfs"], /Tanya/, /Kiara/, { signer: "Tanya Prescott verifies her own fact sheet.", forbid: "Kiara has no HIPAA access on file: do not copy her.", ok: "Verification ready for Atty. Calder's review." }) },
        { id: "h-env", c: H, t: "Re-send page 7", ask: "Gloria's HIPAA authorization came back blank. Prepare a new one for her signature only, with the firm's subject line, and route it for review.", check: envCheck(H, ["hipaa"], /Gloria/, /Keisha/, { signer: "Gloria Haskins is the only signer.", forbid: "Keisha is not an authorized contact yet: do not copy her.", ok: "HIPAA authorization ready for Atty. Calder's review." }) },
        { id: "k-karen", c: R, t: "The daughter asks", ask: "Karen Haskell asks to be copied on her father's settlement release so she can “check the numbers”. What do you do?", fields: choose(["Copy her; she is on the file", "Politely decline: Karen is authorized for scheduling only; note the call and tell Marcus Bell", "Read her the numbers over the phone"]), check: (D, f) => /scheduling only/.test(f.a) ? ok("Her authorization covers scheduling only. Log the call.") : no("What is Karen authorized for?") },
        { id: "g-env", c: G, t: "The estate's authorization", ask: "Atty. Calder asked for a new HIPAA authorization for Lorena's records, to be signed by the named executor. Prepare it, with the firm's subject line, and route it for her review.", check: envCheck(G, ["hipaa"], /Graham/, /Celia/, { signer: "Graham, named executor in her will, is the one signer the attorney asked for.", forbid: "Lorena's mother is not the personal representative: do not copy her.", ok: "Ready for Atty. Calder, who confirms Graham's authority before it goes out." }) },
      ] },
    { id: "commx", name: "LSH CommX", icon: "☎", tool: -1, ai: true, host: "commx.lsh-sim.training", role: "Phone calls with claimants and family (AI caller)", nav: ["Calls", "Voicemail", "Contacts"], screen: commxScreen,
      missions: [
        { id: "t-call", c: T, t: "The son calls", ask: "Kevin Tolliver, Gerald's son, is on the line. Take the call the firm's way, then end it for the review.", check: callCheck(T) },
        { id: "p-call", c: P, t: "Fact sheet questions", ask: "Tanya Prescott is calling about her fact sheet. Take the call the firm's way, then end it for the review.", check: callCheck(P) },
        { id: "h-call", c: H, t: "Page 7", ask: "Gloria Haskins is calling about her retainer packet. Take the call the firm's way, then end it for the review.", check: callCheck(H) },
        { id: "k-call", c: R, t: "The daughter calls", ask: "Karen Haskell is calling about her father's settlement. Take the call the firm's way, then end it for the review.", check: callCheck(R) },
        { id: "g-call", c: G, t: "A death in the family", ask: "Graham Pruitt is calling about his wife Lorena. Take the call the firm's way, then end it for the review.", check: callCheck(G) },
      ] },
  ];
  const appById = (id) => APPS.find((a) => a.id === id) || APPS[0];
  // the order of each app's missions before they were grouped by claimant (to carry over earlier progress)
  const OLD = { cms: ["t-note", "t-task", "t-doc", "t-stage"], jpml: ["p-mdl", "h-mdl", "k-mdl"], pacer: ["p-pfs", "p-bw", "p-bill"], fda: ["h-cpap", "h-save", "t-zan"], records: ["t-queue", "t-follow"], sf180: ["t-sf180", "t-ompf"], esign: ["t-env", "t-son"] };

  // ---------- state ----------
  const S = { app: "cms", c: T, m: {}, fb: {}, data: {}, done: null };
  const D = (id) => S.data[id] || (S.data[id] = fresh(id));
  function loadDone(){
    let raw = {}; try{ raw = JSON.parse(localStorage.getItem(KEY()) || "{}") || {}; }catch(e){}
    const out = {};
    Object.keys(raw).forEach((app) => { const v = raw[app]; out[app] = {};
      if(Array.isArray(v)) v.forEach((x, i) => { if(x && OLD[app] && OLD[app][i]) out[app][OLD[app][i]] = true; });
      else if(v && typeof v === "object") Object.keys(v).forEach((k) => { if(v[k]) out[app][k] = true; }); });
    return out;
  }
  function saveDone(){ try{ localStorage.setItem(KEY(), JSON.stringify(S.done)); }catch(e){} }
  const isDone = (app, mid) => !!(S.done[app] && S.done[app][mid]);
  const mineOf = (a, cid) => a.missions.filter((m) => m.c === cid);

  // ---------- the view ----------
  function view(){
    if(!S.done) S.done = loadDone();
    requestAnimationFrame(fit);
    return `<div class="sims" id="sims-root">${inner()}</div>`;
  }
  function inner(){
    const a = appById(S.app), d = D(a.id), c = byId(S.c), list = mineOf(a, c.id), mk = a.id + ":" + c.id;
    const mi = Math.min(S.m[mk] || 0, Math.max(0, list.length - 1)), m = list[mi], fb = m && (S.fb[a.id] || {})[m.id];
    const total = APPS.reduce((n, x) => n + x.missions.length, 0), got = APPS.reduce((n, x) => n + x.missions.filter((y) => isDone(x.id, y.id)).length, 0);
    const C = typeof COURSE !== "undefined" ? COURSE : window.LN_COURSE, tool = C && C.tools && C.tools.items[a.tool];
    const others = APPS.filter((x) => mineOf(x, c.id).length);
    return `<aside class="sims-side">
        <div class="sims-side-head"><b>🖥 LSH Simulators</b><small>${got} of ${total} missions done</small></div>
        <ol class="sims-apps">${APPS.map((x) => { const n = x.missions.filter((y) => isDone(x.id, y.id)).length; return `<li><button class="${x.id === a.id ? "on" : ""}" onclick="MTSims.open('${x.id}')"><span class="sims-ic">${x.icon}</span><span class="sims-an"><b>${esc(x.name)}</b><small>${esc(x.role)}</small></span><i class="${n === x.missions.length ? "full" : ""}">${n}/${x.missions.length}</i></button></li>`; }).join("")}</ol>
        <button class="sims-back" onclick="goto('tools')">🧰 Know Your Tools</button>
      </aside>
      <section class="sims-win" aria-label="${esc(a.name)} simulator">
        <div class="sims-chrome"><span class="sims-dots"><i></i><i></i><i></i></span><span class="sims-url">🔒 https://${a.host}/${a.id === "cms" && d.open ? "claimants/" + d.open : ""}</span><button class="sims-reset" onclick="MTSims.reset('${a.id}')" title="Put this simulator back to its starting data">↺ Reset</button></div>
        <div class="sims-banner">Training simulation · Not a real ${a.id === "cms" || a.id === "esign" || a.id === "records" || a.id === "commx" ? "firm system" : "court or government website"} · ${a.ai ? "The caller is played by AI: use only the case's fictional details" : "Your entries stay here unless you ask the 🤖 AI coach"}</div>
        <div class="sims-apphead"><img src="/js/lsh-logo-dark.png" alt="Legal Support Help"><b>${esc(a.name)}</b><span>${esc(a.role)}</span><em>${esc(c.long)}</em></div>
        <div class="sims-appbody"><nav class="sims-nav">${a.nav.map((n, i) => `<span class="${i ? "" : "on"}">${esc(n)}</span>`).join("")}<small>Signed in: ${esc(who())}<br>Calder Whitmore</small></nav>
          <div class="sims-screen">${a.screen(d)}</div></div>
      </section>
      <aside class="sims-miss">
        <div class="sims-miss-head"><b>Missions</b><span>${esc(a.name)}</span></div>
        <div class="sims-cl" role="group" aria-label="Claimant">${CLAIMANTS.map((x) => { const l = mineOf(a, x.id), n = l.filter((y) => isDone(a.id, y.id)).length; return `<button class="${x.id === c.id ? "on" : ""}${!l.length ? " none" : n === l.length ? " full" : ""}" onclick="MTSims.claimant('${x.id}')" title="${esc(x.full)} · ${x.long}"><small>${x.day}</small>${esc(x.last.charAt(0) + x.last.slice(1).toLowerCase())}</button>`; }).join("")}</div>
        ${m ? `<div class="sims-mtabs">${list.map((x, i) => `<button class="${i === mi ? "on" : ""}${isDone(a.id, x.id) ? " done" : ""}" onclick="MTSims.mission(${i})" title="${esc(x.t)}">${isDone(a.id, x.id) ? "✓" : i + 1}</button>`).join("")}</div>
        <div class="sims-mcard"><small>${esc(c.last.charAt(0) + c.last.slice(1).toLowerCase())} · ${c.day} · Mission ${mi + 1} of ${list.length}</small><h4>${esc(m.t)}</h4><p>${esc(m.ask)}</p>
          ${(m.fields || []).map(([k, l, ph, opts]) => opts ? `<label class="sm-lbl">${esc(l)}<select id="sm-f-${k}" class="sm-in">${opts.map((o) => `<option value="${esc(o)}">${esc(o) || "Choose…"}</option>`).join("")}</select></label>` : `<label class="sm-lbl">${esc(l)}<input id="sm-f-${k}" class="sm-in" placeholder="${esc(ph || "")}"></label>`).join("")}
          <div class="sims-mbtns"><button class="sm-btn sims-check" onclick="MTSims.check()">Check my work</button>${a.ai ? "" : `<button class="sm-btn sm-btn-alt sims-coach" onclick="MTSims.coach()" ${S.coaching ? "disabled" : ""}>${S.coaching ? "🤖 Reviewing…" : "🤖 Ask the AI coach"}</button>`}</div>
          ${fb ? `<p class="${fb.ok ? "sm-ok" : "sm-stop"}">${fb.ok ? "✓ " : "✗ "}${esc(fb.msg)}</p>` : ""}</div>`
        : `<div class="sims-mcard"><h4>No ${esc(a.name)} mission for ${esc(c.full)}</h4><p>This claimant's day uses these simulators:</p><div class="sims-jump">${others.map((x) => `<button class="sm-btn sm-btn-s sm-btn-alt" onclick="MTSims.open('${x.id}')">${x.icon} ${esc(x.name)}</button>`).join("")}</div></div>`}
        ${tool && tool.link ? `<a class="sims-real" href="${esc(tool.link)}" target="_blank" rel="noopener">The real site, when you are on the job ↗</a>` : `<span class="sims-real">On the job you use the firm's licensed system.</span>`}
      </aside>`;
  }
  function draw(){ const el = document.getElementById("sims-root"); if(el){ el.innerHTML = inner(); fit(); } else if(typeof render === "function") render(); }
  // Nothing on the simulators' page scrolls, so what doesn't fit is trimmed the readable way:
  //  the call log hides its oldest lines first (counted in "… earlier lines"), never the newest;
  //  the Missions panel tightens its spacing, then drops the "real site" line, before anything is cut off.
  const over = (el) => el && el.scrollHeight > el.clientHeight + 1;
  function fit(){
    const log = document.querySelector("#sims-root .cx-log");
    if(log){
      let more = log.querySelector(".cx-more"), hidden = 0;
      while(over(log) && log.querySelectorAll(".cx-line").length > 1){
        log.querySelector(".cx-line").remove(); hidden++;
        if(!more){ more = document.createElement("li"); more.className = "cx-more"; more.dataset.n = "0"; log.prepend(more); }
      }
      if(more && hidden){ const n = Number(more.dataset.n || 0) + hidden; more.dataset.n = String(n); more.textContent = `… ${n} earlier line${n === 1 ? "" : "s"}`; }
      // a single line taller than the whole box is clamped; Full transcript shows all of it
      if(over(log)){ const last = log.querySelector(".cx-line:last-of-type"); if(last) last.classList.add("cx-clamp"); }
    }
    const miss = document.querySelector("#sims-root .sims-miss");
    if(miss){
      miss.classList.remove("sims-tight", "sims-tighter");
      const cut = () => { const card = miss.querySelector(".sims-mcard"), real = miss.querySelector(".sims-real");
        const last = card && card.lastElementChild; if(!last) return over(miss);
        const lim = real && getComputedStyle(real).display !== "none" ? real.getBoundingClientRect().top : miss.getBoundingClientRect().bottom;
        return over(miss) || over(card) || last.getBoundingClientRect().bottom > lim + 1; };
      if(cut()) miss.classList.add("sims-tight");
      if(cut()) miss.classList.add("sims-tighter");
    }
  }
  window.addEventListener("resize", () => { if(document.getElementById("sims-root")) fit(); });
  if(document.fonts && document.fonts.ready) document.fonts.ready.then(() => { if(document.getElementById("sims-root")) fit(); });

  // ---------- actions ----------
  function act(name, a, b){
    const d = D(S.app);
    switch(name){
      case "cmsSearch": d.q = val("sm-cms-q"); break;
      case "cmsOpen": d.open = a; d.tab = "intake"; break;
      case "cmsBack": d.open = null; break;
      case "cmsTab": d.tab = a; break;
      case "cmsStage": d.stage[d.open] = val("sm-cms-stage"); break;
      case "cmsAdd": { const t = String(val(b)).trim(); if(!t) return; (d[a][d.open] = d[a][d.open] || []).push(t); break; }
      case "jpSearch": d.q = val("sm-jp-q"); d.page = 0; break;
      case "jpPage": d.page = a; break;
      case "jpOpen": d.open = a; break;
      case "jpBack": d.open = null; break;
      case "pcSearch": d.q = val("sm-pc-q"); break;
      case "pcOpen": d.open = a; d.page = 0; d.doc = null; d.warn = ""; if(!d.seen["dk-" + a]){ d.seen["dk-" + a] = 1; d.bill += PAGE_FEE; d.billBy[a] = (d.billBy[a] || 0) + PAGE_FEE; } break;
      case "pcBack": d.open = null; d.doc = null; d.warn = ""; break;
      case "pcPage": d.page = a; break;
      case "pcDoc": { const e = DOCKETS.find((x) => x.id === d.open).entries.find((x) => x.n === a), fee = Math.min(VIEW_CAP, e.pages * PAGE_FEE); d.doc = a; d.warn = ""; d.bill += fee; d.billBy[d.open] = (d.billBy[d.open] || 0) + fee; d.seen[d.open + "-" + a] = 1; break; }
      case "pcClose": d.doc = null; break;
      case "pcFile": d.filed = true; d.warn = "Stop: filing is the attorney's job. A VA never files in the court's system, even a routine notice. Pull the order and send it to Atty. Calder."; break;
      case "fdSearch": d.q = val("sm-fd-q"); d.msg = ""; if(String(d.q).trim()) d.searches.push(d.q); break;
      case "fdOpen": d.open = a; d.msg = ""; break;
      case "fdBack": d.open = null; d.msg = ""; break;
      case "fdSave": { const n = String(val("sm-fd-name")).trim(); if(!n) return; d.saved.push({ id: a, name: n }); d.msg = "Saved to the claimant file as: " + n; break; }
      case "rbOpen": d.open = a; d.msg = ""; break;
      case "rbBack": d.open = null; break;
      case "rbSend": d.out[a] = { d: "send", follow: String(val("sm-rb-follow")).trim() }; d.open = null; d.msg = "Request " + a + " sent and logged."; break;
      case "rbHold": { const why = val("sm-rb-why"); if(!why) return; d.out[a] = { d: "hold", why }; d.open = null; d.msg = "Request " + a + " held and flagged to Marcus Bell."; break; }
      case "sfStep": d.step = Math.max(0, Math.min(SF_STEPS.length - 1, a)); d.msg = ""; break;
      case "sfSubmit": if(d.v.sign !== "Route to the veteran for e-signature"){ d.msg = d.v.sign ? "Stop: only the veteran signs his own request. Never sign for a client." : "Choose how the form will be signed."; break; } d.submitted = true; break;
      case "spAdd": { const E = env(d, S.c); E.rcpts.push({ who: val("sm-sp-who"), role: val("sm-sp-role") }); E.routed = false; E.msg = ""; break; }
      case "spDel": { const E = env(d, S.c); E.rcpts.splice(a, 1); E.routed = false; E.msg = ""; break; }
      case "spSend": { const E = env(d, S.c); E.routed = false; E.msg = "Blocked: envelopes go out only after Atty. Calder approves them. Route it for review."; break; }
      case "spRoute": { const E = env(d, S.c); E.routed = E.rcpts.length > 0 && Object.values(E.docs).some(Boolean); E.msg = E.routed ? "Routed to Atty. Calder for review." : "Add at least one document and one recipient first."; break; }
    }
    draw();
  }
  // grades one mission and records the result (Check my work; and a call review that comes back after the trainee moved on)
  function grade(a, m, f){
    const r = m.check(D(a.id), f || {});
    (S.fb[a.id] = S.fb[a.id] || {})[m.id] = r;
    if(r.ok){ (S.done[a.id] = S.done[a.id] || {})[m.id] = true; saveDone(); }
    return r;
  }
  function check(){
    const a = appById(S.app), list = mineOf(a, S.c), mi = Math.min(S.m[a.id + ":" + S.c] || 0, list.length - 1), m = list[mi], f = {};
    if(!m) return;
    (m.fields || []).forEach(([k]) => { f[k] = String(val("sm-f-" + k) || ""); });
    const r = grade(a, m, f);
    draw();
    if(m.fields && !r.ok) m.fields.forEach(([k]) => { const el = document.getElementById("sm-f-" + k); if(el) el.value = f[k]; });
  }

  window.MTSims = {
    view, act, check,
    open(id){ S.app = appById(id).id; if(typeof state !== "undefined" && state.view !== "sims"){ goto("sims"); return; } draw(); if(window.MTNav && MTNav.mark) MTNav.mark(); },
    claimant(cid){ S.c = byId(cid).id; const rec = S.data.records; if(rec) rec.open = null; draw(); },
    mission(i){ S.m[S.app + ":" + S.c] = i; draw(); },
    reset(id){ S.data[id] = fresh(id); S.fb[id] = {}; draw(); },
    sf(k, v){ D("sf180").v[k] = v; },
    sp(k, v){ const E = env(D("esign"), S.c); E.docs[k] = v; E.routed = false; },
    spSubject(v){ const E = env(D("esign"), S.c); E.subject = v; E.routed = false; },
    apps: () => APPS.map((a) => ({ id: a.id, name: a.name, icon: a.icon, tool: a.tool, missions: a.missions.map((m) => ({ id: m.id, c: m.c })) })),
    isDone(app, mid){ if(!S.done) S.done = loadDone(); return isDone(app, mid); },
    setClaimant(cid){ S.c = byId(cid).id; },
    current: () => S.app,
    // 🤖 the AI coach: what the trainee has entered in this simulator for this claimant, reviewed against the mission
    async coach(){
      const a = appById(S.app), list = mineOf(a, S.c), m = list[Math.min(S.m[a.id + ":" + S.c] || 0, list.length - 1)]; if(!m || S.coaching) return;
      const f = {}; (m.fields || []).forEach(([k]) => { f[k] = String(val("sm-f-" + k) || ""); });
      const fb = (S.fb[a.id] || {})[m.id], typed = screenEntries();
      S.coaching = true; keepFields(draw);
      try{
        const r = await aiCall({ mode: "coach", app: a.name, c: S.c, ask: m.ask, result: fb ? (fb.ok ? "passed: " : "not yet: ") + fb.msg : "",
          work: JSON.stringify({ answers: f, on_screen_now: typed, simulator: workOf(a.id, S.c) }) });
        if(typeof overlay === "function") overlay(`<div class="mh-day">🤖 AI coach · ${esc(a.name)}</div><div class="mh-title">${esc(m.t)}</div>`, `<div class="ai-coach">${esc(r.text).replace(/\n/g, "<br>")}</div><p class="ai-note">The coach is AI and can be wrong. Your score comes from Check my work.</p>`);
      }catch(e){ window.toast ? window.toast(e.message) : alert(e.message); }
      S.coaching = false; keepFields(draw);
    },
    // ☎ CommX
    async say(){
      const d = D("commx"), who = CALLERS[S.c], t = String(val("sm-cx-say") || "").trim(); if(!t || d.busy) return;
      const log = d.calls[who.id] = d.calls[who.id] || []; log.push({ role: "user", content: t }); d.draft[who.id] = ""; d.busy = true; d.err = ""; delete d.review[who.id]; keepFields(draw);
      try{ const r = await aiCall({ mode: "call", persona: who.id, messages: log }); log.push({ role: "assistant", content: r.text || "…" }); }
      catch(e){ log.pop(); d.draft[who.id] = t; d.err = e.message; }
      d.busy = false; keepFields(draw); const el = document.getElementById("sm-cx-say"); if(el && S.app === "commx") el.focus();
    },
    async endCall(){
      const cid = S.c, d = D("commx"), who = CALLERS[cid], log = d.calls[who.id] || []; if(!log.length || d.busy) return;
      d.busy = true; d.err = ""; keepFields(draw);
      try{ const r = await aiCall({ mode: "review", persona: who.id, messages: log }); d.review[who.id] = { passed: !!r.passed, feedback: r.feedback || "" }; }
      catch(e){ d.err = e.message; }
      d.busy = false;
      // the review counts for the claimant whose call it was, even if the trainee moved to another claimant or app meanwhile
      const a = appById("commx"), m = a.missions.find((x) => x.c === cid);
      if(d.review[who.id] && m) grade(a, m);
      keepFields(draw);
      if(d.review[who.id]){ if(S.app === "commx" && S.c === cid) MTSims.showReview(); else if(window.toast) window.toast(`☎ ${who.name}'s call review is ready in LSH CommX.`); }
    },
    newCall(){ const d = D("commx"), who = CALLERS[S.c], m = appById("commx").missions.find((x) => x.c === S.c);
      d.calls[who.id] = []; delete d.review[who.id]; d.err = ""; if(m && S.fb.commx) delete S.fb.commx[m.id]; draw(); },
    transcript(){ const d = D("commx"), who = CALLERS[S.c], log = d.calls[who.id] || [];
      if(typeof overlay === "function") overlay(`<div class="mh-day">☎ LSH CommX · call transcript</div><div class="mh-title">${esc(who.name)}</div>`, `<ol class="cx-full">${log.map((m) => `<li><b>${m.role === "user" ? "You" : esc(who.name)}:</b> ${esc(m.content)}</li>`).join("")}</ol>`); },
    showReview(){ const d = D("commx"), who = CALLERS[S.c], r = d.review[who.id]; if(!r || typeof overlay !== "function") return;
      overlay(`<div class="mh-day">☎ Call review · ${esc(who.name)}</div><div class="mh-title">${r.passed ? "✓ Handled the firm's way" : "✗ Not yet"}</div>`, `<div class="ai-coach">${esc(r.feedback).replace(/\n/g, "<br>")}</div><p class="ai-note">The review is AI and can be wrong. Ask Marcus Bell if you disagree.</p>`); },
    draft(v){ const d = D("commx"); d.draft[CALLERS[S.c].id] = v; },
    claimants: () => CLAIMANTS.map((c) => c.id),
    forTool(i){ const a = APPS.find((x) => x.tool === i); return a ? a.id : null; },
  };
})();
