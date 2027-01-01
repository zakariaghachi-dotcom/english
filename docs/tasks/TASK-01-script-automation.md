# TASK-01 — Automation inside the sync script + "To approve" list in the app

**For:** Gemini (or any agent). **Read first:** `GEMINI.md` (rules of work), `HANDOVER.md` (§3 architecture, §5 outbox/ops, §7 script), `data/SCHEMA.md`.
**Goal:** the daily automatic work must keep running **without any AI agent waking up on a schedule**. Move it into the Apps Script (time triggers, free, in Zakaria's Google account). Deterministic jobs run directly; jobs that need writing call the Gemini API from the script, and their results wait in a **"To approve" list** in the app until Zakaria accepts them.
**Work on branch `gemini/task-01` (from `dev`), test in the SANDBOX, open a pull request to `main`. Do not deploy anything to the real script; Zakaria deploys.**

---

## 0. Context you must know

- Script source: `tools/Code.template.gs` (built with `tools/build_gs.py`). Current version `SCRIPT_VERSION = 18`. It already has:
  - `applyOutbox_` on a 15-minute trigger (`ensureTrigger_`), `withLock_`, `read_()` / `write_()` (write also makes the backup), `log_`, `usage_()` daily trigger-time counter (skip heavy work past 60/75 min a day), `ttsCall_` (pattern for calling `generativelanguage.googleapis.com` with the key in Script Properties `GEMINI_KEY`), error reports.
  - All data changes go through `HubOps.apply(data, op)` (the same `ops.js` as the app). Reuse it: **never write fields by hand**.
- Today these jobs are done by Claude's two scheduled tasks (see `scheduled-tasks/` in the pack, paused). After this task, the script does the parts listed below; Claude keeps only lesson building and PDF rendering (or nothing, if Zakaria decides).
- **Single writer rule:** when the script starts doing a job, nobody else may do it. The Google Calendar map `gcal` will be written **only by the script** from now on.
- Free Gemini API limits are small. Budget: **at most 20 Gemini text calls a day** (Script Property `AI_DAY_MAX`, default 20), counted like `ttsCount_`. Model: Script Property `AI_MODEL`, default `gemini-2.5-flash`, fallback list like `ttsCall_`.

---

## 1. New jobs in the script

Add one new trigger function `dailyJobs_()` run **every hour** (time-driven; create it in `ensureTrigger_`, keep the 15-minute one). Each job checks whether it already ran today (Script Property `job:<name>` = date) so it runs once a day at or after its hour (Africa/Casablanca). Each job is wrapped in try/catch, logs to `log_` and never breaks the others. Skip all jobs when `usage_()` is past 60 min for the day.

### 1a. Google Calendar sync — deterministic, no AI (runs every hour)
Use `CalendarApp.getDefaultCalendar()` (Zakaria's primary calendar). Port the rules exactly:
- **Wanted events** (skip archived groups and groups with `test: true`):
  - `sess-<gid>-<n>`: each session with `plannedDate` ≥ today and no `doneDate`. Title `"<CODE> · S<n> · <title>"` + `" + CC1"/" + CC2"/" + EFM"` when a test is planned in it. Start/end from `plannedTime` (e.g. "08:30–11:00"; default duration 2.5 h). Location `"<etab name> · Salle <room>"`, or `"Microsoft Teams (en ligne)"` when `mode === 'teams'` (then the description starts with the Teams link: session `teamsLink` else group `teamsLink`). Colour: keep a per-group colour (hash of the id → colorId 1–11).
  - `dl-efmprop-<gid>` (EFM date − 20 days, all-day), `dl-efmgrades-<gid>` (EFM done + 10), `dl-efmres-<gid>` (EFM done + 15).
  - `todo-<id>`: todos with `due` and not done (all-day, title `"OFPPT to do · <text>"`).
  - `event-<id>`: his own `events` with `gcal !== false`.
- Every description ends with `[ofppt-hub:<key>]`. Signature `sig = "summary|start|end|location"`.
- Compare with `data.gcal` (`{key: {id, sig}}`; `null` = none): create missing, update when `sig` differs, delete events whose key is no longer wanted. **Only ever touch events whose description contains `[ofppt-hub:`.** If an event id is not found (deleted by hand), create it again.
- Write the new map with ONE op: `{type:'set', path:['gcal'], value: newMap}` applied inside `withLock_` on fresh data.
- Needs the Calendar permission: the first run after deployment will ask Zakaria to authorise (tell him in the PR).

### 1b. Archive old groups — deterministic (runs once a day after 02:00)
For each group with `archived` and `archiveUntil` < today: upload the full group object as JSON to the archives folder (add `archives: '10dRJQS8n41LBnyxY60DGE3klFk2fq9bm'` to `IDS`; sandbox gets its own folder), title `<CODE> · <filière> · <first session date> → <last session date>.json`; then ops `remove {path:['groups'], match:{id}}` and `upsert {path:['archives'], match:{gid}, value:{gid, code, filiere, color, module, etabName, from, to, students (count), hours, hoursDone, fileId, done:[{n, doneDate, hours}], at}}`. Delete its upcoming calendar events (1a does it when the group disappears). Add a line to `data.notices` (see §2).

### 1c. "Due soon" list — deterministic (runs once a day after 06:00)
Compute what falls due in the next 3 days and store it as `data.due = {at, items:[{key, text, date, gid, n, kind}]}` (ONE `set` op). Items: session without lesson (`lessonFileId`) or without lesson plan (`prep`) or without objective; session with a draft lesson (`draft: true`); homework due; unanswered trainee `questions`; CC/EFM in 3 days without `paper` (written) or without `topics` (oral CC2) or without `reading`; EFM proposal (EFM − 20 days); marks to return (EFM done + 10) and results (+15); a past session (plannedDate < today) not reported (`doneDate` empty); a trainee at the absence limit (`data.absLimit` if set, else 3 — the app keeps its own setting on the device, so also add a Settings field that saves `absLimit` into the data) not in `alerts`; timetable clashes (same rules as `clashes()` in features.js: overlap, holiday, Sunday, weekly hours > `trainer.maxWeeklyHours` or 36). The app shows `data.due` in the dashboard "Needs you" card (see §3).

### 1d. AI helper jobs — Gemini API, results go to "To approve" (runs every hour, budget-limited)
Process the **inbox** folder (`IDS.inbox`) messages `<stamp>-message.json` oldest first, only these kinds (everything else stays for Claude or Zakaria):
| Message | What the script asks Gemini | Proposal (ops, NOT applied) |
|---|---|---|
| `kind: 'report'` or text like "<GROUP> S<n> done, absent: …" (English/French/Darija) | extract `{group, n, date, hours, absentNames[], lateNames[], contentDone[], nextPrep}` | `sessionDone` op with ids matched by the script (not by Gemini) to `students` by normalised name (`norm_`); names that match no one or several → listed in the proposal as "not matched", never guessed |
| "<GROUP> S<n>: write the homework quiz … and the session summary" | homework `hw` + `summary` from the session's `bank`, `recap`, `objective` (schema in SCHEMA.md / HANDOVER) | `set` ops on `sessions[{n}].hw` and `.summary` (never if `hw` already has submissions in `hwSubs[n]`) |
| "<GROUP> <CC|EFM>: write the reading text …" | reading `{title, text (250–400 words), items[{q, o[3], c, t?}]}` at the group's level, theme of covered sessions | `set` on `assessments[{type}].reading` (+ `writingTask` if asked) |
| "<GROUP> <CC> oral: write N fresh presentation topics …" | topics `[{n, c, t, q[3]}]` | `set` on `assessments[{type}].topics` keeping already drawn topics |
| "<GROUP>: improve the comments …" | 1–2 sentence English comment per trainee from marks/attendance/participation (send **first names + numbers only**, no CEF, no dates of birth, no phone numbers) | `set` on `groups[{id}].appr` |

Rules for every Gemini call:
- Use `generationConfig: {responseMimeType: 'application/json', responseSchema: <schema>}` so the answer is JSON; validate it in the script (types, lengths, 3 options, `c` in 0–2, no empty strings). Invalid → one retry, then a notice "Could not prepare …".
- Send Gemini **only what the task needs**. Never send CEF numbers, dates of birth, phone numbers, the trainer's personal data, or the whole hub.json.
- Prompt the house rules: English, "trainer"/"trainees", official abbreviations, A2/B2 level of the group, no handouts.
- The script **never applies** the ops: it stores a proposal (§2) and moves the message to "inbox processed" (`1Gey2B0Nr2p-zouM36eO1SrFsNkmQtdqF`; add it to `IDS` as `inboxDone`). Kinds `hwphoto`/`hwaudio` and any message the script does not handle: leave in the inbox untouched.
- Count each call against `AI_DAY_MAX`; when the budget is used, stop until tomorrow and add a notice.

### 1e. New uploads — detection only (runs every hour)
List **My uploads** (`IDS.uploads`). Never move, rename or delete anything there; ignore the picture-requests doc (`IDS.picDoc`). For new files (id+modifiedTime not in `uploads.seen`):
- a CSV/XLSX named or looking like a class list (CEF, Nom, Prénom) → a notice "New class list file <name>: open the app › Trainees › Import" (the app already imports xlsx/csv with a preview; do not parse xlsx in the script).
- anything else → a notice "New file in My uploads: <name>" (Claude/Zakaria handles it).
- Record it in `uploads.seen` (`{id, name, modified, at, result}`, keep 60) with ONE `set` op.

---

## 2. Data: proposals and notices (new fields, schema-compatible)

```
data.proposals = [ {
  id: 'p' + base36 time,
  at: ISO, kind: 'report'|'hw'|'reading'|'topics'|'appr'|'classlist',
  gid, n, type,                      // what it is about
  title: 'AA101 S3 report: 2 absent, 1 late',   // one line for the list
  preview: { … human-readable content … },      // what the app shows
  ops: [ … ops ready to apply … ],
  warnings: [ 'Name "Nadia B." not matched' ],
  source: { inboxFile: '<name>', msgAt: ISO },
  status: 'pending' | 'accepted' | 'rejected', decidedAt
} ]                                   // keep the last 50
data.notices = [ {id, at, text, kind:'info'|'warn'} ]   // keep the last 30
data.due = {at, items:[…]}          // §1c
```
All three are written with `set`/`upsert` ops through `HubOps.apply` inside `withLock_`.

**Applying a proposal** (new POST action with the key, `proposal`):
`{action:'proposal', id, decision:'accept'|'reject', ops?}` → inside `withLock_`: re-read data, find the pending proposal; on accept apply `ops` (or the edited `ops` sent by the app) with `HubOps.apply`, set `status`, `decidedAt`; on reject only set the status. Log it. Return `{ok:true}`. Refuse if already decided.

---

## 3. App changes (web app, same code for Android)

- New screen **`#/approve`** "To approve" (menu: Today section, with a badge = number of pending proposals; dashboard "Needs you" card gets a tab or line "N to approve").
  - One card per pending proposal: title, date, a readable preview (session report → absent/late names, content lines; homework → the questions with the right answer marked; reading → title + text + questions; topics → list; comments → trainee + comment; class list → table), warnings in orange.
  - Buttons **Accept**, **Edit then accept** (simple text fields for names/lines/questions where easy; otherwise "Accept" / "Reject" only), **Reject**. Sends the POST `proposal`; offline → queued like other changes (reuse the existing queue).
  - History (last 20 decided), collapsed.
- Dashboard: show `data.due.items` in "Needs you" (reuse the existing cards; no new dashboard card). Show `data.notices` (last 5) as a small list in the same card.
- Settings › Health check: add rows "Automatic jobs: last run <time>" (from a new `ping` field `jobs: {calendar, archive, due, ai, uploads}` = last run times) and "AI budget today: x / 20".
- Keep the wording rules (English, trainer/trainees, no "hub" shown to trainees). Add icons to the sprite if needed.

---

## 4. Tests (must pass before the PR)

1. `node tests/run.js` still passes (15+ checks). Add checks: `#/approve` opens at 390 and 1500 px with a made-up proposal in `fixture.json` (add one pending proposal of each kind to the fixture via `make-fixture.py` or a small edit — **made-up data only**), Accept sends the right POST (intercept it like the errlog check), dashboard shows `due` items.
2. Script: extend the local emulator if you have one, or test in the **sandbox** Apps Script project:
   - calendar: create a made-up group with 3 future sessions in the sandbox `hub.json` → run `dailyJobs_()` → events appear in the calendar of the account running the sandbox script **with `[ofppt-hub:` tags** → change a date → event moves → delete the group → events deleted. **Use a separate calendar for the sandbox** (`CalendarApp.getCalendarsByName('ELT sandbox')[0]`, create it if missing; Script Property `CAL_ID` overrides the calendar) so Zakaria's real calendar is never touched by the sandbox.
   - report message in the sandbox inbox → a proposal appears → accept via the POST → `sessionDone` applied, backup made.
   - budget: set `AI_DAY_MAX` to 1 → second message waits with a notice.
3. Check `error-reports.json` of the sandbox stays empty.

---

## 5. Deliverables and hand-back

- Pull request from `gemini/task-01` to `main` containing: script changes (`SCRIPT_VERSION = 19`, `growth.js` health check expects ≥ 19), app changes (new file `approve.js` listed in `index.html`, `sw.js` SHELL, `android-app/copy-web.js`), tests, a short `docs/tasks/TASK-01-REPORT.md` (what was done, how tested, known limits, what Zakaria must do).
- **Do not** bump the app version or build the APK; do not deploy the real script. Zakaria (or Claude) does the release after approving.
- In the PR, write Zakaria's steps in plain words: deploy script v19 (new Calendar permission to accept), update the app, pause/disable the Claude calendar and inbox jobs that the script now does (the Claude scheduled tasks must not write `gcal` any more).

## 6. Out of scope (do not do)
Building full lesson decks, rendering PDFs, marking writings/recordings (`hwphoto`/`hwaudio`), anything sent to trainees automatically, new paid services, changes to the trainee page, changes on `main` or `stable-3.9.3`.
