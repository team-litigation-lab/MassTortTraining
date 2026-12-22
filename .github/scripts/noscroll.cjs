// One screen, no scrolling, for all content: at 1366×768, 1280×720 and 1920×1080 a trainee never scrolls, anywhere.
// Walks the dashboard, each day's Before you start page, every step of every day (every slide), every Practice Lab and
// Knowledge Check step both before and after it is answered (with its feedback), every case-desk tab and document page,
// every Case Digest (its facts panel and a slide), Know Your Tools, and the Topics and Slide Map pop-ups. At each,
// MTFit.problems() (js/mt-fit.js) must be empty: no fitted panel overflows, no element scrolls, the page does not scroll.
// Usage: node .github/scripts/noscroll.cjs http://localhost:8787/
const { chromium } = require('playwright');
const crypto = require('node:crypto');

const BASE = process.argv[2] || 'http://localhost:8787/';
const b64u = (b) => Buffer.from(b).toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const ticket = (t) => { const p = b64u(JSON.stringify(t)); return `${p}.${b64u(crypto.createHmac('sha256', 'portal-sso:ci-portal').update(p).digest())}`; };

(async () => {
  const browser = await chromium.launch();
  const fail = [], errors = [];
  for (const vp of [{ width: 1366, height: 768 }, { width: 1280, height: 720 }, { width: 1920, height: 1080 }]) {
    const tag = `${vp.width}×${vp.height}`;
    const p = await browser.newPage({ viewport: vp });
    await p.addInitScript(() => { try{ sessionStorage.setItem('mt_tools_prompted', '1'); }catch(e){} });   // the 🔔 Open your tools prompt counts as seen (tested in practice.cjs)
    p.on('pageerror', (e) => errors.push(e.message));
    await p.route(/canva\.com|drive\.google\.com|fonts\.(googleapis|gstatic)\.com/, (r) => r.fulfill({ status: 200, contentType: 'text/html', body: 'stub' }));
    await p.goto(BASE + '?ticket=' + encodeURIComponent(ticket({ first: 'No', last: 'Scroll' + vp.width, b: 'B100926', exp: Date.now() + 600000 })));
    await p.waitForSelector('.day-card');
    // long answers and order lists may be paged: back to the first page, then forward until the item is showing
    const settle = () => p.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => { window.MTFit.fitAll(); r(); }))));
    const reveal = async (loc) => {
      await settle();
      if (await loc.isVisible()) return;
      for (let g = 0; g < 10 && await p.locator('.px-work .fit-nav button:first-child:not([disabled])').count(); g++) { await p.click('.px-work .fit-nav button:first-child'); await settle(); }
      for (let g = 0; g < 10 && !(await loc.isVisible()) && await p.locator('.px-work .fit-nav button:last-child:not([disabled])').count(); g++) { await p.click('.px-work .fit-nav button:last-child'); await settle(); }
    };
    const check = async (what) => {
      await p.waitForTimeout(60);
      await p.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => { window.MTFit.fitAll(); r(); }))));
      const pr = await p.evaluate(() => window.MTFit.problems());
      if (pr.length) {
        // when the page itself scrolls, say which top-level parts reach past the window
        const parts = pr.some((x) => /the page scrolls/.test(x)) ? await p.evaluate(() => [...document.querySelectorAll('#app > *, main > *, .dash-layout > *, .dash-main > *, .topbar > *')]
          .map((e) => `${e.tagName.toLowerCase()}.${String(e.className).split(' ')[0]} ${Math.round(e.getBoundingClientRect().top)}-${Math.round(e.getBoundingClientRect().bottom)}`).join(', ')) : '';
        fail.push(`${tag} ${what}: ${pr.join('; ')}${parts ? ` [${parts}]` : ''}`);
      }
    };
    await check('dashboard');
    // 🧰 Know Your Tools: its own tab, every page of it
    await p.click('.kt-card:not(.dg-card) .btn'); await p.waitForSelector('main.main-tools .tool-card'); await check('Know Your Tools');
    while (await p.locator('.tools-body .fit-nav button:last-child:not([disabled])').count()) { await p.click('.tools-body .fit-nav button:last-child'); await check('Know Your Tools next page'); }
    await p.click('.nav button:has-text("Dashboard")'); await p.waitForSelector('.day-card');
    for (const day of [1, 2, 3, 4, 5]) {
      await p.click(`#day-${day} .module-topics-btn`); await check(`Day ${day} Topics`); await p.click('#overlay .overlay-foot .btn');
      await p.evaluate((d) => window.goto('day', d), day); await p.waitForSelector('.di-card'); await check(`Day ${day} Before you start`);
      await p.evaluate((d) => { window.state.dayNum = d; window.state.step = 0; window.goto('player'); }, day);
      await p.waitForSelector('.stage');
      const total = Number((await p.textContent('.step-count')).match(/of (\d+)/)[1]);
      for (let i = 1; i <= total; i++) {
        const label = `Day ${day} step ${i}`;
        await check(label);
        if (i === 2) { const sm = p.locator('.player-bar .pb-map'); if (await sm.count()) { await sm.click(); await check(`Day ${day} Slide Map`); await p.click('#overlay .overlay-foot .btn'); } }
        // a practice session: play it through, checking each step before and after it is answered
        const px = await p.$('.px-box');
        if (px) {
          const id = (await px.getAttribute('id')).replace(/^px-/, '');
          if (await p.locator('.px-intro .btn-primary').count()) await p.click('.px-intro .btn-primary');
          for (let guard = 0; guard < 80; guard++) {
            const w = await p.evaluate((m) => window.CSPractice.where(m), id);
            if (!w.step) break;
            const s = `${label} (${id} step ${w.at + 1})`;
            await check(s);
            const tabs = await p.locator('.px-tab').count();
            for (let t = 1; t < tabs; t++) {
              await p.locator('.px-tab').nth(t).click(); await check(`${s} tab ${t}`);
              while (await p.locator('.px-pane .fit-nav button:last-child:not([disabled])').count()) { await p.click('.px-pane .fit-nav button:last-child'); await check(`${s} tab ${t} next page`); }
            }
            if (tabs) await p.locator('.px-tab').nth(0).click();
            const st = w.step;
            if (st.t === 'choice') {
              const opt = p.locator('.px-opt').nth(Math.max(0, st.options.findIndex((o) => !o.ok)));
              await reveal(opt); await opt.click();
            }
            else if (st.t === 'fields') { for (let f = 0; f < st.fields.length; f++) await p.fill(`#px-${id}-f${f}`, 'a wrong answer to show the expected one'); await p.click('.px-step .btn-primary'); }
            else if (st.t === 'number') { await p.fill(`#px-${id}-n`, '1'); await p.click('.px-step .btn-primary'); }
            else if (st.t === 'order') {
              for (let k = 0; k < st.items.length; k++) { const first = p.locator('.px-opts .px-opt').first(); await reveal(first); await first.click(); }
            }
            await check(`${s} answered`);
            await p.click('.px-next .btn-primary');
          }
          await check(`${label} (${id} done)`);
        }
        if (i < total) await p.click('.next-btn');
      }
      await p.click('.nav button:has-text("Dashboard")'); await p.waitForSelector('.day-card');
    }
    // 📚 every case digest
    const digests = await p.evaluate(() => window.MT_DIGESTS.map((d) => [d.slug, d.slides]));
    for (const [slug, n] of digests) {
      for (const k of [1, Math.ceil(n / 2), n]) { await p.evaluate(([s, x]) => window.MTDigests.open(s, x), [slug, k]); await p.waitForSelector('.dg-frame'); await check(`digest ${slug} slide ${k}`); }
    }
    await p.close();
  }
  await browser.close();
  if (errors.length) fail.push('page errors: ' + [...new Set(errors)].join(' | '));
  if (fail.length) { console.error(fail.slice(0, 80).join('\n') + (fail.length > 80 ? `\n… and ${fail.length - 80} more` : '')); process.exit(1); }
  console.log('OK: every screen fits one window with no scrolling.');
})().catch((e) => { console.error(e); process.exit(1); });
