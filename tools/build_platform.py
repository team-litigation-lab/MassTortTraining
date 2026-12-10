#!/usr/bin/env python3
"""Build the course for the LSH platform engine from content/dayN.json.

content/dayN.json is the one place each day is written (slides, sections, objectives, legal updates,
Practice Lab, Knowledge Check). This script writes what the site loads:

  decks/mt-dayN/NN.webp, text.json, notes.json, deck.json   the lesson deck (1280x720, from assets/slides/dayN,
                                                            which already carry the legal-review corrections)
  handouts/mt-dayN.pdf                                      the full deck as a PDF handout
  js/cs-course.js                                           days, objectives, topics and modules (LN_COURSE)
  js/mt-practice.js                                         each day's Practice Lab (the case desk) and Knowledge Check (CS_PRACTICE)
  js/mt-digests-data.js                                     the Case Digest Library (MT_DIGESTS), from content/digests.json

then runs decks/build_decks.py (js/cs-decks.js).

Usage: python3 tools/build_platform.py [--no-images]
"""
import json, pathlib, re, subprocess, sys
from PIL import Image

ROOT = pathlib.Path(__file__).resolve().parent.parent
NO_IMAGES = "--no-images" in sys.argv

COURSE = {
    "title": "Mass Tort Training",
    "track": "Mass Tort Track",
    "headline": "Mass Tort Professional Training Workshop",
    "role": "Mass Tort Legal Assistant",
    "strapline": "Five days on live claimant files: the lesson deck, a case-desk Practice Lab and a Knowledge Check each day.",
    # 📋 the dashboard's Training Expectations and Company Policies card: how the course runs and the firm rules every
    # Practice Lab holds you to (the Calder Whitmore playbook in Day 1's lab)
    "expectations": {
        "title": "Setting of Training Expectations and Company Policies",
        "groups": [
            {"h": "How each day runs", "icon": "📅", "items": [
                "Read the day's objectives, then work through the lesson deck slide by slide.",
                "Work the Practice Lab: a full shift on one claimant file at the case desk.",
                "Take the Knowledge Check: 20 questions with feedback on every answer.",
                "Keep the day's handouts for reference."]},
            {"h": "How you are scored", "icon": "🏅", "items": [
                "Every Practice Lab and Knowledge Check is scored out of 100.",
                "The pass mark is 80% on every graded piece.",
                "A day is complete once every module is done; your Scorecard shows each day's result.",
                "Progress saves to your account: sign in through the LSH Training Portal."]},
            {"h": "Firm policies on every file", "icon": "⚖️", "items": [
                "Never give legal advice, predict an outcome or a dollar amount, or tell anyone they qualify. Only the attorney decides.",
                "Share PHI only with the claimant and people named in a valid, signed authorization. Family members are not automatically authorized.",
                "If it is not logged in the CMS, it did not happen: log every call, email and document the same day.",
                "Use the firm's conventions exactly: file names, email subjects, Notes and Tasks entries."]},
            {"h": "Escalate, never close", "icon": "📣", "items": [
                "Any NOT MET, UNKNOWN or flagged item goes to the attorney.",
                "A legal assistant never closes a lead or turns a caller away.",
                "Never sign, file or send anything without the attorney's approval.",
                "Send records only through secure channels."]},
        ],
    },
}
# The Day card's short theme and icon, per day (filled from each day's deck).
THEME = {
    1: (None, "🏭"),
    2: (None, "🧾"),
    3: (None, "🔎"),
    4: (None, "⚖️"),
    5: (None, "🤝"),
}
FIRM = "Calder Whitmore Mass Tort Group"
ATTY = "Atty. Renata Calder"
LITIGATION = {1: "Camp Lejeune", 2: "Hair Relaxer MDL", 3: "Philips CPAP MDL", 4: "Roundup MDL", 5: "Paragard MDL"}
TODAY = {1: "Mon, Dec 7, 2026", 2: "Tue, Dec 8, 2026", 3: "Wed, Dec 9, 2026", 4: "Thu, Dec 10, 2026", 5: "Fri, Dec 11, 2026"}


def deck_title(n):
    return f"Mass Tort Training · Day {n}"


def load_days():
    days = []
    for f in sorted((ROOT / "content").glob("day*.json"), key=lambda p: int(p.stem[3:])):
        days.append(json.loads(f.read_text(encoding="utf-8")))
    return days


def notes_for(d, s, sec):
    """The presenter's speaker note for a slide: what to say, from the slide's own text."""
    text = s["text"].strip()
    if s["n"] == 1:
        return f"Welcome to Day {d['day']} of the Mass Tort training: {d['title']}. {d['subtitle']}"
    lead = f"{sec}: " if sec and sec.lower() not in s["title"].lower() else ""
    return f"{lead}{text}"


def write_deck(d):
    n = d["day"]
    deck = f"mt-day{n}"
    out = ROOT / "decks" / deck
    out.mkdir(parents=True, exist_ok=True)
    slides = d["slides"]
    if not NO_IMAGES:
        for old in out.glob("*.webp"):
            old.unlink()
        for s in slides:
            im = Image.open(ROOT / f"assets/slides/day{n}/{s['n']}.webp").convert("RGB").resize((1280, 720), Image.LANCZOS)
            im.save(out / f"{s['n']:02d}.webp", "WEBP", quality=86, method=6)
    sec_of = lambda k: next((x["title"] for x in d["sections"] if x["start"] <= k <= x["end"]), "")
    texts = [f"{s['title']}\n{s['text']}" for s in slides]
    notes = [notes_for(d, s, sec_of(s["n"])) for s in slides]
    spec = {
        "title": deck_title(n),
        "sections": [[x["start"], x["end"], x["title"]] for x in d["sections"]],
        "sources": [{"src": deck, "n": s["n"]} for s in slides],
        "titles": [s["title"] for s in slides],
        "handouts": {deck: f"/handouts/{deck}.pdf"},
        "updates": slide_updates(d),
    }
    for k, u in spec["updates"].items():   # the presenter sees the change in the speaker's notes too
        notes[int(k) - 1] += f" [Updated {REVIEWED}: {u['title']}. {u['text']}]"
    (out / "text.json").write_text(json.dumps(texts, ensure_ascii=False, indent=1), encoding="utf-8")
    (out / "notes.json").write_text(json.dumps(notes, ensure_ascii=False, indent=1), encoding="utf-8")
    (out / "deck.json").write_text(json.dumps(spec, ensure_ascii=False, indent=1), encoding="utf-8")
    if not NO_IMAGES:
        pages = [Image.open(ROOT / f"assets/slides/day{n}/{s['n']}.webp").convert("RGB").resize((1280, 720), Image.LANCZOS) for s in slides]
        (ROOT / "handouts").mkdir(exist_ok=True)
        pages[0].save(ROOT / f"handouts/{deck}.pdf", "PDF", save_all=True, append_images=pages[1:], resolution=96, quality=72)
    return deck


# ---------- practice: the Practice Lab and the Knowledge Check, as CS_PRACTICE sims ----------
LETTERS = "ABCDEFGH"


def choice_step(q, options, answer, explanation, who=None, line=None):
    step = {"t": "choice", "q": q, "options": []}
    if who and line:
        step["who"], step["line"] = who, line
    for i, o in enumerate(options):
        if i == answer:
            step["options"].append({"a": o, "ok": True, "fb": "Right. " + explanation})
        else:
            step["options"].append({"a": o, "fb": "Not quite. " + explanation})
    return step


def multi_step(t):
    """A select-all task, as one choice between sets of the options: the right set and three near misses."""
    opts, right = t["options"], sorted(t["answer"])
    allidx = list(range(len(opts)))
    wrong_out = [i for i in allidx if i not in right]
    cands = []
    for drop in right:                      # the right set missing one
        s = [i for i in right if i != drop]
        if s: cands.append(s)
    for add in wrong_out:                   # the right set plus a wrong one
        cands.append(sorted(right + [add]))
    if wrong_out and len(right) > 1:        # swap one
        cands.append(sorted([i for i in right if i != right[0]] + [wrong_out[0]]))
    if len(allidx) != len(right):
        cands.append(allidx)
    seen, picks = set(), []
    for c in cands:
        k = tuple(c)
        if k != tuple(right) and k not in seen:
            seen.add(k); picks.append(c)
    picks = picks[:3]
    sets = picks + [right]
    # a fixed, varied position for the right set
    pos = (sum(right) + len(opts)) % len(sets)
    sets.remove(right); sets.insert(pos, right)
    label = lambda s: " + ".join(opts[i] for i in s)
    return choice_step(t["prompt"] + " (Choose the option that lists all of them.)", [label(s) for s in sets], pos, t["explanation"], t.get("who"), t.get("line"))


def task_step(t):
    """One Practice Lab task as a case-desk step: mc / multi (a choice), order, fields (typed CMS entries, file names,
    subject lines), number (date math, counts, amounts). who + line: someone speaking to you (a call, a client, the attorney)."""
    who = {"who": t["who"], "line": t["line"]} if t.get("who") and t.get("line") else {}
    if t["type"] == "order":
        return dict({"t": "order", "q": t["prompt"], "items": t["items"], "fb": t.get("explanation", "")}, **who)
    if t["type"] == "multi":
        return multi_step(t)
    if t["type"] == "fields":
        return dict({"t": "fields", "q": t["prompt"], "fields": [{"label": f["label"], "re": f["re"], "answer": f["answer"]} for f in t["fields"]],
                     "fb": t.get("explanation", "")}, **who)
    if t["type"] == "number":
        return dict({"t": "number", "q": t["prompt"], "answer": t["answer"], "tol": t.get("tol", 0), "unit": t.get("unit", ""),
                     "fb": t.get("explanation", "")}, **who)
    return choice_step(t["prompt"], t["options"], t["answer"], t["explanation"], t.get("who"), t.get("line"))


def exhibit_lines(ex):
    out = []
    for e in ex:
        out.append(f"📎 {e['label']}")
        out += [ln for ln in e["content"].splitlines() if ln.strip()]
    return out


def practice_for(d):
    n, lab = d["day"], d["practiceLab"]
    cf = lab["caseFile"]
    sim = {
        "title": lab["title"],
        "intro": f"You are at the case desk for your shift, {TODAY.get(n, '')}. {cf['summary']} Your role: {lab['role']}. {ATTY} supervises the file and makes every legal call.",
        "desk": True,
        "scenarios": [],
    }
    clock = ["9:00 a.m.", "10:15 a.m.", "11:30 a.m.", "1:30 p.m.", "3:00 p.m."]
    for k, a in enumerate(lab["activities"]):
        sim["scenarios"].append({
            "title": a["title"],
            "brief": [a["brief"]],
            "exhibits": [{"label": e["label"], "content": e["content"]} for e in a.get("exhibits", [])],
            "desk": {"client": cf["client"].split(",")[0], "matter": LITIGATION.get(n, lab["title"].replace("Practice Lab: ", "")), "today": TODAY.get(n, "")},
            "clock": f"{TODAY.get(n, '')} · {clock[k % len(clock)]}",
            "steps": [task_step(t) for t in a["tasks"]],
        })
    check = {
        "title": f"Day {n} Knowledge Check",
        "intro": f"Twenty questions on Day {n}: {d['title']}. Each answer gets feedback before the next question. Pass mark: 80.",
        "scenarios": [{
            "title": f"Day {n} · {d['title']}",
            "brief": [f"Answer each question as you would on a live mass tort docket at {FIRM}."],
            "steps": [choice_step(q["q"], q["options"], q["answer"], q["explanation"]) for q in d["knowledgeCheck"]],
        }],
    }
    return {f"mt{n}-sim": sim, f"mt{n}-check": check}


REVIEWED = "December 3, 2026"
KIND = {"Outdated": "Rule updated", "Slide error": "Error corrected", "Clarification": "Context added"}


def slide_updates(d):
    """Each revised slide's legal update, shown on the slide itself in the deck (Updated badge)."""
    out = {}
    for u in d.get("updates", []):
        for n in u["slides"]:
            out.setdefault(str(n), {"kind": KIND.get(u["kind"], u["kind"]), "title": u["title"], "text": u["text"], "reviewed": REVIEWED,
                                    "sources": [{"t": x["label"], "u": x["url"]} for x in u.get("sources", []) if str(x.get("url", "")).startswith("https://")]})
    return out


def updates_guide(d):
    secs = [{"h": "Reviewed against current law",
             "p": "These slides were checked against the law as of December 2026 and corrected in the original deck design (only the wording changed). The deck you study already shows the corrected slides. Re-check the sources before each new cohort."}]
    kind = {"Outdated": "Rule updated", "Slide error": "Error corrected", "Clarification": "Context added"}
    for u in d.get("updates", []):
        sl = ", ".join(str(x) for x in u["slides"])
        g = {"h": f"{kind.get(u['kind'], u['kind'])} · {u['title']}", "p": f"Slide{'s' if len(u['slides']) > 1 else ''} {sl}. {u['text']}"}
        links = [{"t": x["label"], "u": x["url"]} for x in u.get("sources", []) if str(x.get("url", "")).startswith("https://")]
        if links: g["links"] = links
        secs.append(g)
    return secs


def objective(o):
    """ "You will be able to explain X." -> "Explain X" (the page already says "you'll be able to")."""
    o = re.sub(r"^(you will be able to|be able to)\s+", "", o.strip(), flags=re.I).rstrip(".")
    return o[:1].upper() + o[1:]


# 🧰 Know Your Tools: its own tab in the top navigation; the dashboard's Know Your Tools card opens it.
TOOLS = [
    {"icon": "🗂", "name": "The CMS (claimant case management system)",
     "what": "The firm's file of record for every claimant: the intake, the status and stage, the Notes and Tasks tabs, the Documents and Medical Records tabs, deadlines and the communications log.",
     "how": "Every day. Each Practice Lab puts you at the case desk with a Calder Whitmore claimant file open in the CMS. Log every call, email and document the same day."},
    {"icon": "⚖️", "name": "JPML: the Judicial Panel on Multidistrict Litigation",
     "what": "The panel that creates and assigns MDLs. Its site lists the pending MDLs, their judges and the transferee courts.",
     "how": "Days 1 to 5. Look up a litigation's MDL number, judge and court before you work a new docket.",
     "link": "https://www.jpml.uscourts.gov/"},
    {"icon": "🏛", "name": "PACER (federal court records)",
     "what": "Federal court dockets and filings, including each MDL's case management orders, pretrial orders and deadlines.",
     "how": "Days 2 to 5. Pull the current CMO or PFS order for the attorney; never file without her approval.",
     "link": "https://pacer.uscourts.gov/"},
    {"icon": "💊", "name": "FDA recalls and safety alerts",
     "what": "Recalls, market withdrawals and safety communications for drugs and devices: the starting point for researching a new tort.",
     "how": "Day 1 and Day 3. Confirm a recall's date and the products and lot or model numbers it covers.",
     "link": "https://www.fda.gov/safety/recalls-market-withdrawals-safety-alerts"},
    {"icon": "🩺", "name": "Medical record retrieval (HIPAA authorizations)",
     "what": "Requests for medical, pharmacy and billing records under a signed, valid HIPAA authorization, tracked in a records-request log.",
     "how": "Days 1 to 5. Check the authorization is signed, dated and unexpired before every request; send PHI only through secure channels.",
     "link": "https://www.hhs.gov/hipaa/for-professionals/privacy/guidance/access/index.html"},
    {"icon": "🎖", "name": "National Archives: veterans' service records",
     "what": "How a veteran or next of kin requests military service records such as the DD-214, used to prove presence on a base.",
     "how": "Day 1 (Camp Lejeune). Help the claimant request the DD-214 when it is missing from the file.",
     "link": "https://www.archives.gov/veterans/military-service-records"},
    {"icon": "✍", "name": "E-signature platform",
     "what": "Sends the retainer, HIPAA authorizations, fact sheet verifications and releases for electronic signature, with an audit trail.",
     "how": "Days 1 to 5. Prepare envelopes for attorney review; never sign or send without approval."},
]


def course_day(d, deck):
    n = d["day"]
    theme, icon = THEME.get(n, (None, "📘"))
    theme = theme or d.get("theme") or d["title"]
    mods = [
        {"id": f"d{n}-deck", "kind": "slides", "deck": deck, "title": deck_title(n), "slides": len(d["slides"])},
    ]
    mods += [
        {"id": f"d{n}-sim", "kind": "practice", "sim": f"mt{n}-sim", "title": d["practiceLab"]["title"], "label": "Practice Lab",
         "note": f"A full shift at the case desk on one claimant file at {FIRM}: five tasks of about 10 minutes each, scored out of 100."},
        {"id": f"d{n}-check", "kind": "practice", "sim": f"mt{n}-check", "title": "Knowledge Check", "label": "Knowledge Check",
         "note": "Twenty questions on today's lesson, scored out of 100, with feedback on every answer."},
        {"id": f"d{n}-handouts", "kind": "files", "title": "Handouts", "label": "Handouts",
         "note": "The full deck, to keep and read after the session.",
         "items": [{"title": deck_title(n), "link": f"/handouts/{deck}.pdf"}]},
    ]
    return {
        "day": n, "title": d["title"], "theme": theme, "icon": icon,
        "objectives": [objective(o) for o in d["learningOutcomes"]],
        "topics": [{"h": x["title"]} for x in d["sections"] if x["title"].strip().lower() not in ("overview", "wrap-up", "wrap up")],
        "modules": mods,
    }


HEAD = """/* ============================================================
   \U0001f4da The Mass Tort course, in the CM course's format:
   the dashboard's Day cards → a day's Objectives page (what the trainee
   will be able to do, and the day's outline) → the day's steps, one at a
   time: the Training Agenda, then each module, then Day complete.

   GENERATED by tools/build_platform.py from content/dayN.json. Edit the
   content there and rebuild; don't edit this file by hand.

   day        — the day's number. Progress is saved against it (the trainee
                record's dayProgress[<day>], which the Portal reads), so never
                renumber a day.
   modules    — kind "slides" (the lesson deck, js/cs-decks.js), "guide"
                (the day's Legal Updates), "practice" (the Practice Lab and the
                Knowledge Check, js/mt-practice.js) and "files" (handouts).
   ============================================================ */
"""


def write_digests():
    """The Case Digest Library: content/digests.json (each case's facts) -> js/mt-digests-data.js. The slides are
    digests/<slug>/NN.webp, already 1280x720; the count is read from the folder. A case's "progress" is its latest
    status: {asof, phase, status, next, events: [{date, text, source, confidence}]}, newest first."""
    f = ROOT / "content/digests.json"
    if not f.exists():
        return
    out = []
    for g in json.loads(f.read_text(encoding="utf-8")):
        n = len(list((ROOT / "digests" / g["slug"]).glob("*.webp")))
        if not n:
            sys.exit(f"digests/{g['slug']}: no slides")
        secs = [x for x in g.get("sections", []) if 1 <= int(x["start"]) <= n]
        out.append({"slug": g["slug"], "name": g["name"], "category": g.get("category", "Other"), "icon": g.get("icon", "⚖️"),
                    "defendants": g.get("defendants", ""), "court": g.get("court", ""), "injuries": g.get("injuries", ""),
                    "summary": g.get("summary", ""), "slides": n, "sections": secs, "progress": g.get("progress")})
    out.sort(key=lambda g: g["name"].lower())
    (ROOT / "js/mt-digests-data.js").write_text(
        "/* GENERATED by tools/build_platform.py from content/digests.json. Do not edit by hand.\n"
        "   The Case Digest Library (js/mt-digests.js): each case's facts; the slides are digests/<slug>/NN.webp. */\n"
        "window.MT_DIGESTS = " + json.dumps(out, ensure_ascii=False, indent=1) + ";\n", encoding="utf-8")
    print(f"case digests: {len(out)} cases, {sum(g['slides'] for g in out)} slides")


def main():
    days = load_days()
    if not days:
        sys.exit("no content/day*.json")
    # 🧰 Know Your Tools is its own tab (index.html view "tools"), not a step of a day's deck
    course = dict(COURSE, days=[], tools={"note": "Every tool the mass tort legal assistant uses. Open each one now, and keep them to hand every day.", "items": TOOLS})
    practice = {}
    for d in days:
        deck = write_deck(d)
        course["days"].append(course_day(d, deck))
        practice.update(practice_for(d))
        print(f"day {d['day']}: {len(d['slides'])} slides, {len(d['practiceLab']['activities'])} activities, {len(d['knowledgeCheck'])} questions, {len(d.get('updates', []))} updates")
    tail = (ROOT / "tools/cs-course-tail.js").read_text(encoding="utf-8")
    (ROOT / "js/cs-course.js").write_text(HEAD + "window.LN_COURSE = " + json.dumps(course, ensure_ascii=False, indent=1) + ";\n\n" + tail, encoding="utf-8")
    (ROOT / "js/mt-practice.js").write_text(
        "/* GENERATED by tools/build_platform.py from content/dayN.json (practiceLab, knowledgeCheck). Do not edit by hand.\n"
        "   mt<N>-sim: Day N Practice Lab (the case desk: five tasks on one claimant file); mt<N>-check: Day N Knowledge Check (20 questions).\n"
        "   All clients, firms and cases are fictional. */\n"
        "Object.assign(window.CS_PRACTICE, " + json.dumps(practice, ensure_ascii=False, indent=1) + ");\n", encoding="utf-8")
    write_digests()
    subprocess.run([sys.executable, str(ROOT / "decks/build_decks.py")], check=True)


if __name__ == "__main__":
    main()
