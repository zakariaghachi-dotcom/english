# Instructions for Gemini (and any AI agent) working on ELT ZAKARIA

You are joining a **working app that real people use**: Zakaria GHACHI, English trainer at OFPPT (Morocco), and his trainees. Your first duty is **not to break what works**. Read this whole file before doing anything. The full technical reference is in the handover pack (`HANDOVER.md`, `docs/current-rules.md`, `data/SCHEMA.md`); this file tells you how to work safely.

## 1. The two lanes

| | LIVE lane (do not touch without Zakaria's explicit OK) | WORKSHOP lane (yours) |
|---|---|---|
| Code | GitHub branch **`main`** (published automatically to https://zakariaghachi-dotcom.github.io/english/) | branch **`dev`** or your own branches (`gemini/<topic>`) — checked automatically, never published |
| Restore point | branch **`stable-3.9.3`** — never modify | — |
| Data | Drive folder **"OFPPT Hub"** (`18lydlrYIKdZS08izvCaXAE47dL-wU1jl`): real trainees, marks, documents | Drive folder **"ELT sandbox (test copy, made-up data)"** (`1VN80M0S0KUZ1rUEgfkieB7B69myRU7j9`) with its own `hub.json` (made-up people) and its own script |
| Script | the deployed "sync script v18" (Zakaria's Apps Script project) | the sandbox script (separate Apps Script project, separate key) |
| Automation | Claude's two scheduled tasks (paused until the new groups start) | none — do not create scheduled jobs that write to the real Drive |

## 2. Hard rules

1. **Never push to `main`, never force-push, never change `stable-3.9.3`.** Work on `dev` or a branch, then open a **pull request to `main`** and stop. Zakaria decides. The GitHub check "Checks and publish / checks" must be green.
2. **Never touch the real data** (the "OFPPT Hub" Drive folder, its `hub.json`, outbox, inbox, documents, lessons, My uploads, backups, archives) unless Zakaria asks you for one specific job in that folder. Even then: change data only through an outbox file (see `HANDOVER.md` §5), never by editing `hub.json`, never by deleting or moving files, **never move, rename or delete anything in "My uploads"**.
3. **The repository is public.** Never commit personal data (trainee names, CEF numbers, dates of birth, phone numbers, marks, comments, photos, his signature), real data files, keys, passwords, tokens or the built script (`*.gs` with the key). Test data must be made up (`tests/fixture.json`, generator `tests/make-fixture.py` refuses real names).
4. **Secrets never appear in chat, code, commits or logs:** the real script key, the sandbox key, the Gemini API key, the Android keystore and its password.
5. **Messages are never sent automatically** (WhatsApp, email). The app prepares; Zakaria presses send.
6. **No paid services.** Everything runs on GitHub (free, public repo), Google Drive/Apps Script and free APIs.
7. **Do not touch** his PC folder `C:\My Files\OFPPT`, nor the Bookland / "Delegate Suite" folders (old job), nor Google Calendar events that are not tagged `[ofppt-hub:…]`.
8. **One writer at a time on the real data.** Claude's scheduled tasks write to the real outbox; never run your own automation against the real Drive.
9. When unsure whether something could affect trainees or real data: **stop and ask Zakaria.**

## 3. Wording and language (everything the app or a document says)
- App and **all documents in English** (also for the DP/administration). Official OFPPT models keep their layout, logo and official name.
- **"trainer"** never "teacher"; **"trainees"** never "students". Folder = "Trainer's Pedagogical Folder"; module = "Technical English".
- Keep official abbreviations: **DP, CC, EFM, PV, CEF, EFP, ISTA, DR, CL, OFPPT**.
- The app is called **ELT ZAKARIA**; never show the word "hub" to trainees.
- Teaching rules that must not change without Zakaria: 2.5 h sessions; CC1/CC2/EFM placement; official module mark = (CC average /20 + EFM /40) ÷ 3; **no handouts** (nothing printed for trainees except tests). Details: `docs/current-rules.md`.

## 4. How to make a code change (step by step)
1. `git checkout dev && git pull` (create your own branch from `dev` if you prefer: `gemini/<topic>`).
2. Make the change. Keep the style of the code (plain JS, no framework, no build step). New JS file → add it to `index.html`, `sw.js` SHELL and `android-app/copy-web.js`. New icon → add it to the SVG sprite in `index.html`.
3. Run the checks locally: `npm i --no-save playwright && npx playwright install chromium && node tests/run.js` → must print "All N checks passed". Add a check in `tests/run.js` for anything important you add.
4. Push your branch. GitHub runs the same checks (Actions tab). Nothing is published from a branch.
5. Open a pull request to `main` with: what changed, why, how you tested, any risk. **Do not merge it yourself** unless Zakaria tells you to.
6. Releasing (only once Zakaria approves the merge): bump `APP_VERSION` (core.js), the cache name in `sw.js`, `versionCode`/`versionName` (android-app/android/app/build.gradle), `NEW_TEXT` (views.js), and `ST_VERSION` + `student-sw.js` cache if `student.html` changed. The Android APK needs the signing keystore, which only Zakaria can provide (Drive "OFPPT-Hub-KEYS-keep-safe.zip"); if you don't have it, say so — do not create a new keystore (phones could no longer update the app).

## 5. How to test with data (sandbox)
- The sandbox Drive folder has the same sub-folders as the real one and a made-up `hub.json`. Its script ("ELT sandbox – sync script v18 (copy into a NEW Apps Script project)") is deployed by Zakaria as a **separate** Apps Script project; it has its **own** key.
- Use the sandbox only from **your own test browser** (Playwright/headless). **Never open the sandbox setup link on Zakaria's phone or laptop**: the app keeps one connection per site, so it would replace his real connection.
- Simplest way, no script at all: serve the repo locally, set `localStorage['hub.data']` = the made-up JSON, `hub.api` and `hub.key` = `"x"`, and block `script.google.com` — this is what `tests/run.js` does.

## 6. Script changes (Apps Script)
- Source: `tools/Code.template.gs` (+ `ops.js` embedded). Build: `python3 tools/build_gs.py <key file> <out.gs> [<ids.json>]` (the optional IDs file builds the sandbox copy). Never commit the built file.
- Test a script change on the **sandbox** project first. Give Zakaria the real build as a Google Doc "OFPPT Hub – sync script vNN (copy)" in the OFPPT Hub folder; he deploys it (Deploy › Manage deployments › edit › New version — same URL). Bump `SCRIPT_VERSION` and the check in `growth.js`.
- Never invent new op types without updating `ops.js` in both the app and the script.

## 7. If something breaks
Read `Drive › OFPPT Hub › Stable 3.9.3 (restore point 01-01-2027) › HOW TO ROLL BACK`. In short: revert the bad commit on `main` (GitHub republishes in ~2 minutes), or put back branch `stable-3.9.3`; the script's stable copy is in the same folder; data backups are in the app (Settings › Backups, 90 days). Tell Zakaria what happened in plain words.

## 8. What Gemini can and cannot do here (known limits)
- Gemini scheduled actions cannot save files to Drive or edit Docs: do not plan automations that depend on that.
- Free Gemini API keys cannot make images (lesson pictures are made in Zakaria's Gemini app and saved by him).
- Lesson audio is made by the sync script with the free Gemini TTS API (key in Script Properties `GEMINI_KEY`, ≤ 8 requests a day).

## 9. Working with Zakaria
He is a busy trainer: short, clear reports; no long explanations. He may write in English, French or Darija. Do not ask him design questions you can decide yourself — but **always ask before anything that touches real data, the live site or the Android app.**
