// The Mass Tort additions, in a browser, against .github/scripts/server.mjs (PORTAL_SSO_SECRET=ci-portal):
//  📚 the Case Digest Library: the dashboard's Case Digests dropdown lists every case and opens it; the library pages a
//     digest (Next, ← →, a section jump), switches cases, and every digest's first and last slide load. The library fits
//     one screen (no page scroll) at 1366×768, 1920×1080 and 1280×720, and has no sideways scroll on a phone.
//  🗂 the Practice Lab case desk: every day's lab opens at the desk; every tab opens; the first step of every task fits the
//     window (the Previous / Next bar stays on screen) at 1366×768 and 1280×720.
// Usage: node .github/scripts/library.cjs http://localhost:8787/
const { chromium } = require('playwright');
const crypto = require('node:crypto');
const assert = require('node:assert/strict');

const BASE = process.argv[2] || 'http://localhost:8787/';
const b64u = (b) => Buffer.from(b).toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const ticket = (t) => { const p = b64u(JSON.stringify(t)); return `${p}.${b64u(crypto.createHmac('sha256', 'portal-sso:ci-portal').update(p).digest())}`; };

(async () => {
  const browser = await chromium.launch();
  const errors = [], fail = [];
  const open = async (viewport, who) => {
    const ctx = await browser.newContext({ viewport });
    await ctx.addInitScript(() => { try{ sessionStorage.setItem('mt_tools_prompted', '1'); }catch(e){} });   // the 🔔 Open your tools prompt counts as seen (tested in practice.cjs)
    await ctx.route(/canva\.com|drive\.google\.com|fonts\.(googleapis|gstatic)\.com/, (r) => r.fulfill({ status: 200, contentType: 'text/html', body: 'stub' }));
    const p = await ctx.newPage();
    p.on('pageerror', (e) => errors.push(e.message));
    await p.goto(BASE + '?ticket=' + encodeURIComponent(ticket({ first: 'Lib', last: who, b: 'B100926', exp: Date.now() + 300000 })));
    await p.waitForSelector('.day-card');
    return p;
  };
  const imgOk = (p) => p.waitForFunction(() => { const i = document.getElementById('dg-img'); return i && i.complete && i.naturalWidth > 0; }, null, { timeout: 5000 });

  // 🧰 Know Your Tools: its own tab in the top navigation (not a step of a day), opened from the nav or the dashboard card
  {
    const p = await open({ width: 1366, height: 768 }, 'Tools');
    await p.click('.nav .nav-menu[data-menu="tools"] .nm-btn'); await p.click('.nav .nm-item:has-text("Know Your Tools")'); await p.waitForSelector('main.main-tools .tool-card');
    assert.ok((await p.locator('main.main-tools .tool-card').count()) >= 6, 'the Know Your Tools tab lists every tool');
    assert.equal(await p.locator('.nav button.active').textContent(), '🧰 Tools ▾', 'the 🧰 Tools menu is marked active');
    assert.equal(await p.locator('.nav .nm-item.on').textContent(), '🧰 Know Your Tools', 'Know Your Tools is marked in the menu');
    await p.click('.tools-head .btn'); await p.waitForSelector('.day-card');
    await p.click('.kt-card:not(.dg-card) .btn'); await p.waitForSelector('main.main-tools');
    assert.equal(await p.evaluate(() => window.LN_COURSE.days.some((d) => d.modules.some((m) => m.kind === 'tools'))), false, 'no day deck carries Know Your Tools');
    await p.close();
  }

  // 📚 the library, worked through in full at a laptop size
  {
    const p = await open({ width: 1366, height: 768 }, 'Library');
    const cases = await p.$$eval('#dg-select option', (o) => o.map((x) => x.value).filter(Boolean));
    const all = await p.evaluate(() => window.MT_DIGESTS.map((d) => [d.slug, d.slides]));
    assert.ok(all.length >= 10, 'the library has the case digests');
    assert.deepEqual([...cases].sort(), all.map((d) => d[0]).sort(), 'the dropdown lists every case digest');
    await p.selectOption('#dg-select', all[0][0]);
    await p.waitForSelector('.dg-frame');
    await imgOk(p);
    assert.match(await p.textContent('#dg-count'), /^Slide 1 of \d+$/);
    await p.click('.dg-nav .btn-primary'); await p.keyboard.press('ArrowRight');
    assert.match(await p.textContent('#dg-count'), /^Slide 3 of /, 'Next and → page the digest');
    await p.keyboard.press('ArrowLeft');
    assert.match(await p.textContent('#dg-count'), /^Slide 2 of /, '← pages back');
    const secs = await p.locator('.dg-secs button:visible').count();   // a long list is paged: the buttons on the page showing
    if (secs > 1) { await p.locator('.dg-secs button:visible').nth(secs - 1).click(); assert.ok(!/^Slide 2 of/.test(await p.textContent('#dg-count')), 'a section jump moves the slide'); }
    for (const [slug, n] of all) {
      await p.evaluate(([s, k]) => window.MTDigests.open(s, k), [slug, 1]); await imgOk(p);
      await p.evaluate(([s, k]) => window.MTDigests.open(s, k), [slug, n]); await imgOk(p);
      assert.equal(await p.textContent('#dg-count'), `Slide ${n} of ${n}`, `${slug} opens at its last slide`);
    }
    await p.click('.dg-tools button:has-text("Case ▶")');
    await p.click('.dg-tools button:has-text("Dashboard")');
    await p.waitForSelector('.day-card');
    // the last slide of every digest was reached: the bar counts them all as read
    assert.match(await p.textContent('.xc-digest .dc-status'), new RegExp(`· ${all.length} read`));
    await p.close();
  }
  // one screen, no scrolling
  for (const vp of [{ width: 1366, height: 768 }, { width: 1920, height: 1080 }, { width: 1280, height: 720 }]) {
    const p = await open(vp, 'Fit' + vp.width);
    await p.evaluate(() => window.MTDigests.open(window.MT_DIGESTS[0].slug, 1));
    await p.waitForSelector('.dg-frame');
    const [sh, ih] = await p.evaluate(() => [document.documentElement.scrollHeight, window.innerHeight]);
    if (sh > ih + 1) fail.push(`${vp.width}×${vp.height} the Case Digest Library scrolls (${sh} > ${ih})`);
    const nav = await p.evaluate(() => document.querySelector('.dg-nav').getBoundingClientRect().bottom);
    if (nav > vp.height) fail.push(`${vp.width}×${vp.height} the digest's Previous / Next bar is below the window`);
    // each day's "Before you start" card shows whole (it is zoomed to fit, never cut off at the top or bottom)
    for (const day of [1, 2, 3, 4, 5]) {
      await p.evaluate((d) => window.goto('day', d), day); await p.waitForSelector('.di-card');
      const [top, bot] = await p.evaluate(() => { const c = document.querySelector('.di-card').getBoundingClientRect(), w = document.querySelector('.di-card').parentElement.getBoundingClientRect(); return [c.top - w.top, w.bottom - c.bottom]; });
      if (top < -1 || bot < -1) fail.push(`${vp.width}×${vp.height} Day ${day} Before you start: the card is cut off (${Math.round(top)}px / ${Math.round(bot)}px)`);
    }
    await p.evaluate(() => window.goto('dashboard')); await p.waitForSelector('.day-card');
    // 🗂 the case desk: every day's lab, every task's first step, every tab
    if (vp.width !== 1920) for (const day of [1, 2, 3, 4, 5]) {
      await p.evaluate((d) => { const m = window.LN_COURSE.days.find((x) => x.day === d).modules.find((x) => x.id === `d${d}-sim`); window.openModule(d, m.id); }, day);
      await p.click('.px-intro .btn-primary');
      await p.waitForSelector('.px-desk');
      const tasks = await p.evaluate((d) => window.CS_PRACTICE[`mt${d}-sim`].scenarios.map((s) => s.steps.length), day);
      for (let k = 0; k < tasks.length; k++) {
        const tabs = await p.locator('.px-tab').count();
        if (tabs < 2) fail.push(`Day ${day} task ${k + 1}: the desk has no documents`);
        for (let i = tabs - 1; i >= 0; i--) await p.locator('.px-tab').nth(i).click();
        const bar = await p.evaluate(() => document.querySelector('.player-bar').getBoundingClientRect().bottom);
        if (bar > vp.height) fail.push(`${vp.width}×${vp.height} Day ${day} lab task ${k + 1}: the Previous / Next bar is below the window`);
        // skip to the next task's first step
        await p.evaluate(([d, n]) => { for (let i = 0; i < n; i++) window.CSPractice.next(`d${d}-sim`); }, [day, tasks[k]]);
        if (k < tasks.length - 1) await p.waitForSelector('.px-desk');
      }
      await p.click('.nav button:has-text("Dashboard")');
      await p.waitForSelector('.day-card');
    }
    await p.close();
  }
  // a phone: no sideways scroll
  {
    const p = await open({ width: 390, height: 844 }, 'Phone');
    await p.evaluate(() => window.MTDigests.open(window.MT_DIGESTS[0].slug, 1));
    await p.waitForSelector('.dg-frame');
    const w = await p.evaluate(() => [document.documentElement.scrollWidth, window.innerWidth]);
    if (w[0] > w[1] + 1) fail.push(`phone: the Case Digest Library scrolls sideways (${w[0]} > ${w[1]})`);
    await p.close();
  }
  await browser.close();
  if (errors.length) fail.push('page errors: ' + errors.join(' | '));
  if (fail.length) { console.error(fail.join('\n')); process.exit(1); }
  console.log('OK: the Case Digest Library and the Practice Lab case desk work and fit on one screen.');
})().catch((e) => { console.error(e); process.exit(1); });
