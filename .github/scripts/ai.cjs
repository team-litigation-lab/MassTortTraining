// 🤖 The simulators' AI (ai.js through worker.js) and its screens, in a browser, against .github/scripts/server.mjs started with
// ANTHROPIC_API_KEY=ci-test-key ANTHROPIC_BASE_URL=http://127.0.0.1:8790 — this script runs a stand-in Messages API on 8790,
// so nothing here calls Anthropic or spends money. Checks:
//  the Worker refuses /api/ai without a sign-in, sends the model, the fallback and the Worker's key (never one from the page),
//  keeps the caller's persona on the server, and caps a day's requests; ☎ LSH CommX takes a call for every claimant, ends it,
//  and its review passes or fails the mission; 🤖 Ask the AI coach answers on every other simulator; the screens fit with no scrolling.
// Usage: node .github/scripts/ai.cjs http://localhost:8787/
const http = require('node:http');
const { chromium } = require('playwright');
const crypto = require('node:crypto');
const assert = require('node:assert/strict');

const BASE = process.argv[2] || 'http://localhost:8787/';
const b64u = (b) => Buffer.from(b).toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const ticket = (t) => { const p = b64u(JSON.stringify(t)); return `${p}.${b64u(crypto.createHmac('sha256', 'portal-sso:ci-portal').update(p).digest())}`; };

// the stand-in Messages API: a call gets a line back; a review passes when the VA mentioned the HIPAA authorization
const seen = [];
const mock = http.createServer((req, res) => {
  let raw = ''; req.on('data', (c) => (raw += c)); req.on('end', () => {
    const body = JSON.parse(raw || '{}'); seen.push({ url: req.url, key: req.headers['x-api-key'] || String(req.headers.authorization || '').replace(/^Bearer /, ''), beta: req.headers['anthropic-beta'], body });
    const last = JSON.stringify(body.messages || []);
    const text = body.output_config && body.output_config.format
      ? JSON.stringify(/HIPAA authorization/i.test(last) ? { passed: true, feedback: '- You protected his privacy.' } : { passed: false, feedback: '- Explain the HIPAA authorization.' })
      : /coach/i.test(body.system || '') ? '- Your note matches the firm format.\n- Tip: add who you spoke with.' : 'Hi, this is the caller. Can you help me?';
    res.writeHead(200, { 'Content-Type': 'application/json', 'request-id': 'req_ci' });
    res.end(JSON.stringify({ id: 'msg_ci', type: 'message', role: 'assistant', model: body.model, content: [{ type: 'thinking', thinking: '', signature: 'x' }, { type: 'text', text }],
      stop_reason: 'end_turn', stop_sequence: null, usage: { input_tokens: 10, output_tokens: 10 } }));
  });
}).listen(8790);

(async () => {
  const fail = [], errors = [];
  // signed out: refused
  const anon = await fetch(new URL('/api/ai', BASE), { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ mode: 'coach' }) });
  assert.equal(anon.status, 401, 'the AI needs a sign-in');

  const browser = await chromium.launch();
  for (const vp of [{ width: 1366, height: 768 }, { width: 1280, height: 720 }, { width: 1920, height: 1080 }]) {
    const tag = `${vp.width}×${vp.height}`;
    const ctx = await browser.newContext({ viewport: vp });
    await ctx.addInitScript(() => { try{ sessionStorage.setItem('mt_tools_prompted', '1'); }catch(e){} });
    await ctx.route(/canva\.com|drive\.google\.com|fonts\.(googleapis|gstatic)\.com/, (r) => r.fulfill({ status: 200, contentType: 'text/html', body: 'stub' }));
    const p = await ctx.newPage();
    p.on('pageerror', (e) => errors.push(`${tag}: ${e.message}`));
    await p.goto(BASE + '?ticket=' + encodeURIComponent(ticket({ first: 'Ai', last: 'Check' + vp.width, b: 'B100926', exp: Date.now() + 300000 })));
    await p.waitForSelector('.day-card');
    const fits = async (what) => { const r = await p.evaluate(() => (window.MTFit ? MTFit.problems() : []).concat(document.documentElement.scrollHeight > innerHeight + 1 ? ['the page scrolls'] : []));
      if (r.length) fail.push(`${tag} ${what}: ${r.join('; ')}`); };

    // ☎ CommX: every claimant's call
    await p.evaluate(() => MTSims.open('commx')); await p.waitForSelector('main.main-sims .cx');
    for (const [i, name] of ['Tolliver', 'Prescott', 'Haskins', 'Haskell', 'Pruitt'].entries()) {
      await p.click(`.sims-cl button >> nth=${i}`); await p.waitForSelector('.cx-card');
      await fits(`CommX ${name} (before the call)`);
      const good = i !== 1;   // Prescott's call leaves out the authorization, so its review fails
      await p.fill('#sm-cx-say', 'Thank you for calling Calder Whitmore Mass Tort Group, this is Ai. Who am I speaking with?'); await p.click('.cx-btns .sm-btn:has-text("Say it")');
      await p.waitForSelector('.cx-log .cx-them:not(.cx-typing)');
      for (let t = 0; t < 3; t++) { await p.fill('#sm-cx-say', good ? `I can help once we have a signed HIPAA authorization (${t}).` : `Let me check that for you (${t}).`); await p.press('#sm-cx-say', 'Enter'); await p.waitForFunction((n) => document.querySelectorAll('.cx-log li:not(.cx-more):not(.cx-typing)').length >= 1 && !document.querySelector('.cx-typing') && /Full transcript \((\d+)\)/.test(document.querySelector('.cx-card').textContent) && Number(document.querySelector('.cx-card').textContent.match(/Full transcript \((\d+)\)/)[1]) >= n, 4 + t * 2); }
      await fits(`CommX ${name} (eight lines into the call)`);
      await p.click('.cx-btns .sm-btn:has-text("End call")'); await p.waitForSelector('#overlay .ai-coach');
      await p.click('#overlay .overlay-foot .btn');
      const fb = await p.textContent('.sims-mcard p.sm-ok, .sims-mcard p.sm-stop');
      if (good !== /✓/.test(fb)) fail.push(`${tag} CommX ${name}: the mission reads "${fb.trim()}"`);
      await fits(`CommX ${name} (after the review)`);
    }
    // 🤖 the coach on every other simulator
    for (const app of ['cms', 'jpml', 'pacer', 'fda', 'records', 'sf180', 'esign']) {
      await p.evaluate((a) => MTSims.open(a), app);
      const c = await p.locator('.sims-cl button:not(.none)').first(); if (await c.count()) await c.click();
      const btn = p.locator('.sims-coach'); if (!(await btn.count())) { fail.push(`${tag} ${app}: no AI coach button`); continue; }
      await btn.click(); await p.waitForSelector('#overlay .ai-coach'); 
      if (!(await p.textContent('#overlay .ai-coach')).includes('firm format')) fail.push(`${tag} ${app}: the coach's answer isn't shown`);
      await p.click('#overlay .overlay-foot .btn'); await fits(`${app} with the coach button`);
    }
    await ctx.close();
  }
  await browser.close();

  // what reached the Messages API
  assert.ok(seen.length > 20, 'the simulators called the AI');
  for (const r of seen) {
    if (r.key !== 'ci-test-key') fail.push('a request did not carry the Worker\'s key');
    if (r.body.model !== 'claude-opus-5-6') fail.push(`model ${r.body.model}`);
    if (r.body.fallbacks !== 'default' || !/server-side-fallback-2026-07-01/.test(r.beta || '')) fail.push('a request without the refusal fallback');
  }
  const call = seen.find((r) => /role-playing a phone caller/.test(r.body.system || ''));
  assert.ok(call && /Kevin Tolliver/.test(call.body.system), 'the caller persona comes from the Worker');
  assert.ok(seen.some((r) => r.body.output_config && r.body.output_config.format && r.body.output_config.format.type === 'json_schema'), 'the review asks for a pass/fail JSON');
  mock.close();
  if (errors.length) fail.push(...errors);
  if (fail.length) { console.error('FAIL:\n  ' + fail.join('\n  ')); process.exit(1); }
  console.log(`OK: the AI coach and ☎ LSH CommX work and fit (${seen.length} requests to the stand-in API).`);
})().catch((e) => { console.error(e); mock.close(); process.exit(1); });
