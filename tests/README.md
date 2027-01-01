# Automatic checks

`node tests/run.js` opens the app in a headless browser with **made-up data** (`fixture.json`:
trainees called TRAINEE001…, no real names, CEF, phone numbers, marks or comments) and checks:

- every screen, on a computer (1500 px) and on a phone (390 px): no JavaScript error, no empty page;
- the official module mark: (CC average /20 + EFM /40) ÷ 3;
- the marks file for the platform (sheet name, columns, protection);
- the answer-sheet scanner on 4 simulated photos (flat, tilted with shadow, far and skewed, one corner hidden);
- the trainee page sign-in screen and the error reporter (no phone number or email sent).

GitHub runs them on every new version (`.github/workflows/tests.yml`) and publishes the app only if they pass.

`make-fixture.py` rebuilds `fixture.json` from a copy of the real data and refuses to write it if any
name, CEF, phone number or email is left.
