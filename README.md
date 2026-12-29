# LSH Mass Tort Track

Mass Tort Training (5 days) runs on the standard LSH course engine, in the same format as the Business Law, Real Estate Law, Family Law, CM and EA / PA courses:
- the Elite dashboard, restyled to the **LSH Nexus** design standard (`css/lsh-nexus.css`, visual layer only: navy `#1A2238`, gold `#E8B84B → #D49A2A`, Plus Jakarta Sans, Merriweather hero titles);
- big and bold type (`css/mt-bold.css`, and the bolder weights at the end of `css/lsh-nexus.css`: body text 700, titles and buttons 900), with League Spartan as the lesson font;
- **one screen, no scrolling**: every panel's content is fitted to its panel, and a long work document is paged instead of scrolled (`js/mt-fit.js`, `css/mt-fit.css`);
- the standard EA PA Scorecard and Admin shell;
- standard routing: trainees sign in once on the LSH Training Portal and open the course from there.

Inside the course, a trainee goes from the Day cards to the day's **Before you start** objectives page, then through the day's steps one at a time: each slide of the deck, the Practice Lab, the Knowledge Check and the Handouts. The course also has Presenter view with speaker's notes, the 🏅 Scorecard and the Admin batch scorecard.

| Day | Title | Slides | Practice Lab (litigation) |
|---|---|---|---|
| 1 | Mass Tort Foundations, Case Types and Funding | 71 | The Tolliver File (Camp Lejeune) |
| 2 | Mass Tort Characteristics, Documents That Matter, the Plaintiff Fact Sheet, Bellwether Trials and MDL | 75 | The Prescott File (Hair Relaxer MDL) |
| 3 | Mass Tort Case Structure, Progression and Court Proceedings | 70 | The Haskins File (Philips CPAP MDL) |
| 4 | Resolution, CMO40, Finance and Costing | 71 | The Haskell File (Roundup MDL) |
| 5 | Cases Involving Death, Lost Cases, Appeals and Sample Mass Torts | 81 | The Pruitt File (Paragard MDL) |

The closing "Thank you" slides are left out of the day decks: each day goes on to its Practice Lab and Knowledge Check.

- **The CM course's layout** (`js/mt-cm-nav.js`, `css/mt-cm-nav.css`): the top bar reads 📚 Dashboard · 🧪 Practice · 🧰 Tools ▾ · 📚 Guides ▾ · 🏅 Scorecard, as on the CM course. 🧰 Tools ▾ holds Know Your Tools, each 🖥 simulator and All simulators; 📚 Guides ▾ holds the Case Digests and the LSH Atlas. (Training Expectations and Company Policies live only on the Legal VA Foundational Track, not in this course.) 🧪 Practice is one page for the week's practice, by day: each day's five Practice Lab activities, its Knowledge Check and its claimant's simulator missions, each card with OPEN → (paged so it never scrolls). Once per sign-in, the dashboard asks the trainee to 🔔 open their tools (the day's simulators). Tested by `.github/scripts/practice.cjs`.
- **🖥 LSH Simulators and the AI** (`js/mt-sims.js`, `ai.js`): eight training replicas of the apps a legal VA uses, 47 missions grouped by claimant. The 🤖 Ask the AI coach button reviews a trainee's work on any mission (their answers and what they have typed on the simulator's screen), and ☎ LSH CommX is a live phone call with each day's caller (the son, the client, the daughter, the executor), played by Claude and graded at the end of the call. The AI runs only in the Worker (`POST /api/ai`, signed-in users, 150 requests a person a day); the personas and grading rubrics live in `ai.js`. Model `claude-opus-5-6` (it needs 30-day data retention on the Anthropic account), with the server-side refusal fallback on. Without `ANTHROPIC_API_KEY` the rest of the course works and the AI buttons say it isn't switched on.
- **🧰 Know Your Tools:** under 🧰 Tools ▾ in the top navigation (and the dashboard's Know Your Tools card), not a step of a day's deck: every tool the legal assistant uses, with a link to each. The list is `TOOLS` in `tools/build_platform.py` (written to `LN_COURSE.tools`).
- **📚 Case Digests:** its own tab, and a separate card on the dashboard (beside 🧰 Know Your Tools) with a dropdown of all 20 case digests, grouped by kind. Picking one opens the Case Digest Library on one screen: the case's facts and its sections on the left, the digest's slides on the right (← → keys, the arrows, or a click on either half of the slide). Each trainee's furthest slide per digest is saved, so ✓ marks follow them. Slides: `digests/<slug>/NN.webp`; facts: `content/digests.json`.
- **🗂 Practice Lab, the case desk:** each day is a full shift on one claimant file at the fictional Calder Whitmore Mass Tort Group in Houston, supervised by Atty. Renata Calder. The left side is the claimant's file in the CMS with the task brief and the work documents in tabs (emails, call transcripts, CMS records, medical and pharmacy records, orders, logs); the right side is the task, with a shift clock. Tasks mix decisions, select-all, ordering, typed CMS entries / file names / email subjects (checked against the firm's conventions), date and deadline math, and calls where a claimant, provider or the attorney speaks to you. Five tasks of about 10 minutes, scored out of 100.
- **Knowledge Check:** each day has 20 questions, with feedback on every answer, scored out of 100. The pass mark is 80 on every graded piece.
- **💾 Runs in progress:** a Practice Lab or Knowledge Check in progress is kept in the trainee's browser after every answer and keystroke (`localStorage` `mt-px-run:<trainee id>:<module id>`, `js/cs-practice.js`), so a reload, a dropped connection or an expired sign-in comes back to the same step with the answers so far. It is cleared when the run finishes and its score is saved to `progress:<id>`. It is kept on that device only.
- **Legal review:** the slides have not been corrected; every day's `updates` is empty. Where a slide is wrong or outdated, the Practice Lab and Knowledge Check test the current rule. Slides flagged for correction: Day 1 slides 26, 43, 52; Day 2 slides 6, 26, 37, 68, 71–72; Day 3 slides 40–42; Day 4 slides 28–37, 64–66; Day 5 slides 20, 49, 53, 64, 72, 74.

## Edit content
Each day lives in `content/dayN.json` (slides, sections, `learningOutcomes`, `updates`, `practiceLab`, `knowledgeCheck`, `takeaways`). A Practice Lab task is `mc`, `multi`, `order`, `fields` (typed answers, each with a `re` rule and a model `answer`) or `number` (`answer`, `tol`, `unit`); any task can carry `who` + `line` (someone speaking to the trainee). After any edit, rebuild:

    python3 scripts/build_course.py        # validates every day (counts, answer indexes, slide refs, each typed answer against its own rule)
    python3 tools/build_platform.py        # writes decks/mt-dayN, handouts, js/cs-course.js, js/mt-practice.js, js/mt-digests-data.js, js/cs-decks.js

Use `--no-images` to skip re-encoding the slide images and the PDF handouts when only text changed. To add a case digest, put its slides in `digests/<slug>/01.webp …` (1280×720) and its facts in `content/digests.json`, then rebuild.

## Hosting
- **Worker:** the Cloudflare Worker is `masstorttraining` (`wrangler.json`). Workers Builds deploys every push to `main`.
- **Storage:** the shared `LSH_KV` namespace, under the `mt:` prefix.
- **Portal tickets:** only tickets for the Portal topic `MASS TORT` are accepted.
- **Secrets on the Worker:** `MASTER_ADMIN_PASSWORD`, `PORTAL_SSO_SECRET` (the same value the Training Portal signs its tickets with), and `ANTHROPIC_API_KEY` (the simulators' AI). The Worker bundles the Anthropic SDK from `package.json`, so the build installs it first (`npm ci`).
- **The Portal side:** the Training Portal needs this course in its LSH Academy Index (topic `MASS TORT`, id `mt`, prefix `mt:`), pointing at the Worker's address.

## Checks
`.github/workflows/checks.yml` runs the site check, the SSO rules, a Worker dry-run build and the browser smoke, fit, load-fail (a failed read never saves over a trainee's record), contrast, library (Case Digests and the case desk), practice (the CM layout), no-scroll, ai (the AI coach and CommX, against a stand-in Messages API) and crawl (what the crawlers found stays fixed) tests. To run them locally, start a fresh server for each run (it keeps trainee records in memory):

    MASTER_ADMIN_PASSWORD=ci-admin PORTAL_SSO_SECRET=ci-portal node .github/scripts/server.mjs 8787 &
    node .github/scripts/smoke.cjs http://localhost:8787/

## 🧑‍💼 Staff edition (self-paced)

LSH staff take this same course from its Staff card on the LSH Training Portal: same site, nothing a trainer runs. The Portal's ticket names the topic `STAFF MASS TORT`; `worker.js` (`editionEnv`) then keeps their records under `mtstaff:`, apart from the trainees', and `js/lsh-staff.js` opens every video, hides rankings, Batch Sheet, Presenter view and trainer feedback, and says staff / admin instead of trainee / trainer. Nothing changes for trainees and trainers. Checked by `.github/scripts/staff-records.mjs` and `staff-walk.cjs`.
