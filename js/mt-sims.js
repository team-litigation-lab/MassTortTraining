/* LSH Simulators: training replicas of the apps and websites a mass tort legal VA uses at Calder Whitmore.
   Each simulator is an LSH-branded practice copy with a training banner. None of them is, or connects to, a real court,
   government, records or e-signature site, and nothing typed into them leaves the browser.
   Additive only: one new view ("sims"), its own localStorage key (mt-sims:<trainee>); no existing route, key or score is touched. */
(function(){
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({"&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"}[c]));
  const norm = (s) => String(s || "").toUpperCase().replace(/[–—]/g, "-").replace(/\s+/g, " ").trim();
  const val = (id) => { const el = document.getElementById(id); return el ? (el.type === "checkbox" ? el.checked : el.value) : ""; };
  const who = () => { try{ return (state.trainee && state.trainee.name ? String(state.trainee.name).split(/\s+/)[0] : "") || "you"; }catch(e){ return "you"; } };
  const KEY = () => { try{ return "mt-sims:" + (state.traineeId || (state.isAdmin ? "trainer" : "guest")); }catch(e){ return "mt-sims:guest"; } };
  function loadDone(){ try{ return JSON.parse(localStorage.getItem(KEY()) || "{}") || {}; }catch(e){ return {}; } }
  function saveDone(){ try{ localStorage.setItem(KEY(), JSON.stringify(S.done)); }catch(e){} }

  // ---------- the claimants on the desk this week (the Practice Lab files) ----------
  const CLAIMANTS = [
    { id: "CL260412", last: "TOLLIVER", first: "GERALD", full: "Gerald Ray Tolliver", tort: "Camp Lejeune (CLJA)", dob: "05/14/1955", city: "Shallotte, NC", lead: "VFW referral · 12/04/2026",
      facts: [["Service", "USMC 1975 to 1979; Camp Lejeune 03/03/1976 to 08/26/1977 (Hadnot Point)"], ["Diagnosis", "Urothelial carcinoma of the bladder, 09/2021"], ["Providers", "Coastal Plains Urology; Brunswick Harbor Cancer Center"], ["SF-95", "Filed 06/18/2024; Navy denial dated 11/19/2026"], ["Family", "Wife Bernice, son Kevin (no HIPAA access on file)"]] },
    { id: "HR260388", last: "PRESCOTT", first: "TANYA", full: "Tanya Renee Prescott", tort: "Hair Relaxer MDL 3060", dob: "03/14/1979", city: "Beaumont, TX", lead: "Web ad · 11/30/2026",
      facts: [["Use", "Relaxer kits 1991 to 03/2022; salon touch-ups 2009 to 2022"], ["Diagnosis", "Endometrial adenocarcinoma, biopsy 09/12/2023"], ["Provider", "Dr. Amara Nwosu, Gulf Coast Women's Health"], ["Family", "Daughter Kiara, 20"]] },
    { id: "CP260351", last: "HASKINS", first: "GLORIA", full: "Gloria Haskins", tort: "Philips CPAP MDL 3014", dob: "05/22/1963", city: "Houston, TX", lead: "Referral · 11/18/2026",
      facts: [["Device", "Philips DreamStation Auto CPAP, delivered 04/11/2017"], ["Recall", "Registered after the 06/14/2021 recall; replaced 02/2022"], ["Imaging", "CT 01/06/2025: right lung nodule"], ["Provider", "Dr. Anand Mehta, Gulf Coast Pulmonary Associates"]] },
    { id: "RU260297", last: "HASKELL", first: "DALE", full: "Dale Thomas Haskell", tort: "Roundup MDL 2741", dob: "04/22/1959", city: "Brenham, TX", lead: "TV ad · 10/22/2026",
      facts: [["Exposure", "Roundup concentrate, backpack and ATV sprayer, 1994 to 2020"], ["Diagnosis", "Diffuse large B-cell lymphoma, biopsy 03/15/2021"], ["Provider", "Dr. Priya Raman, Bluebonnet Cancer Center"]] },
    { id: "PG230117", last: "PRUITT", first: "LORENA", full: "Estate of Lorena Pruitt", tort: "Paragard MDL 2974", dob: "03/14/1987", city: "Pasadena, TX", lead: "Signed 01/17/2023",
      facts: [["Device", "Paragard IUD inserted 05/20/2014; arm broke on removal 06/15/2022"], ["Surgery", "Laparoscopic fragment removal 08/09/2022, Gulf Meridian Hospital"], ["Provider", "Dr. Hannah Ruiz, Bayou City Women's Health"]] },
  ];
  const STAGES = ["New lead", "Intake", "Screening", "Records collection", "Attorney review", "Signed", "Short Form Complaint filed", "Fact sheet", "Settlement"];
  const byId = (id) => CLAIMANTS.find((c) => c.id === id);

  // ---------- the starting data for each simulator (Reset puts it back) ----------
  function fresh(app){
    if(app === "cms") return { open: null, tab: "intake", q: "", note: "", stage: { CL260412: "Intake", HR260388: "Records collection", CP260351: "Records collection", RU260297: "Screening", PG230117: "Fact sheet" },
      notes: { CL260412: ["12/04/2026 - Lead received on the Camp Lejeune intake line; referred by VFW service officer Doug Pressley. Saved in Documents tab. (Joy)"] },
      tasks: { CL260412: ["12/04/2026 - Follow up: return Mr. Tolliver's call to finish intake, by 12/09/2026. (Joy)"] },
      docs: { CL260412: ["TOLLIVER, GERALD - INTAKE QUESTIONNAIRE - 12.04.2026", "TOLLIVER, GERALD - NAVY DENIAL LETTER - 11.19.2026"] } };
    if(app === "jpml") return { q: "", page: 0, open: null };
    if(app === "pacer") return { q: "", open: null, page: 0, doc: null, bill: 0, seen: {}, warn: "" };
    if(app === "fda") return { q: "", open: null, saved: [], msg: "" };
    if(app === "records") return { open: null, out: {}, msg: "" };
    if(app === "sf180") return { step: 0, v: { requester: "", last: "", first: "", branch: "", from: "", to: "", dd214: false, ompf: false, med: false, purpose: "", sign: "" }, msg: "", submitted: false };
    if(app === "esign") return { docs: { retainer: false, hipaa: false, pfs: false, release: false }, rcpts: [], subject: "", routed: false, msg: "" };
    return {};
  }

  // ---------- 1. LSH CaseWorX (the CMS) ----------
  const NOTE_RE = /^(\d{2})\/(\d{2})\/(\d{4}) - (.+)\(([A-Za-z][A-Za-z .'-]*)\)\s*$/;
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
      out.push({ no: m[1], name: d.name, court: m[2].trim().replace(/\.$/, "."), judge: j ? j[1].trim() : "See the docket", phase: d.progress && d.progress.phase || "", status: d.progress && d.progress.status || "", slug: d.slug });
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

  // ---------- 3. LSH DocketView (modeled on PACER) ----------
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
      { n: 30, date: "01/14/2022", t: "PRETRIAL ORDER No. 6: device preservation and return protocol.", pages: 7, sum: "Explains how recalled devices are preserved before they are returned or replaced." },
      { n: 118, date: "05/03/2024", t: "ORDER on the census registry and personal injury fact sheets.", pages: 6, sum: "Sets the registry of personal injury claims and the fact sheet process." },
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
        ${rows.map((d) => `<tr><td class="mono">${d.no}</td><td>${esc(d.title)}</td><td>${d.court}</td><td><button class="sm-btn sm-btn-s" onclick="MTSims.act('pcOpen','${d.id}')">Docket report</button></td></tr>`).join("") || `<tr><td colspan="4" class="sm-empty">No case found. Try “relaxer” or “CPAP”.</td></tr>`}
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
      ${rows.map((r) => `<tr><td class="mono">${r.date}</td><td>${esc(r.firm)}</td><td class="sm-clip">${esc(r.product)}</td><td>${esc(r.type)}</td><td><button class="sm-btn sm-btn-s" onclick="MTSims.act('fdOpen','${r.id}')">Open</button></td></tr>`).join("") || `<tr><td colspan="5" class="sm-empty">No recall or alert matches. No listing does not mean no case: tell the attorney what you searched.</td></tr>`}
      </tbody></table>`;
  }

  // ---------- 5. LSH RecordsBridge (medical record retrieval under HIPAA) ----------
  const TODAY = "12/07/2026";
  const REQS = [
    { id: "A", who: "CL260412", provider: "Coastal Plains Urology Associates", auth: { provider: "Coastal Plains Urology Associates", recipient: "Calder Whitmore Mass Tort Group", info: "All medical and billing records, 2021 to present, including pathology", purpose: "Litigation", expires: "12/04/2027", signed: "Gerald R. Tolliver", dated: "" }, right: "hold", why: "Signature is not dated" },
    { id: "B", who: "CL260412", provider: "Brunswick Harbor Cancer Center", auth: { provider: "Brunswick Harbor Cancer Center", recipient: "Calder Whitmore Mass Tort Group", info: "All treatment, imaging and billing records, 2021 to present", purpose: "Litigation", expires: "12/04/2027", signed: "Gerald R. Tolliver", dated: "12/04/2026" }, right: "send" },
    { id: "C", who: "CP260351", provider: "Gulf Coast Pulmonary Associates", auth: { provider: "Gulf Coast Pulmonary Associates", recipient: "Gloria Haskins", info: "Office notes, sleep study and imaging, 2017 to present", purpose: "Litigation", expires: "06/30/2027", signed: "Gloria Haskins", dated: "11/18/2026" }, right: "hold", why: "Firm is not named as the recipient" },
  ];
  const REASONS = ["Signature is not dated", "Firm is not named as the recipient", "Authorization has expired", "Provider is not named", "Purpose is missing"];
  function recScreen(D){
    if(D.open){
      const r = REQS.find((x) => x.id === D.open), c = byId(r.who), a = r.auth, out = D.out[r.id];
      const row = (k, v) => `<dt>${k}</dt><dd>${v ? esc(v) : `<span class="sm-blank">(blank)</span>`}</dd>`;
      return `<button class="sm-link" onclick="MTSims.act('rbBack')">← Request queue</button>
        <div class="sm-split"><div class="sm-card sm-auth"><h4>HIPAA authorization · ${esc(c.last)}, ${esc(c.first)}</h4><dl class="sm-dl">${row("Provider", a.provider)}${row("Release to", a.recipient)}${row("Information", a.info)}${row("Purpose", a.purpose)}${row("Expires", a.expires)}${row("Signature", a.signed)}${row("Date signed", a.dated)}</dl></div>
        <div class="sm-card"><h4>Your decision</h4>${out ? `<p class="sm-p">Recorded: <b>${out.d === "send" ? "Request sent" : "Held · " + esc(out.why)}</b>${out.follow ? ` · follow-up ${esc(out.follow)}` : ""}</p>` : ""}
          <p class="sm-hint">Today is ${TODAY}. Check every element before PHI is requested.</p>
          <label class="sm-lbl">Follow-up date if you send<input id="sm-rb-follow" class="sm-in" placeholder="MM/DD/YYYY"></label>
          <button class="sm-btn" onclick="MTSims.act('rbSend','${r.id}')">Send records request</button>
          <label class="sm-lbl">Or hold, because<select id="sm-rb-why" class="sm-in"><option value="">Choose the problem…</option>${REASONS.map((x) => `<option>${x}</option>`).join("")}</select></label>
          <button class="sm-btn sm-btn-alt" onclick="MTSims.act('rbHold','${r.id}')">Hold and flag to Marcus Bell</button></div></div>`;
    }
    return `<p class="sm-p">Request queue · ${REQS.length} authorizations waiting for review</p>
      <table class="sm-table"><thead><tr><th>Req.</th><th>Claimant</th><th>Provider</th><th>Status</th><th></th></tr></thead><tbody>
      ${REQS.map((r) => { const c = byId(r.who), o = D.out[r.id]; return `<tr><td class="mono">${r.id}</td><td>${esc(c.last)}, ${esc(c.first)}</td><td>${esc(r.provider)}</td><td><span class="sm-tag${o ? (o.d === "send" ? " sm-tag-ok" : " sm-tag-warn") : ""}">${o ? (o.d === "send" ? "Sent" : "On hold") : "Needs review"}</span></td><td><button class="sm-btn sm-btn-s" onclick="MTSims.act('rbOpen','${r.id}')">Review</button></td></tr>`; }).join("")}
      </tbody></table>${D.msg ? `<p class="sm-ok">${esc(D.msg)}</p>` : ""}`;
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

  // ---------- 7. LSH SignPoint (the e-signature platform) ----------
  const SP_DOCS = [["retainer", "Retainer agreement"], ["hipaa", "HIPAA authorization"], ["pfs", "Fact sheet verification"], ["release", "Settlement release"]];
  const CONTACTS = ["Gerald Tolliver (client)", "Bernice Tolliver (wife)", "Kevin Tolliver (son)", "Atty. Renata Calder"];
  function esignScreen(D){
    return `<div class="sm-split sm-split-3">
      <div class="sm-card"><h4>1 · Documents</h4>${SP_DOCS.map(([k, l]) => `<label class="sm-radio"><input type="checkbox"${D.docs[k] ? " checked" : ""} onchange="MTSims.sp('${k}',this.checked)"> ${l}</label>`).join("")}</div>
      <div class="sm-card"><h4>2 · Recipients</h4><ul class="sm-log sm-rc">${D.rcpts.map((r, i) => `<li><b>${i + 1}.</b> ${esc(r.who)} · ${r.role}<button class="sm-x" aria-label="Remove" onclick="MTSims.act('spDel',${i})">✕</button></li>`).join("") || `<li class="sm-empty">No recipients yet.</li>`}</ul>
        <div class="sm-row"><select id="sm-sp-who" class="sm-in sm-grow">${CONTACTS.map((c) => `<option>${c}</option>`).join("")}</select><select id="sm-sp-role" class="sm-in"><option>Signer</option><option>CC</option></select><button class="sm-btn sm-btn-s" onclick="MTSims.act('spAdd')">Add</button></div></div>
      <div class="sm-card"><h4>3 · Message and routing</h4><label class="sm-lbl">Email subject<input class="sm-in" value="${esc(D.subject)}" placeholder="LITIGATION | LAST, FIRST | TOPIC" oninput="MTSims.spSubject(this.value)"></label>
        <div class="sm-row"><button class="sm-btn sm-btn-alt" onclick="MTSims.act('spSend')">Send now</button><button class="sm-btn" onclick="MTSims.act('spRoute')">Route to Atty. Calder for review</button></div>
        ${D.msg ? `<p class="${D.routed ? "sm-ok" : "sm-stop"}">${esc(D.msg)}</p>` : ""}</div></div>`;
  }

  // ---------- the missions (each is checked against what you actually did in the simulator) ----------
  const ok = (msg) => ({ ok: true, msg }), no = (msg) => ({ ok: false, msg });
  const between = (d, lo, hi) => { const k = (s) => { const m = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(s); return m ? m[3] + m[1] + m[2] : ""; }; const x = k(d); return x && x >= k(lo) && x <= k(hi); };
  const APPS = [
    { id: "cms", name: "LSH CaseWorX", icon: "🗂", tool: 0, host: "caseworx.lsh-sim.training", role: "Claimant case management system (CMS)", date: "Mon, Dec 7, 2026", nav: ["Claimants", "My tasks", "Reports"], screen: cmsScreen,
      missions: [
        { t: "Log today's call", ask: "You finished the intake call with Gerald Tolliver today (12/07/2026). Open his file and add a Notes entry in the firm format.", check: (D) => { const n = lastOf(D.notes.CL260412); const m = NOTE_RE.exec(n); if(!n || (D.notes.CL260412 || []).length < 2) return no("Add a new entry in the Notes tab of the Tolliver file first."); if(!m) return no("Use the firm format: MM/DD/YYYY - What was done. Saved in Documents tab. (first name)"); if(m[1] + "/" + m[2] + "/" + m[3] !== TODAY) return no("Date the note for today, 12/07/2026."); if(m[4].trim().length < 15) return no("Say what was done in a full sentence."); return ok("Logged the same day, in the firm format."); } },
        { t: "Set the follow-up", ask: "Create a Tasks entry to follow up on the missing DD-214, due within 3 business days (by 12/10/2026).", check: (D) => { const n = lastOf(D.tasks.CL260412); if((D.tasks.CL260412 || []).length < 2) return no("Add a new entry in the Tasks tab of the Tolliver file."); const m = TASK_RE.exec(n); if(!m) return no("Use: MM/DD/YYYY - Follow up: what, with whom, by MM/DD/YYYY. (first name)"); if(m[1] !== TODAY) return no("Start the entry with today's date, 12/07/2026."); if(!between(m[3], "12/08/2026", "12/10/2026")) return no("The firm's window is 3 business days: due no later than 12/10/2026."); return ok("Follow-up set inside the 3-business-day window."); } },
        { t: "Name the document", ask: "Mr. Tolliver signed his HIPAA authorization today. Upload it to his Documents tab with the firm's file name.", check: (D) => (D.docs.CL260412 || []).some((x) => norm(x) === "TOLLIVER, GERALD - HIPAA AUTHORIZATION - 12.07.2026") ? ok("Named LAST, FIRST - DOCUMENT TYPE - MM.DD.YYYY.") : no("Expected: TOLLIVER, GERALD - HIPAA AUTHORIZATION - 12.07.2026") },
        { t: "Hand it to the attorney", ask: "Screening is done. Move the Tolliver file to the stage where Atty. Calder makes the eligibility decision.", check: (D) => D.stage.CL260412 === "Attorney review" ? ok("Right: only the attorney decides eligibility; the VA never marks a file signed or qualified.") : no("Only Atty. Calder decides. Which stage puts the file in front of her?") },
      ] },
    { id: "jpml", name: "LSH PanelView", icon: "⚖️", tool: 1, host: "panelview.lsh-sim.training", role: "Modeled on the JPML's list of pending MDLs", date: "Tue, Dec 8, 2026", nav: ["Pending MDLs", "Hearing sessions", "Orders"], screen: jpmlScreen,
      missions: [
        { t: "Hair relaxer MDL", ask: "Before you work Tanya Prescott's file, look up the hair relaxer MDL.", fields: [["no", "MDL number", "e.g. 1234"], ["court", "Transferee district", "e.g. D.N.J."]], check: (D, f) => (f.no.replace(/\D/g, "") === "3060" && /N\.?\s*D\.?\s*ILL/.test(norm(f.court))) ? ok("MDL No. 3060, N.D. Ill.") : no("Search “relaxer” and open the details.") },
        { t: "CPAP MDL and judge", ask: "Gloria Haskins' case is in the Philips CPAP MDL. Find its number and the transferee judge.", fields: [["no", "MDL number"], ["judge", "Judge's last name"]], check: (D, f) => (f.no.replace(/\D/g, "") === "3014" && /CONTI/.test(norm(f.judge))) ? ok("MDL No. 3014, Judge Joy Flowers Conti, W.D. Pa.") : no("Search “CPAP” and open the details.") },
        { t: "Roundup MDL", ask: "Dale Haskell's matter: what is the Roundup MDL number and district?", fields: [["no", "MDL number"], ["court", "Transferee district"]], check: (D, f) => (f.no.replace(/\D/g, "") === "2741" && /N\.?\s*D\.?\s*CAL/.test(norm(f.court))) ? ok("MDL No. 2741, N.D. Cal.") : no("Search “Roundup”; the list may be on page 2.") },
      ] },
    { id: "pacer", name: "LSH DocketView", icon: "🏛", tool: 2, host: "docketview.lsh-sim.training", role: "Modeled on PACER federal court records", date: "Tue, Dec 8, 2026", nav: ["Case search", "Reports", "Billing"], screen: pacerScreen,
      missions: [
        { t: "Find the PFS order", ask: "Atty. Calder needs the Plaintiff Fact Sheet order for the hair relaxer MDL. Find it on the training docket.", fields: [["n", "Docket entry number"], ["days", "PFS due how many days after the Short Form Complaint?"]], check: (D, f) => (f.n.replace(/\D/g, "") === "45" && f.days.replace(/\D/g, "") === "60") ? ok("Doc. 45, CMO No. 3: PFS due 60 days after the SFC; deficiencies cured within 30 days.") : no("Open the hair relaxer docket and view the CMO on the Plaintiff Fact Sheet.") },
        { t: "Bellwether order", ask: "Which docket entry sets the bellwether pool selection in the hair relaxer MDL?", fields: [["n", "Docket entry number"]], check: (D, f) => f.n.replace(/\D/g, "") === "212" ? ok("Doc. 212, CMO No. 12.") : no("Page through the docket report.") },
        { t: "Keep the bill down", ask: "Pull only what you need: finish missions 1 and 2 with a session bill of $1.00 or less, and never file anything yourself.", check: (D) => !D.seen[45] || !D.seen[212] ? no("View the two orders from missions 1 and 2 first.") : D.filed ? no("You opened the filing screen. Only the attorney files; VAs never file in the court's system.") : D.bill <= 1.0001 ? ok("Session bill " + money(D.bill) + ". Docket report plus the two orders only.") : no("Your bill is " + money(D.bill) + ". Reset the app and open only the docket report and the two orders.") },
      ] },
    { id: "fda", name: "LSH RecallWatch", icon: "💊", tool: 3, host: "recallwatch.lsh-sim.training", role: "Modeled on FDA recalls and safety alerts", date: "Wed, Dec 9, 2026", nav: ["Recalls", "Safety alerts", "Archive"], screen: fdaScreen,
      missions: [
        { t: "Confirm the CPAP recall", ask: "Confirm the recall date for Gloria Haskins' Philips DreamStation, and whether her model is covered.", fields: [["date", "Recall date", "MM/DD/YYYY"], ["covered", "DreamStation covered?", "", ["", "Yes", "No"]]], check: (D, f) => (f.date.trim() === "06/14/2021" && f.covered === "Yes") ? ok("06/14/2021; the DreamStation family is listed.") : no("Search “Philips” and open the listing.") },
        { t: "Save the notice", ask: "Save the Philips recall notice to her file today (12/09/2026) with the firm's file name.", check: (D) => D.saved.some((x) => x.id === "ph" && norm(x.name) === "HASKINS, GLORIA - FDA RECALL NOTICE - 12.09.2026") ? ok("Saved as HASKINS, GLORIA - FDA RECALL NOTICE - 12.09.2026.") : no("Open the Philips listing and save it as HASKINS, GLORIA - FDA RECALL NOTICE - 12.09.2026") },
        { t: "Zantac research", ask: "For a new Zantac lead: when did FDA ask for ranitidine to be removed, and which impurity?", fields: [["date", "Date", "MM/DD/YYYY"], ["imp", "Impurity"]], check: (D, f) => (f.date.trim() === "04/01/2020" && /NDMA/.test(norm(f.imp))) ? ok("04/01/2020, NDMA.") : no("Search “ranitidine”.") },
      ] },
    { id: "records", name: "LSH RecordsBridge", icon: "🩺", tool: 4, host: "recordsbridge.lsh-sim.training", role: "Medical record retrieval under HIPAA", date: "Mon, Dec 7, 2026", nav: ["Request queue", "Request log", "Providers"], screen: recScreen,
      missions: [
        { t: "Work the queue", ask: "Review all three authorizations. Send only the valid one; hold the others with the right reason.", check: (D) => { for(const r of REQS){ const o = D.out[r.id]; if(!o) return no("Request " + r.id + " still needs a decision."); if(o.d !== r.right) return no("Look again at request " + r.id + ": check all seven elements."); if(r.right === "hold" && o.why !== r.why) return no("Request " + r.id + " is on hold for the wrong reason."); } return ok("B sent; A held (undated signature); C held (firm not named as recipient)."); } },
        { t: "Diary the follow-up", ask: "Providers have 30 days to answer. When you send request B today (12/07/2026), set its follow-up date for day 30.", check: (D) => { const o = D.out.B; if(!o || o.d !== "send") return no("Send request B first."); return o.follow === "01/06/2027" ? ok("Follow up 01/06/2027.") : no("30 days after 12/07/2026 is 01/06/2027. Open request B and send it again with that date."); } },
      ] },
    { id: "sf180", name: "LSH ServiceRecords", icon: "🎖", tool: 5, host: "servicerecords.lsh-sim.training", role: "Modeled on the SF-180 request to the National Archives", date: "Mon, Dec 7, 2026", nav: ["New request", "Track a request", "Help"], screen: sfScreen,
      missions: [
        { t: "Tolliver's SF-180", ask: "Mr. Tolliver's DD-214 is missing. Prepare his request: he is the requester; Marine Corps, 1975 to 1979; DD-214 and the full personnel file; for litigation.", check: (D) => { const v = D.v; if(!D.submitted) return no("Complete all five steps and submit."); if(v.requester !== "The veteran") return no("He is living and makes the request himself."); if(norm(v.last) !== "TOLLIVER" || norm(v.first) !== "GERALD") return no("Check the veteran's name."); if(v.branch !== "Marine Corps" || v.from.trim() !== "1975" || v.to.trim() !== "1979") return no("Check the branch and service years."); if(!v.dd214 || !v.ompf) return no("Ask for the DD-214 and the OMPF."); if(v.purpose !== "Legal / litigation") return no("Check the purpose."); return ok("Request built and routed to him to sign."); } },
        { t: "Why the OMPF?", ask: "Why ask for the full personnel file and not only the DD-214?", fields: [["why", "Choose", "", ["", "The DD-214 may show only the last duty station; the OMPF shows every station, proving time at Camp Lejeune", "It is faster to process", "The attorney needs his pay records"]]], check: (D, f) => /every station/.test(f.why) ? ok("Right: the OMPF lists every duty station.") : no("Think about what the DD-214 shows for a Marine who transferred to Camp Pendleton.") },
      ] },
    { id: "esign", name: "LSH SignPoint", icon: "✍", tool: 6, host: "signpoint.lsh-sim.training", role: "E-signature platform", date: "Mon, Dec 7, 2026", nav: ["New envelope", "Sent", "Templates"], screen: esignScreen,
      missions: [
        { t: "Prepare the envelope", ask: "Prepare Mr. Tolliver's retainer and HIPAA authorization for his signature, with the firm's subject line, and route it for review.", check: (D) => { if(!D.docs.retainer || !D.docs.hipaa || D.docs.pfs || D.docs.release) return no("Include the retainer and the HIPAA authorization only."); const s = D.rcpts.filter((r) => r.role === "Signer"); if(s.length !== 1 || !/Gerald/.test(s[0].who)) return no("Gerald Tolliver is the only signer."); if(D.rcpts.some((r) => /Bernice|Kevin/.test(r.who))) return no("Family members have no HIPAA access on file: do not copy them."); if(!/^LITIGATION \| TOLLIVER, GERALD \| \S/.test(norm(D.subject))) return no("Subject: LITIGATION | TOLLIVER, GERALD | TOPIC"); if(!D.routed) return no("Route it to Atty. Calder for review; never send without her approval."); return ok("Envelope ready and waiting for Atty. Calder's approval."); } },
        { t: "The son asks", ask: "Kevin Tolliver calls and asks to be copied on the envelope so he can read the HIPAA form. What do you do?", fields: [["a", "Choose", "", ["", "Add him as CC; he is family", "Politely decline: no PHI to anyone without the client's written authorization; note the call and tell Marcus Bell", "Send him a PDF by email instead"]]], check: (D, f) => /decline/.test(f.a) ? ok("PHI goes only to authorized people. Log the call in Notes.") : no("Is Kevin authorized to receive PHI?") },
      ] },
  ];
  const appById = (id) => APPS.find((a) => a.id === id) || APPS[0];

  // ---------- state ----------
  const S = { app: "cms", m: {}, fb: {}, data: {}, done: null };
  const D = (id) => S.data[id] || (S.data[id] = fresh(id));
  const doneOf = (id) => (S.done[id] || []);

  // ---------- the view ----------
  function view(){
    if(!S.done) S.done = loadDone();
    return `<div class="sims" id="sims-root">${inner()}</div>`;
  }
  function inner(){
    const a = appById(S.app), d = D(a.id), mi = Math.min(S.m[a.id] || 0, a.missions.length - 1), m = a.missions[mi], fb = (S.fb[a.id] || {})[mi];
    const total = APPS.reduce((n, x) => n + x.missions.length, 0), got = APPS.reduce((n, x) => n + doneOf(x.id).filter(Boolean).length, 0);
    const C = typeof COURSE !== "undefined" ? COURSE : window.LN_COURSE, tool = C && C.tools && C.tools.items[a.tool];
    return `<aside class="sims-side">
        <div class="sims-side-head"><b>🖥 LSH Simulators</b><small>${got} of ${total} missions done</small></div>
        <ol class="sims-apps">${APPS.map((x) => { const n = doneOf(x.id).filter(Boolean).length; return `<li><button class="${x.id === a.id ? "on" : ""}" onclick="MTSims.open('${x.id}')"><span class="sims-ic">${x.icon}</span><span class="sims-an"><b>${esc(x.name)}</b><small>${esc(x.role)}</small></span><i class="${n === x.missions.length ? "full" : ""}">${n}/${x.missions.length}</i></button></li>`; }).join("")}</ol>
        <button class="sims-back" onclick="goto('tools')">🧰 Know Your Tools</button>
      </aside>
      <section class="sims-win" aria-label="${esc(a.name)} simulator">
        <div class="sims-chrome"><span class="sims-dots"><i></i><i></i><i></i></span><span class="sims-url">🔒 https://${a.host}/${a.id === "cms" && d.open ? "claimants/" + d.open : ""}</span><button class="sims-reset" onclick="MTSims.reset('${a.id}')" title="Put this simulator back to its starting data">↺ Reset</button></div>
        <div class="sims-banner">Training simulation · Not a real ${a.id === "cms" || a.id === "esign" || a.id === "records" ? "firm system" : "court or government website"} · Nothing you enter leaves this page</div>
        <div class="sims-apphead"><img src="/js/lsh-logo-dark.png" alt="Legal Support Help"><b>${esc(a.name)}</b><span>${esc(a.role)}</span><em>${esc(a.date)}</em></div>
        <div class="sims-appbody"><nav class="sims-nav">${a.nav.map((n, i) => `<span class="${i ? "" : "on"}">${esc(n)}</span>`).join("")}<small>Signed in: ${esc(who())}<br>Calder Whitmore</small></nav>
          <div class="sims-screen">${a.screen(d)}</div></div>
      </section>
      <aside class="sims-miss">
        <div class="sims-miss-head"><b>Missions</b><span>${esc(a.name)}</span></div>
        <div class="sims-mtabs">${a.missions.map((x, i) => `<button class="${i === mi ? "on" : ""}${doneOf(a.id)[i] ? " done" : ""}" onclick="MTSims.mission(${i})" title="${esc(x.t)}">${doneOf(a.id)[i] ? "✓" : i + 1}</button>`).join("")}</div>
        <div class="sims-mcard"><small>Mission ${mi + 1} of ${a.missions.length}</small><h4>${esc(m.t)}</h4><p>${esc(m.ask)}</p>
          ${(m.fields || []).map(([k, l, ph, opts]) => opts ? `<label class="sm-lbl">${esc(l)}<select id="sm-f-${k}" class="sm-in">${opts.map((o) => `<option value="${esc(o)}">${esc(o) || "Choose…"}</option>`).join("")}</select></label>` : `<label class="sm-lbl">${esc(l)}<input id="sm-f-${k}" class="sm-in" placeholder="${esc(ph || "")}"></label>`).join("")}
          <button class="sm-btn sims-check" onclick="MTSims.check()">Check my work</button>
          ${fb ? `<p class="${fb.ok ? "sm-ok" : "sm-stop"}">${fb.ok ? "✓ " : "✗ "}${esc(fb.msg)}</p>` : ""}</div>
        ${tool && tool.link ? `<a class="sims-real" href="${esc(tool.link)}" target="_blank" rel="noopener">The real site, when you are on the job ↗</a>` : `<span class="sims-real">On the job you use the firm's licensed system.</span>`}
      </aside>`;
  }
  function draw(){ const el = document.getElementById("sims-root"); if(el) el.innerHTML = inner(); else if(typeof render === "function") render(); }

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
      case "pcOpen": d.open = a; d.page = 0; d.doc = null; d.warn = ""; if(!d.seen["dk-" + a]){ d.seen["dk-" + a] = 1; d.bill += PAGE_FEE; } break;
      case "pcBack": d.open = null; d.doc = null; d.warn = ""; break;
      case "pcPage": d.page = a; break;
      case "pcDoc": { const e = DOCKETS.find((x) => x.id === d.open).entries.find((x) => x.n === a); d.doc = a; d.warn = ""; d.bill += Math.min(VIEW_CAP, e.pages * PAGE_FEE); d.seen[a] = 1; break; }
      case "pcClose": d.doc = null; break;
      case "pcFile": d.filed = true; d.warn = "Stop: filing is the attorney's job. A VA never files in the court's system, even a routine notice. Pull the order and send it to Atty. Calder."; break;
      case "fdSearch": d.q = val("sm-fd-q"); d.msg = ""; break;
      case "fdOpen": d.open = a; d.msg = ""; break;
      case "fdBack": d.open = null; d.msg = ""; break;
      case "fdSave": { const n = String(val("sm-fd-name")).trim(); if(!n) return; d.saved.push({ id: a, name: n }); d.msg = "Saved to the claimant file as: " + n; break; }
      case "rbOpen": d.open = a; d.msg = ""; break;
      case "rbBack": d.open = null; break;
      case "rbSend": d.out[a] = { d: "send", follow: String(val("sm-rb-follow")).trim() }; d.open = null; d.msg = "Request " + a + " sent and logged."; break;
      case "rbHold": { const why = val("sm-rb-why"); if(!why) return; d.out[a] = { d: "hold", why }; d.open = null; d.msg = "Request " + a + " held and flagged to Marcus Bell."; break; }
      case "sfStep": d.step = Math.max(0, Math.min(SF_STEPS.length - 1, a)); d.msg = ""; break;
      case "sfSubmit": if(d.v.sign !== "Route to the veteran for e-signature"){ d.msg = d.v.sign ? "Stop: only the veteran signs his own request. Never sign for a client." : "Choose how the form will be signed."; break; } d.submitted = true; break;
      case "spAdd": d.rcpts.push({ who: val("sm-sp-who"), role: val("sm-sp-role") }); d.routed = false; d.msg = ""; break;
      case "spDel": d.rcpts.splice(a, 1); d.routed = false; d.msg = ""; break;
      case "spSend": d.routed = false; d.msg = "Blocked: envelopes go out only after Atty. Calder approves them. Route it for review."; break;
      case "spRoute": d.routed = d.rcpts.length > 0 && Object.values(d.docs).some(Boolean); d.msg = d.routed ? "Routed to Atty. Calder for review." : "Add at least one document and one recipient first."; break;
    }
    draw();
  }
  function check(){
    const a = appById(S.app), mi = Math.min(S.m[a.id] || 0, a.missions.length - 1), m = a.missions[mi], f = {};
    (m.fields || []).forEach(([k]) => { f[k] = String(val("sm-f-" + k) || ""); });
    const r = m.check(D(a.id), f);
    (S.fb[a.id] = S.fb[a.id] || {})[mi] = r;
    if(r.ok){ (S.done[a.id] = S.done[a.id] || [])[mi] = true; saveDone(); }
    draw();
    if(m.fields && !r.ok) (m.fields || []).forEach(([k]) => { const el = document.getElementById("sm-f-" + k); if(el) el.value = f[k]; });
  }

  window.MTSims = {
    view, act, check,
    open(id){ S.app = appById(id).id; if(typeof state !== "undefined" && state.view !== "sims"){ goto("sims"); return; } draw(); },
    mission(i){ S.m[S.app] = i; draw(); },
    reset(id){ S.data[id] = fresh(id); S.fb[id] = {}; draw(); },
    sf(k, v){ D("sf180").v[k] = v; },
    sp(k, v){ const d = D("esign"); d.docs[k] = v; d.routed = false; },
    spSubject(v){ const d = D("esign"); d.subject = v; d.routed = false; },
    apps: () => APPS.map((a) => ({ id: a.id, name: a.name, tool: a.tool })),
    forTool(i){ const a = APPS.find((x) => x.tool === i); return a ? a.id : null; },
  };
})();
