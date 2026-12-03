# LSH Business Law Track

Business Law Training (5 days) runs on the standard LSH course engine, in the same format as the Real Estate Law, Family Law, CM and EA / PA courses:
- the Elite dashboard design;
- big and bold type (`css/bl-bold.css`);
- the standard EA PA Scorecard and Admin shell;
- standard routing: trainees sign in once on the LSH Training Portal and open the course from there.

Inside the course, a trainee goes from the Day cards to the day's **Before you start** objectives page, then through the day's steps one at a time. Each slide of the deck is a step, followed by the Practice Lab, the Knowledge Check and the Handouts. The course also has Presenter view with speaker's notes, the 🏅 Scorecard and the Admin batch scorecard.

| Day | Title | Slides | Practice Lab |
|---|---|---|---|
| 1 | Business Law Foundations and Legal Assistant Responsibilities | 94 | The Thornquist File |
| 2 | Entity Formation, Governance & Intellectual Property | 108 | The Lindqvist File |
| 3 | Contracts, Transactions & Bankruptcy | 111 | The Takahara File |
| 4 | Business Litigation, Compliance & Mergers | 106 | The Valdivia File |
| 5 | Legal Tech, Case Management & Certification | 102 | The Halvorsen File |

- **Practice Lab:** each day has 5 activities on one client file at the fictional Ashford Business Law Group in Los Angeles, supervised by Atty. Victoria Ashford. Each activity takes about 10 minutes and mixes single-choice, select-all and ordering tasks. The lab is scored out of 100.
- **Knowledge Check:** each day has 20 questions, with feedback on every answer, scored out of 100. The pass mark is 80 on every graded piece.
- **Legal review:** the slides have not been corrected yet; every day's `updates` is empty. Where a slide is wrong or outdated, the Practice Lab and Knowledge Check test the current California or federal rule. To correct a slide in the deck, use the slide-correction steps below.

## Edit content
Each day lives in `content/dayN.json`, which holds:
- the slide text and sections;
- the objectives (`learningOutcomes`);
- the legal `updates`;
- `practiceLab` and `knowledgeCheck`.

After any edit, rebuild:

    python3 scripts/build_course.py        # validates every day (counts, answer indexes, slide references, archived originals)
    python3 tools/build_platform.py        # writes decks/bl-dayN, handouts, js/cs-course.js, js/bl-practice.js, js/cs-decks.js

Use `--no-images` to skip re-encoding the slide images and the PDF handouts when only text changed.

## Slide corrections
- **Corrections:** `content/slide_revisions/dayN.json`. Each entry is a set of text patches drawn over the original slide.
- **Originals:** `assets/slides/original/dayN/K.webp` is the untouched copy of each corrected slide (never edited). Re-rendering creates it.
- **Re-render:** `python3 tools/revise_slides.py [N:K ...]`. This needs Node with Playwright, plus Pillow. Then add the change to the day's `updates` and run `tools/build_platform.py`.

## Hosting
- **Worker:** the Cloudflare Worker is `businesslawtraining` (`wrangler.json`). Workers Builds deploys every push to `main`.
- **Storage:** the shared `LSH_KV` namespace, under the `bl:` prefix.
- **Portal tickets:** only tickets for the Portal topic `BUSINESS LAW` are accepted.
- **Secrets on the Worker:** `MASTER_ADMIN_PASSWORD`, and `PORTAL_SSO_SECRET` (the same value the Training Portal signs its tickets with).
- **The Portal side:** the Training Portal needs this course in its LSH Academy Index, pointing at the Worker's address.

## Checks
`.github/workflows/checks.yml` runs the site check, the SSO rules, a Worker dry-run build and the browser smoke, fit and contrast tests. To run them locally, start a fresh server for each run (it keeps trainee records in memory):

    MASTER_ADMIN_PASSWORD=ci-admin PORTAL_SSO_SECRET=ci-portal node .github/scripts/server.mjs 8787 &
    node .github/scripts/smoke.cjs http://localhost:8787/
