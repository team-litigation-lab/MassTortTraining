// The CM course's layout on the Mass Tort course (js/mt-cm-nav.js), in a browser against .github/scripts/server.mjs:
//  🔔 Open your tools: shows once per sign-in on the dashboard, opens a simulator, and does not come back on the next dashboard visit;
//  🧰 Tools ▾ lists Know Your Tools and every simulator and opens each one; 📚 Guides ▾ opens the Case Digests and links the LSH Atlas;
//  🧪 Practice lists each day's 5 Practice Lab activities, its Knowledge Check and its claimant's simulator missions; each card opens
//     the right place; the page fits one screen (no page scroll) at 1366×768, 1920×1080 and 1280×720, and has no sideways scroll on a phone.
// Usage: node .github/scripts/practice.cjs http://localhost:8787/
const { chromium } = require('playwright');
const crypto = require('node:crypto');
const assert = require('node:assert/strict');

const BASE = process.argv[2] || 'http://localhost:8787/';
const b64u = (b) => Buffer.from(b).toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const ticket = (t) => { const p = b64u(JSON.stringify(t)); return `${p}.${b64u(crypto.createHmac('sha256', 'portal-sso:ci-portal').update(p).digest())}`; };
const CLAIMANT = { 1: 'Tolliver', 2: 'Prescott', 3: 'Haskins', 4: 'Haskell', 5: 'Pruitt' };

(async () => {
  const browser = await chromium.launch();
  const errors = [], fail = [];
  for (const vp of [{ width: 1366, height: 768 }, { width: 1920, height: 1080 }, { width: 1280, height: 720 }, { width: 390, height: 844 }]) {
    const tag = `${vp.width}×${vp.height}`, phone = vp.width < 700;
    const ctx = await browser.newContext({ viewport: vp });
    await ctx.route(/canva\.com|drive\.google\.com|fonts\.(googleapis|gstatic)\.com/, (r) => r.fulfill({ status: 200, contentType: 'text/html', body: 'stub' }));
    const p = await ctx.newPage();
    p.on('pageerror', (e) => errors.push(`${tag}: ${e.message}`));
    await p.goto(BASE + '?ticket=' + encodeURIComponent(ticket({ first: 'Practice', last: 'Check' + vp.width, b: 'B100926', exp: Date.now() + 300000 })));
    await p.waitForSelector('.day-card');
    const nav = async () => { if (phone && !(await p.locator('.topbar.nav-open').count())) await p.click('.mobile-menu-btn'); };

    // 🔔 once per sign-in
    await p.waitForSelector('#mtToolsPrompt', { timeout: 5000 });
    assert.equal(await p.locator('#mtToolsPrompt .mt-daily .btn').count(), 4, `${tag}: the prompt offers Day 1's four tools`);
    await p.click('#mtToolsPrompt .mt-daily .btn >> nth=0'); await p.waitForSelector('main.main-sims');
    assert.equal(await p.locator('#mtToolsPrompt').count(), 0, `${tag}: the prompt closes when a tool opens`);
    await nav(); await p.click('.nav button:has-text("Dashboard")'); await p.waitForSelector('.day-card'); await p.waitForTimeout(700);
    assert.equal(await p.locator('#mtToolsPrompt').count(), 0, `${tag}: the prompt shows once per sign-in`);

    // 🧰 Tools ▾
    await nav(); await p.click('.nav-menu[data-menu="tools"] .nm-btn');
    const tools = await p.locator('.nav-menu[data-menu="tools"] .nm-item').allTextContents();
    assert.ok(tools.length >= 9 && tools[0].includes('Know Your Tools'), `${tag}: Tools ▾ lists Know Your Tools and the simulators (${tools.join(', ')})`);
    for (const [i, name] of tools.entries()) {
      if (i) { await nav(); await p.click('.nav-menu[data-menu="tools"] .nm-btn'); }
      await p.click(`.nav-menu[data-menu="tools"] .nm-item >> nth=${i}`);
      if (i === 0) await p.waitForSelector('main.main-tools');
      else if (/All simulators/.test(name)) await p.waitForSelector('main.main-sims');
      else { await p.waitForSelector('main.main-sims .sims-apphead'); const got = await p.textContent('.sims-apphead b'); if (!name.includes(got.trim())) fail.push(`${tag}: Tools ▾ ${name} opened ${got}`); }
      if (!phone && await p.locator('.nav-menu.open').count()) fail.push(`${tag}: Tools ▾ stays open after ${name}`);
    }
    // 📚 Guides ▾
    await nav(); await p.click('.nav-menu[data-menu="guides"] .nm-btn');
    assert.equal(await p.locator('.nav-menu[data-menu="guides"] a.nm-item').getAttribute('href'), 'https://cm-training-activity.pages.dev/api/launch?tool=kb', `${tag}: Guides ▾ links the LSH Atlas`);
    await p.click('.nav-menu[data-menu="guides"] .nm-item:has-text("Case Digests")'); await p.waitForSelector('main.main-digests');

    // 🧪 Practice
    await nav(); await p.click('.nav button:has-text("Practice")'); await p.waitForSelector('main.main-practice .pr-card');
    for (const d of [1, 2, 3, 4, 5]) {
      await p.click(`.pr-day >> nth=${d - 1}`); await p.waitForTimeout(150);
      const n = await p.evaluate(() => ({ cards: document.querySelectorAll('.pr-card').length, skill: document.querySelectorAll('.pr-tag.skill').length, kc: document.querySelectorAll('.pr-tag.kc').length, sim: document.querySelectorAll('.pr-tag.sim').length,
        pill: document.querySelector('.pr-pill').textContent, scroll: document.documentElement.scrollHeight - innerHeight, side: document.documentElement.scrollWidth - innerWidth, clip: [...document.querySelectorAll('.pr-card:not(.pr-hide)')].filter((c) => c.getBoundingClientRect().bottom > document.querySelector('.pr-body').getBoundingClientRect().bottom + 1).length }));
      if (n.skill !== 5 || n.kc !== 1 || n.sim < 1) fail.push(`${tag} Day ${d}: ${n.skill} activities, ${n.kc} Knowledge Check, ${n.sim} simulators`);
      if (!n.pill.includes(CLAIMANT[d])) fail.push(`${tag} Day ${d}: the day's file reads ${n.pill}`);
      if (n.side > 1) fail.push(`${tag} Day ${d}: sideways scroll`);
      if (!phone && (n.scroll > 1 || n.clip)) fail.push(`${tag} Day ${d}: the page scrolls (${n.scroll}px) or ${n.clip} cards are cut off`);
      if (!phone) { const probs = await p.evaluate(() => window.MTFit ? MTFit.problems() : []); if (probs.length) fail.push(`${tag} Day ${d}: ${probs.join('; ')}`); }
    }
    // each kind of card opens the right place: an activity, the Knowledge Check, a simulator for the day's claimant
    const openCard = async (d, sel) => {
      await nav(); await p.click('.nav button:has-text("Practice")'); await p.click(`.pr-day >> nth=${d - 1}`);
      const card = p.locator(`.pr-card:has(${sel})`).first();
      for (let g = 0; g < 4 && !(await card.isVisible()); g++) await p.click('#pr-pager button:has-text("Next")');
      await card.locator('.pr-open').click();
    };
    await openCard(2, '.pr-tag.skill'); await p.waitForSelector('main.main-player');
    assert.equal(await p.evaluate(() => state.dayNum + ':' + (stepsOf(dayByNum(state.dayNum))[state.step].module || {}).id), '2:d2-sim', `${tag}: an activity opens its day's Practice Lab`);
    await openCard(4, '.pr-tag.kc'); await p.waitForSelector('main.main-player');
    assert.equal(await p.evaluate(() => state.dayNum + ':' + (stepsOf(dayByNum(state.dayNum))[state.step].module || {}).id), '4:d4-check', `${tag}: the Knowledge Check card opens it`);
    await openCard(5, '.pr-tag.sim'); await p.waitForSelector('main.main-sims .sims-apphead');
    assert.ok((await p.textContent('.sims-cl button.on')).includes('Pruitt'), `${tag}: a simulator card opens on the day's claimant`);
    await ctx.close();
  }
  await browser.close();
  if (errors.length) fail.push(...errors);
  if (fail.length) { console.error('FAIL:\n  ' + fail.join('\n  ')); process.exit(1); }
  console.log('OK: 🔔 Open your tools, 🧰 Tools ▾, 📚 Guides ▾ and 🧪 Practice work and fit.');
})().catch((e) => { console.error(e); process.exit(1); });
