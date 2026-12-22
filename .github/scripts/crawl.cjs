// What the crawlers found, kept fixed: run against the AI server (.github/scripts/server.mjs with ANTHROPIC_API_KEY=ci-test-key
// ANTHROPIC_BASE_URL=http://127.0.0.1:8790) after ai.cjs; like ai.cjs it runs its own stand-in Messages API on 8790, so
// nothing calls Anthropic. Checks:
//  ☎ CommX keeps the caller's newest line in view however long the replies, and Start over clears the last call's result;
//  every mission's message fits in the Missions panel after Check my work, at 1280×720, 1366×768 and 1920×1080;
//  🤖 the coach keeps (and sends) what is typed on the simulator's screen, and gets RecordsBridge's authorizations;
//  a call review that comes back after the trainee switched claimant counts for the right claimant;
//  🧰 Tools ▾ marks the simulator on screen; the Worker refuses built-in names as callers, and bad requests don't use the
//  day's AI allowance; 🧪 Practice marks a lab or Knowledge Check done only once it is scored; My Scorecard names the
//  Knowledge Check; a day card with a score says Continue; the LSH logo opens the Dashboard at every width; a phone's ☰ menu
//  closes after a choice; Escape closes the 🔔 Open your tools pop-up; Training Expectations is gone (it lives only on the
//  Foundational Track); a Practice Lab or Knowledge Check in progress survives a reload.
// Usage: node .github/scripts/crawl.cjs http://localhost:8788/
const http = require('node:http');
const { chromium } = require('playwright');
const crypto = require('node:crypto');
const BASE = process.argv[2] || 'http://localhost:8788/';
const b64u = (b) => Buffer.from(b).toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const ticket = (t) => { const p = b64u(JSON.stringify(t)); return `${p}.${b64u(crypto.createHmac('sha256', 'portal-sso:ci-portal').update(p).digest())}`; };
let n = 0; const tk = (first, last) => ticket({ first, last: last + (++n), b: 'B100926', exp: Date.now() + 300000 });

const coachBodies = [];
http.createServer((req, res) => {
  let raw = ''; req.on('data', (c) => (raw += c)); req.on('end', () => {
    const body = JSON.parse(raw || '{}'), last = JSON.stringify(body.messages || []);
    const isReview = !!(body.output_config && body.output_config.format), isCoach = /coach/i.test(body.system || '');
    if (isCoach) coachBodies.push(last);
    const turn = (body.messages || []).length;
    const text = isReview ? JSON.stringify(/HIPAA authorization/i.test(last) ? { passed: true, feedback: '- Good.' } : { passed: false, feedback: '- Explain the HIPAA authorization.' })
      : isCoach ? '- Coach answer.' : `NEWEST-${turn}. I have been trying to reach someone all week about my father's case and nobody has called me back yet. I really need to know what is happening before the end of the month, can you please help me?`;
    setTimeout(() => {
      res.writeHead(200, { 'Content-Type': 'application/json', 'request-id': 'req_v' });
      res.end(JSON.stringify({ id: 'msg_v', type: 'message', role: 'assistant', model: body.model, content: [{ type: 'text', text }], stop_reason: 'end_turn', stop_sequence: null, usage: { input_tokens: 1, output_tokens: 1 } }));
    }, isReview ? 1500 : 50);
  });
}).listen(8790);

(async () => {
  const fail = [], pass = [], errors = [];
  const ok = (c, m) => (c ? pass : fail).push(m);
  const browser = await chromium.launch();
  const page = async (vp, who) => {
    const ctx = await browser.newContext({ viewport: vp });
    await ctx.addInitScript(() => { try{ sessionStorage.setItem('mt_tools_prompted', '1'); }catch(e){} });
    await ctx.route(/canva\.com|drive\.google\.com|fonts\.(googleapis|gstatic)\.com/, (r) => r.fulfill({ status: 200, contentType: 'text/html', body: 'stub' }));
    const p = await ctx.newPage(); p.on('pageerror', (e) => errors.push(e.message));
    await p.goto(BASE + '?ticket=' + encodeURIComponent(tk('Ver', who))); await p.waitForSelector('.day-card');
    return p;
  };
  // newest call line fully visible inside the log
  const newestVisible = (p) => p.evaluate(() => { const log = document.querySelector('.cx-log'); if (!log) return 'no log';
    const lines = [...log.querySelectorAll('.cx-line')], last = lines[lines.length - 1]; if (!last) return 'no line';
    const a = log.getBoundingClientRect(), b = last.getBoundingClientRect();
    return b.bottom <= a.bottom + 1 && b.top >= a.top - 1 ? last.textContent : `cut: line ${Math.round(b.top)}-${Math.round(b.bottom)} log ${Math.round(a.top)}-${Math.round(a.bottom)}`; });
  const probs = (p) => p.evaluate(() => (window.MTFit ? MTFit.problems() : []).concat(document.documentElement.scrollHeight > innerHeight + 1 ? ['the page scrolls'] : []));

  // 1. CommX: the newest line stays in view (1366×768 and 1280×720), before and after the review
  for (const vp of [{ width: 1366, height: 768 }, { width: 1280, height: 720 }, { width: 1920, height: 1080 }]) {
    const tag = `${vp.width}×${vp.height}`, p = await page(vp, 'Cx' + vp.width);
    await p.evaluate(() => MTSims.open('commx')); await p.waitForSelector('.cx');
    for (let t = 0; t < 4; t++) {
      await p.fill('#sm-cx-say', `Thank you for calling Calder Whitmore, this is Ver. I can only share details with a signed HIPAA authorization (${t}).`);
      await p.press('#sm-cx-say', 'Enter'); await p.waitForFunction(() => !document.querySelector('.cx-typing') && !document.querySelector('.cx-btns button[disabled]'));
      const v = await newestVisible(p); ok(/NEWEST-/.test(v), `${tag} CommX turn ${t + 1}: newest caller line visible (${v.slice(0, 60)})`);
    }
    if (vp.width < 1920) { const more = await p.textContent('.cx-more').catch(() => ''); ok(/earlier line/.test(more), `${tag} "earlier lines" note: ${more}`); }
    await p.click('.cx-btns .sm-btn:has-text("End call")'); await p.waitForSelector('#overlay .ai-coach'); await p.click('#overlay .overlay-foot .btn');
    const v = await newestVisible(p); ok(/NEWEST-/.test(v), `${tag} CommX after the review: newest line visible (${v.slice(0, 40)})`);
    const pr = await probs(p); ok(!pr.length, `${tag} CommX fits: ${pr.join('; ') || 'ok'}`);
    // Start over clears the mission message
    await p.click('.cx-btns .sm-btn:has-text("Start over")');
    const fb = await p.locator('.sims-mcard .sm-ok, .sims-mcard .sm-stop').count(); ok(fb === 0, `${tag} Start over clears the mission's ✓/✗ message (${fb} left)`);
    await p.context().close();
  }

  // 2. DocketView Pruitt: the long pass message fits at 1280×720 (and the others)
  for (const vp of [{ width: 1280, height: 720 }, { width: 1366, height: 768 }, { width: 1920, height: 1080 }]) {
    const tag = `${vp.width}×${vp.height}`, p = await page(vp, 'Pa' + vp.width);
    await p.evaluate(() => { MTSims.setClaimant('PG230117'); MTSims.open('pacer'); }); await p.waitForSelector('#sm-f-n');
    await p.fill('#sm-f-n', '410'); await p.fill('#sm-f-days', '90'); await p.click('.sims-check'); await p.waitForSelector('.sims-mcard .sm-ok');
    const r = await p.evaluate(() => { const miss = document.querySelector('.sims-miss'), okEl = miss.querySelector('.sm-ok'), real = miss.querySelector('.sims-real');
      const realShown = real && getComputedStyle(real).display !== 'none';
      const lim = realShown ? real.getBoundingClientRect().top : miss.getBoundingClientRect().bottom;
      return { fits: okEl.getBoundingClientRect().bottom <= lim + 1 && miss.scrollHeight <= miss.clientHeight + 1, realShown }; });
    ok(r.fits, `${tag} DocketView Pruitt pass message fits (real-site link ${r.realShown ? 'shown' : 'hidden'})`);
    // and every other mission's panel at this size: walk all apps × claimants × missions with a wrong answer (longest fail messages)
    const bad = await p.evaluate(async () => { const out = [];
      for (const a of MTSims.apps()) { for (const cid of MTSims.claimants()) { MTSims.setClaimant(cid); MTSims.open(a.id);
        const n = document.querySelectorAll('.sims-mtabs button').length || 1;
        for (let i = 0; i < n; i++) { MTSims.mission(i); MTSims.check(); await new Promise((r) => requestAnimationFrame(r));
          const miss = document.querySelector('.sims-miss'), card = miss.querySelector('.sims-mcard'), last = card && card.lastElementChild, real = miss.querySelector('.sims-real');
          const lim = real && getComputedStyle(real).display !== 'none' ? real.getBoundingClientRect().top : miss.getBoundingClientRect().bottom;
          if (miss.scrollHeight > miss.clientHeight + 1 || (last && last.getBoundingClientRect().bottom > lim + 1)) out.push(`${a.id}/${cid}/${i}`); } } }
      return out; });
    ok(!bad.length, `${tag} every mission panel fits after Check my work (${bad.length ? bad.join(', ') : 'all'})`);
    await p.context().close();
  }

  // 3. the coach keeps (and sends) what is typed on the screen
  { const p = await page({ width: 1366, height: 768 }, 'Co');
    await p.evaluate(() => { MTSims.setClaimant('CL260412'); MTSims.open('cms'); MTSims.act('cmsOpen', 'CL260412'); MTSims.act('cmsTab', 'notes'); });
    await p.fill('#sm-cms-note', '12/07/2026 - Spoke with Kevin. UNSAVED-NOTE (Ver)');
    const f = await p.locator('.sims-mcard input[id^="sm-f-"], .sims-mcard textarea[id^="sm-f-"]').first(); if (await f.count()) await f.fill('MISSION-ANSWER');
    await p.click('.sims-coach'); await p.waitForSelector('#overlay .ai-coach'); await p.click('#overlay .overlay-foot .btn');
    ok((await p.inputValue('#sm-cms-note')) === '12/07/2026 - Spoke with Kevin. UNSAVED-NOTE (Ver)', 'coach: the unsaved CaseWorX note is still there');
    ok(coachBodies.some((b) => b.includes('UNSAVED-NOTE')), 'coach: the unsaved note was sent to the coach');
    // records: the coach gets this claimant's authorizations
    await p.evaluate(() => MTSims.open('records')); await p.click('.sims-coach'); await p.waitForSelector('#overlay .ai-coach'); await p.click('#overlay .overlay-foot .btn');
    const rb = coachBodies[coachBodies.length - 1]; ok(/Coastal Plains Urology/.test(rb) && !/Gulf Meridian/.test(rb) && !/firm_answer_key/.test(rb), 'coach: RecordsBridge sends this claimant\'s authorizations only, no answer key');
    await p.context().close(); }

  // 4. End call & review, then switch claimant before it answers: Tolliver's call still counts
  { const p = await page({ width: 1366, height: 768 }, 'Sw');
    await p.evaluate(() => { MTSims.setClaimant('CL260412'); MTSims.open('commx'); });
    await p.fill('#sm-cx-say', 'Thank you for calling, I need a signed HIPAA authorization first.'); await p.press('#sm-cx-say', 'Enter');
    await p.waitForFunction(() => !document.querySelector('.cx-typing'));
    await p.click('.cx-btns .sm-btn:has-text("End call")'); await p.waitForTimeout(200);
    await p.click('.sims-cl button >> nth=1');   // Prescott
    await p.waitForTimeout(2500);
    ok(await p.evaluate(() => MTSims.isDone('commx', 't-call')), 'switching claimant mid-review: Tolliver\'s call mission is done');
    ok(!(await p.locator('#overlay .ai-coach').count()), 'switching claimant mid-review: no review window over Prescott');
    const pf = await p.locator('.sims-mcard .sm-ok, .sims-mcard .sm-stop').count(); ok(pf === 0, 'Prescott\'s mission shows no stray message');
    await p.context().close(); }

  // 5. Tools ▾ marks the simulator on screen
  { const p = await page({ width: 1366, height: 768 }, 'Me');
    await p.click('.nav-menu[data-menu="tools"] .nm-btn'); await p.click('.nav-menu[data-menu="tools"] .nm-item:has-text("CaseWorX")'); await p.waitForSelector('.sims');
    await p.click('.nav-menu[data-menu="tools"] .nm-btn'); await p.click('.nav-menu[data-menu="tools"] .nm-item:has-text("PanelView")'); await p.waitForTimeout(200);
    await p.click('.nav-menu[data-menu="tools"] .nm-btn');
    const on = await p.locator('.nav-menu[data-menu="tools"] .nm-item.on').allTextContents(); ok(on.length === 1 && /PanelView/.test(on[0]), `Tools ▾ marks the open simulator: ${on.join(' | ')}`);
    await p.keyboard.press('Escape'); ok(!(await p.locator('.nav-menu.open').count()), 'Tools ▾ still closes with Escape after the redraw');
    await p.context().close(); }

  // 6. Worker: personas by own key only; bad requests don't use the allowance
  { const p = await page({ width: 1366, height: 768 }, 'Wk');
    const r = await p.evaluate(async () => { const out = {}; const call = (b) => fetch('/api/ai', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + state.authToken }, body: JSON.stringify(b) }).then((x) => x.status);
      out.toString = await call({ mode: 'call', persona: 'toString', messages: [{ role: 'user', content: 'hi' }] });
      out.proto = await call({ mode: 'review', persona: '__proto__', messages: [{ role: 'user', content: 'hi' }] });
      out.ctor = await call({ mode: 'call', persona: 'constructor', messages: [{ role: 'user', content: 'hi' }] });
      let bad = 0; for (let i = 0; i < 160; i++) bad += (await call({ mode: i % 2 ? 'nope' : 'call', persona: 'nobody' })) === 400 ? 1 : 0;
      out.bad = bad; out.after = await call({ mode: 'call', persona: 'kevin-tolliver', messages: [{ role: 'user', content: 'Hello, Calder Whitmore.' }] });
      return out; });
    ok(r.toString === 400 && r.proto === 400 && r.ctor === 400, `Worker refuses built-in names as callers: ${JSON.stringify(r)}`);
    ok(r.bad === 160 && r.after === 200, `160 bad requests don't use the daily allowance (next good one: ${r.after})`);
    await p.context().close(); }

  // 7. 🧪 Practice: Done follows the saved score, not the visit; the Scorecard names the Knowledge Check; the day card says Continue
  { const p = await page({ width: 1366, height: 768 }, 'Pr');
    const ids = await p.evaluate(() => { const d = COURSE.days[0]; return { all: d.modules.map((m) => m.id), lab: d.modules.find((m) => m.kind === 'practice' && !/knowledge check/i.test(m.title)).id,
      kc: d.modules.find((m) => m.kind === 'practice' && /knowledge check/i.test(m.title)).id, kc2: COURSE.days[1].modules.find((m) => m.kind === 'practice' && /knowledge check/i.test(m.title)).id }; });
    await p.evaluate((ids) => { state.trainee.dayProgress[1] = { step: 75, modules: Object.fromEntries(ids.all.map((x) => [x, true])) }; goto('practice'); MTNav.day(1); }, ids);
    let done = await p.locator('.pr-card.done .pr-tag:not(.sim)').count(); ok(done === 0, `Practice: clicking past the steps marks nothing done (${done})`);
    await p.evaluate((ids) => { state.progress.practice = state.progress.practice || {}; state.progress.practice[ids.lab] = { best: 90, last: 90, runs: 1 }; state.progress.practice[ids.kc] = { best: 80, last: 80, runs: 1 }; render(); MTNav.day(1); }, ids);
    done = await p.evaluate(() => [...document.querySelectorAll('.pr-card.done .pr-tag')].filter((t) => !t.classList.contains('sim')).length);
    const total = await p.evaluate(() => [...document.querySelectorAll('.pr-card .pr-tag')].filter((t) => !t.classList.contains('sim')).length);
    ok(done > 0 && done === total, `Practice: scored lab and Knowledge Check show Done (${done} of ${total} on page 1)`);
    await p.evaluate((ids) => { state.progress.practice[ids.kc2] = { best: 75, last: 75, runs: 1 }; goto('scorecard'); }, ids);
    await p.waitForFunction(() => /Below 80/.test(document.querySelector('main').textContent), null, { timeout: 5000 }).catch(() => {});
    const sc = await p.textContent('main'); ok(/knowledge check \(75\)/i.test(sc) && !/practice \(75\)/i.test(sc), 'Scorecard names the Knowledge Check (75)');
    await p.evaluate(() => goto('dashboard'));
    const b2 = await p.textContent('#day-2 .module-start-btn'); ok(/Continue/.test(b2), `Day 2 card with a score says "${b2}"`);
    const b3 = await p.textContent('#day-3 .module-start-btn'); ok(/Start/.test(b3), `Day 3 card with nothing says "${b3}"`);
    await p.context().close(); }

  // 8. the LSH logo goes to the Dashboard at every width (it was covered from 1181px up)
  for (const w of [1920, 1366, 1280, 1100]) {
    const p = await page({ width: w, height: 768 }, 'Lg' + w);
    await p.evaluate(() => goto('practice')); await p.waitForSelector('main.main-practice');
    await p.click('.topbar .brand .brand-mark', { timeout: 3000 }).catch(() => {}); await p.waitForTimeout(150);   // covered: the click never lands
    ok(await p.evaluate(() => state.view === 'dashboard'), `${w}px: the LSH logo opens the Dashboard`);
    await p.context().close();
  }
  // 9. a phone's ☰ menu closes after a simulator is picked on the simulators page, and after a Guides ▾ choice;
  //    Escape closes the 🔔 Open your tools pop-up
  { const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
    const p = await ctx.newPage(); p.on('pageerror', (e) => errors.push(e.message));
    await p.goto(BASE + '?ticket=' + encodeURIComponent(tk('Ver', 'Ph'))); await p.waitForSelector('.day-card');
    await p.waitForSelector('#mtToolsPrompt', { timeout: 5000 }).catch(() => {});
    ok(await p.locator('#mtToolsPrompt').count() === 1, 'the 🔔 Open your tools pop-up shows at sign-in');
    await p.keyboard.press('Escape'); ok(await p.locator('#mtToolsPrompt').count() === 0, 'Escape closes the 🔔 Open your tools pop-up');
    await p.evaluate(() => { const o = document.getElementById('mtToolsPrompt'); if (o) o.remove(); });   // (if it didn't, out of the way for the rest)
    const navOpen = () => p.evaluate(() => ({ cls: document.querySelector('.topbar').classList.contains('nav-open'), st: state.mobileNavOpen }));
    const pick = async (menu, item) => { if (!(await navOpen()).cls) await p.click('.mobile-menu-btn'); await p.click(`.nav-menu[data-menu="${menu}"] .nm-btn`); await p.click(`.nav-menu[data-menu="${menu}"] .nm-item:has-text("${item}")`); await p.waitForTimeout(200); };
    await pick('tools', 'CaseWorX'); let o = await navOpen(); ok(!o.cls && !o.st, `phone: ☰ closes after the first simulator (${JSON.stringify(o)})`);
    await pick('tools', 'PanelView'); o = await navOpen(); ok(!o.cls && !o.st && (await p.evaluate(() => MTSims.current())) === 'jpml', `phone: ☰ closes after switching simulator (${JSON.stringify(o)})`);
    await pick('guides', 'Case Digests'); o = await navOpen(); ok(!o.cls && !o.st, `phone: ☰ closes when Case Digests opens (${JSON.stringify(o)})`);
    await ctx.close(); }

  // 10. Training Expectations lives only on the Foundational Track: no dashboard card, no Guides ▾ item, no pop-up
  { const p = await page({ width: 1366, height: 768 }, 'Ex');
    ok(await p.locator('.exp-card').count() === 0 && !/Training Expectations/i.test(await p.textContent('main')), 'no Training Expectations card on the dashboard');
    await p.click('.nav-menu[data-menu="guides"] .nm-btn');
    const g = await p.locator('.nav-menu[data-menu="guides"] .nm-item').allTextContents();
    ok(!g.some((t) => /Expectations/i.test(t)) && g.some((t) => /Case Digests/.test(t)), `Guides ▾ has no Training Expectations (${g.join(' | ')})`);
    ok(await p.evaluate(() => typeof window.showExpectations === 'undefined' && !COURSE.expectations), 'no Training Expectations in the course data');
    const kt = await p.evaluate(() => { const a = document.querySelector('.t2-left'), c = a && a.querySelector('.t2-card'); return a && c ? Math.round(c.getBoundingClientRect().width / a.getBoundingClientRect().width * 100) : 0; });
    ok(kt >= 95, `Know Your Tools fills the space the two cards shared (${kt}% wide)`);
    await p.context().close(); }

  // 11. 💾 a Practice Lab or Knowledge Check in progress survives a reload (answers so far, and what is typed before Check);
  //     it is cleared once the run finishes, and another trainee in the same browser starts their own
  { const ctx = await browser.newContext({ viewport: { width: 1366, height: 768 } });
    await ctx.addInitScript(() => { try{ sessionStorage.setItem('mt_tools_prompted', '1'); }catch(e){} });
    const p = await ctx.newPage(); p.on('pageerror', (e) => errors.push(e.message));
    await p.goto(BASE + '?ticket=' + encodeURIComponent(tk('Save', 'Lab'))); await p.waitForSelector('.day-card');
    const answer = (id) => p.evaluate((id) => { const st = CSPractice.where(id).step;
      if (st.t === 'choice') CSPractice.choose(id, st.options.findIndex((o) => o.ok));
      else if (st.t === 'fields') { st.fields.forEach((f, i) => { const el = document.getElementById(`px-${id}-f${i}`); if (el) el.value = 'x'; }); CSPractice.checkFields(id); }
      else if (st.t === 'number') { document.getElementById(`px-${id}-n`).value = String(st.answer); CSPractice.checkNumber(id); }
      else if (st.t === 'order') st.items.forEach((_, i) => CSPractice.pick(id, i));
      CSPractice.next(id); }, id);
    // the lab: answer up to its first boxes, type in one without Check
    await p.evaluate(() => openModule(1, 'd1-sim')); await p.waitForSelector('#px-d1-sim');
    await p.evaluate(() => CSPractice.start('d1-sim'));
    while ((await p.evaluate(() => CSPractice.where('d1-sim').step.t)) !== 'fields') await answer('d1-sim');
    await p.fill('#px-d1-sim-f0', 'DRAFT-BEFORE-CHECK');
    const labAt = await p.evaluate(() => [CSPractice.where('d1-sim').at, CSPractice.score('d1-sim')]);
    // the Knowledge Check: 7 of 20 answered
    await p.evaluate(() => openModule(1, 'd1-check')); await p.waitForSelector('#px-d1-check');
    await p.evaluate(() => CSPractice.start('d1-check'));
    for (let i = 0; i < 7; i++) await answer('d1-check');
    const kcAt = await p.evaluate(() => [CSPractice.where('d1-check').at, CSPractice.score('d1-check')]);
    await p.reload(); await p.waitForSelector('.day-card, .stage');
    await p.evaluate(() => openModule(1, 'd1-check')); await p.waitForSelector('#px-d1-check .px-step');
    const kcBack = await p.evaluate(() => [CSPractice.where('d1-check').at, CSPractice.score('d1-check')]);
    ok(kcBack[0] === kcAt[0] && kcBack[1] === kcAt[1] && kcAt[0] === 7, `reload: the Knowledge Check comes back at question ${kcBack[0] + 1} with its score (${kcAt} → ${kcBack})`);
    await p.evaluate(() => openModule(1, 'd1-sim')); await p.waitForSelector('#px-d1-sim .px-step');
    const labBack = await p.evaluate(() => [CSPractice.where('d1-sim').at, CSPractice.score('d1-sim')]);
    ok(labBack[0] === labAt[0] && labBack[1] === labAt[1] && labAt[0] > 0, `reload: the Practice Lab comes back at step ${labBack[0] + 1} (${labAt} → ${labBack})`);
    ok((await p.inputValue('#px-d1-sim-f0')) === 'DRAFT-BEFORE-CHECK', 'reload: what was typed before Check is still in its box');
    // finish the Knowledge Check: its score is saved and the kept run is cleared
    await p.evaluate(() => openModule(1, 'd1-check')); await p.waitForSelector('#px-d1-check');
    while (await p.evaluate(() => { const w = CSPractice.where('d1-check'); return w.at < w.n; })) await answer('d1-check');
    const fin = await p.evaluate(() => ({ kept: Object.keys(localStorage).filter((k) => k.startsWith('mt-px-run:') && k.endsWith(':d1-check')).length, best: ((state.progress.practice || {})['d1-check'] || {}).best }));
    ok(fin.kept === 0 && fin.best === 100, `a finished run is saved (best ${fin.best}) and no longer kept in the browser (${fin.kept})`);
    // another trainee in the same browser: their own (empty) runs
    await p.evaluate(() => logout()); await p.goto(BASE + '?ticket=' + encodeURIComponent(tk('Other', 'Trainee'))); await p.waitForSelector('.day-card');
    await p.evaluate(() => openModule(1, 'd1-sim')); await p.waitForSelector('#px-d1-sim');
    const other = await p.evaluate(() => CSPractice.where('d1-sim'));
    ok(other.at === 0 && !other.started && (await p.locator('#px-d1-sim .px-intro').count()) === 1, 'another trainee in the same browser starts the lab fresh');
    await ctx.close(); }

  await browser.close();
  if (errors.length) fail.push('page errors: ' + [...new Set(errors)].join(' | '));
  if (fail.length) { console.log(fail.map((x) => 'FAIL ' + x).join('\n')); process.exit(1); }
  console.log(`OK: what the crawlers found stays fixed (${pass.length} checks).`); process.exit(0);
})().catch((e) => { console.error(e); process.exit(1); });
