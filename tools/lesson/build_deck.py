#!/usr/bin/env python3
import os
"""Sample lesson deck (new OFPPT model): AA T1, Session 3 of 16, 2.5 h — Taking phone messages."""
import json, random, html

R = random.Random(303)
E = html.escape

def shuf(opts, correct_idx):
    """Shuffle options, return (opts, new correct index)."""
    idx = list(range(len(opts)))
    R.shuffle(idx)
    return [opts[i] for i in idx], idx.index(correct_idx)

PARTS = [  # key, label, minutes
    ('intro', 'Introduction', 15), ('listen', 'Part 1 · Listening', 25), ('phrases', 'Part 2 · Phrases', 25),
    ('mission', 'Part 3 · Mission', 35), ('speak', 'Part 4 · Speak up', 30), ('wrap', 'Conclusion', 20)]
METHOD = {
    'coop': ('Cooperative learning', 'users'), 'game': ('Gamification', 'trophy'),
    'problem': ('Problem-solving', 'bulb'), 'project': ('Project-based', 'flag'),
    'flip': ('Flipped class', 'flip')}

ICON = {
    'users': '<circle cx="9" cy="8" r="3"/><path d="M3 20c0-3.3 2.7-6 6-6s6 2.7 6 6"/><circle cx="17" cy="9" r="2.4"/><path d="M15.5 14.2c3 .2 5.5 2.6 5.5 5.8"/>',
    'trophy': '<path d="M8 4h8v5a4 4 0 0 1-8 0z"/><path d="M8 6H5a3 3 0 0 0 3 4M16 6h3a3 3 0 0 1-3 4M12 13v4M8.5 20h7M10 17h4"/>',
    'bulb': '<path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2.1h5c0-.9.4-1.6 1-2.1A6 6 0 0 0 12 3z"/>',
    'flag': '<path d="M5 21V4M5 4h11l-2 4 2 4H5"/>',
    'flip': '<path d="M4 7h11a4 4 0 0 1 0 8H8"/><path d="M7 4L4 7l3 3M11 18l-3-3 3-3"/>',
    'clock': '<circle cx="12" cy="12" r="8"/><path d="M12 8v4l3 2"/>',
    'play': '<path d="M8 5v14l11-7z"/>',
    'phone': '<path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2"/>',
    'check': '<path d="M5 12l5 5L20 7"/>',
    'mic': '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/>',
}
def ic(n, cls='ic'):
    return f'<svg class="{cls}" viewBox="0 0 24 24" aria-hidden="true">{ICON[n]}</svg>'
def chips(*ms):
    return '<div class="mchips">' + ''.join(f'<span class="mchip">{ic(METHOD[m][1])}{METHOD[m][0]}</span>' for m in ms) + '</div>'
def timer(mins, label='Timer'):
    return f'<button class="tbtn" data-timer="{mins*60}">{ic("clock")}<span>{label} · {mins} min</span></button>'

slides = []
def slide(part, kicker, title, body, methods=(), mins=None, tlabel='Timer'):
    head = f'<div class="kick">{E(kicker)}</div><div class="shead"><h2>{title}</h2>'
    head += (timer(mins, tlabel) if mins else '') + '</div>'
    slides.append(f'<section class="slide" data-part="{part}">{head}{chips(*methods) if methods else ""}{body}</section>')

def mcq(qid, q, opts, c, why=''):
    o, ci = shuf(opts, c)
    btns = ''.join(f'<button class="opt" data-i="{i}">{E(x)}</button>' for i, x in enumerate(o))
    return f'<div class="mcq" data-c="{ci}" data-why="{E(why)}"><div class="q">{q}</div><div class="opts">{btns}</div><div class="fb"></div></div>'

# ---------------- content ----------------
SCRIPT = [
    ('Sara', 'Good morning, Souss Logistics, Sara speaking. How can I help you?'),
    ('Karim', 'Good morning. Could I speak to Mr Tahiri, please?'),
    ('Sara', "I'm sorry, Mr Tahiri isn't available at the moment. He's in a meeting. Can I take a message?"),
    ('Karim', 'Yes, please. My name is Karim Bennani, from Atlas Office Supplies.'),
    ('Sara', 'Could you spell your surname, please?'),
    ('Karim', 'Sure. B - E - N - N - A - N - I.'),
    ('Sara', 'Thank you. And what is it about, Mr Bennani?'),
    ('Karim', "It's about your order of printer paper. The delivery is late. It will arrive on Thursday, not Tuesday."),
    ('Sara', 'I see. Is it urgent?'),
    ('Karim', 'Yes, quite urgent. Mr Tahiri needs the paper for the monthly reports.'),
    ('Sara', 'OK. Can I have your phone number?'),
    ('Karim', "It's 0528 24 61 37."),
    ('Sara', 'Let me read that back: 0528 24 61 37.'),
    ('Karim', "That's right."),
    ('Sara', "Thank you. I'll give him the message as soon as he's back, and he'll call you back this afternoon."),
    ('Karim', 'Perfect. Thank you very much.'),
    ('Sara', "You're welcome. Goodbye."),
]
EXIT_CALL = [('Laila', "Hello, this is Laila Fassi from Agadir Print. Mr Tahiri isn't there? OK, no problem. Could you tell him that the brochures are ready? He can collect them tomorrow after ten. My number is 0528 33 90 12. Thank you!")]
VOCAB = [('available', 'disponible'), ('take a message', 'prendre un message'), ('spell', 'épeler'),
         ('surname', 'nom de famille'), ('order', 'commande'), ('delivery', 'livraison'),
         ('urgent', 'urgent'), ('read back', 'relire (pour vérifier)'), ('call back', 'rappeler')]

# 1 Title
slides.append(f'''<section class="slide title" data-part="intro">
<div class="hero"><div class="hk">Technical English · Assistant Administratif · 1st year · Session 3 of 16 · 2 h 30</div>
<h1>Taking phone messages</h1><p class="lede">“From today, no call is lost.”</p>
<div class="hmeta"><span>{ic('flip')} Prep pack S3 done at home</span><span>{ic('users')} Teams of 4</span><span>{ic('mic')} Speak up: pace &amp; pauses</span></div>
<div class="sample">Sample lesson — new model (2.5 h, active methods)</div></div></section>''')

# 2 Recall: flipped prep check
qs = [
    ("Mr Tahiri can't answer now. He isn't ____ .", ['available', 'urgent', 'surname'], 0),
    ('Can I ____ a message?', ['take', 'do', 'make'], 0),
    ('Could you ____ your surname, please?', ['spell', 'call', 'read'], 0),
    ("The paper is for today's reports. It's ____ .", ['urgent', 'available', 'delivery'], 0),
    ('Let me ____ that ____ : 0528 24 61 37.', ['read … back', 'call … back', 'take … back'], 0),
]
body = '<p class="lede">You studied these words at home (prep pack S3). Answer on your phone or with A/B/C cards — first points for your team!</p><div class="grid2">' + ''.join(mcq(f'r{i}', f'{i+1}. {E(q)}', o, c) for i, (q, o, c) in enumerate(qs)) + '</div>'
slide('intro', 'Introduction · Recall', 'Prep check: 5 quick questions', body, ('flip', 'game'), 5)

# 3 Motivation
body = f'''<div class="mot"><div class="note"><div class="pin"></div><b>From: Mr Tahiri, Office Manager</b><p>“Three people say they called me on Friday.<br><b>I have no messages!</b><br>Who called? What did they want?”</p><span class="sig">— A. Tahiri</span></div>
<div class="card"><h3>Think and answer</h3><ol class="steps"><li>What went wrong at reception?</li><li>What information should a message have?</li><li>What can happen to the company when a message is lost?</li></ol>
<div class="pic">{ic('phone','ic big')}<span>Picture from Gemini goes here (reception desk, empty message pad)</span></div></div></div>'''
slide('intro', 'Introduction · Motivation', 'The problem: three lost calls', body, ('problem',), 7)

# 4 Objectives + plan
body = f'''<div class="grid2"><div class="card"><h3>By the end of today, I can…</h3><p class="big1">take a complete message for an absent colleague: the caller’s name spelled correctly, the company, the phone number, the reason for calling and what to do.</p><p class="small">Success: at least 4 of the 5 details correct.</p></div>
<div class="card"><h3>Our path today</h3><div class="path">{''.join(f'<div class="pstep"><b>{l}</b><span>{m} min</span></div>' for k,l,m in PARTS)}</div></div></div>'''
slide('intro', 'Introduction · Objective and plan', 'Today’s objective', body, (), 3)

# 5 Teams & roles
roles = [('Leader', 'keeps the team working and makes sure everybody speaks'), ('Secretary', 'writes the team’s final answers'),
         ('Timekeeper', 'watches the timer and warns at 1 minute'), ('Spokesperson', 'gives the team’s answers to the class')]
body = '<p class="lede">Make teams of 4 (your seating plan). Choose your roles — they change every session.</p><div class="grid4">' + ''.join(
    f'<div class="role"><b>{r}</b><span>{d}</span></div>' for r, d in roles) + '</div><div class="scoreboard-cta"><button class="btn" data-sb>Open the team scoreboard</button></div>'
slide('listen', 'Part 1 · Listening', 'Your reception team', body, ('coop',))

# 6 Before listening
body = f'''<div class="grid2"><div class="card"><h3>Before you listen</h3><p>Sara works at reception. Mr Tahiri is in a meeting and a caller phones.</p>
<p><b>In your team:</b> look at the empty slip. Which details will Sara need to write? Guess one answer for each line.</p></div>
<div class="slip"><div class="sh">TELEPHONE MESSAGE</div>{''.join(f'<div class="sl"><span>{l}</span><i></i></div>' for l in ['To','From','Company','Phone','Message','Urgent?','Taken by'])}</div></div>'''
slide('listen', 'Part 1 · Before listening', 'What will Sara write?', body, ('coop',), 3)

# 7 Listening gist
gist = mcq('g1', 'Who is calling, and why?', ['A supplier — a delivery is late.', 'A client — an invoice is wrong.', 'A candidate — he wants an interview.'], 0)
body = f'''<div class="player" data-script="main"><button class="btn primary" data-play="main">{ic('play')} Play the call</button><button class="btn" data-play="main" data-rate="0.8">Slower</button><span class="pnote">In the app this audio is made with Gemini voices (🎧). This sample uses your computer's voices.</span></div>
<div class="card">{gist}<p class="small">Listen once. Agree on one answer in your team. The spokesperson answers.</p></div>'''
slide('listen', 'Part 1 · First listening', 'Listen for the main idea', body, ('coop',), 5)

# 8 Listening detail: slip
fields = [('from', 'From (name)', 'Karim Bennani'), ('company', 'Company', 'Atlas Office Supplies'),
          ('phone', 'Phone', '0528 24 61 37'), ('message', 'Message', 'Paper delivery late: Thursday, not Tuesday'),
          ('urgent', 'Urgent? (yes / no)', 'yes')]
inputs = ''.join(f'<label class="fl"><span>{l}</span><input data-key="{E(k)}" data-ans="{E(a)}" autocomplete="off"></label>' for k, l, a in fields)
body = f'''<div class="grid2"><div class="card"><h3>Listen again and complete the slip</h3><ol class="steps"><li>Alone: write what you hear.</li><li>Team: compare and agree.</li><li>Secretary: write the final slip.</li></ol>
<div class="player" data-script="main"><button class="btn primary" data-play="main">{ic('play')} Play again</button><button class="btn" data-play="main" data-rate="0.8">Slower</button></div></div>
<div class="slip form" data-form="s1"><div class="sh">TELEPHONE MESSAGE · To: Mr Tahiri</div>{inputs}<div class="row"><button class="btn primary" data-checkslip="s1">Check</button><button class="btn" data-showslip="s1">Show answers</button></div><div class="fb"></div></div></div>'''
slide('listen', 'Part 1 · Second listening', 'Take Sara’s message', body, ('coop',), 12)

# 9 Script
lines = ''.join(f'<div class="ln {"a" if s=="Sara" else "b"}"><b>{s}</b><span>{E(t)}</span></div>' for s, t in SCRIPT)
body = f'<div class="script">{lines}</div><p class="small">Check your slip: the spelling of BENNANI and the phone number. Underline the words from your prep pack.</p>'
slide('listen', 'Part 1 · Correction', 'The call — script', body, (), 5)

# 10 Find the phrases (sorting)
FUN = ['Answer the call', 'Say the person is not available', 'Offer help', 'Ask to spell / repeat / check', 'Promise to pass on the message']
PH = [("Souss Logistics, Sara speaking. How can I help you?", 0), ("I'm sorry, Mr Tahiri isn't available at the moment.", 1),
      ("He's in a meeting.", 1), ("Can I take a message?", 2), ("Could you spell your surname, please?", 3),
      ("Can I have your phone number?", 3), ("Let me read that back.", 3), ("I'll give him the message as soon as he's back.", 4),
      ("He'll call you back this afternoon.", 4)]
R.shuffle(PH)
opts = '<option value="">— choose —</option>' + ''.join(f'<option value="{i}">{E(f)}</option>' for i, f in enumerate(FUN))
rows = ''.join(f'<div class="srt"><span>“{E(p)}”</span><select data-ans="{a}">{opts}</select></div>' for p, a in PH)
body = f'''<p class="lede">In your team, find these phrases in the script. What does Sara <b>do</b> with each one?</p><div class="sort">{rows}</div>
<div class="row"><button class="btn primary" data-checksort>Check</button><span class="fb"></span></div>'''
slide('phrases', 'Part 2 · Useful phrases', 'What does Sara do?', body, ('coop',), 10)

# 11 Language box (built from their answers)
body = '''<div class="grid2"><div class="card"><h3>Polite questions</h3><p><b>Can I</b> take a message?<br><b>Could you</b> spell your surname, please?<br><b>Can I</b> have your phone number?</p>
<p class="small"><b>Could you…?</b> is a little more polite than <b>Can you…?</b> — use it with callers. After <i>can / could</i>: verb without <i>to</i>.</p></div>
<div class="card"><h3>Promises</h3><p><b>I'll</b> give him the message.<br><b>He'll</b> call you back this afternoon.</p>
<p class="small">We use <b>will</b> (’ll) when we decide or promise <i>now</i>, during the call. Not: <s>I give him the message</s>.</p></div></div>
<p class="small">Your team’s spokesperson gives one example for each box. Then we fill the board together.</p>'''
slide('phrases', 'Part 2 · Language', 'What we found', body, ('coop',), 5)

# 12 Phone relay game
RELAY = [
    ('You answer the phone at Souss Logistics.', ['Souss Logistics, good morning. How can I help you?', 'Hello? Who are you?', 'Yes, what do you want?']),
    ('The caller asks for Mr Tahiri. He is out.', ["I'm sorry, he isn't available at the moment.", "He doesn't want to talk now.", 'He is not here. Call later.']),
    ('You want to help the caller.', ['Can I take a message?', 'Do you want me write?', 'Give me the message.']),
    ("You didn't hear the caller's name.", ['Sorry, could you repeat your name, please?', 'What? Again!', 'Speak louder, please, I am busy.']),
    ('The name is difficult.', ['Could you spell that, please?', 'How you write it?', 'Write it for me.']),
    ('You need the phone number.', ['Can I have your phone number, please?', 'Your number is what?', 'Give the number now.']),
    ('You want to check the number.', ['Let me read that back: 0528…', 'OK, I know it.', 'I think it is correct.']),
    ('You end the call with a promise.', ["I'll give him your message as soon as he's back.", 'I give him the message maybe.', 'He calls you tomorrow, I think.']),
]
items = ''
for i, (sit, o) in enumerate(RELAY):
    oo, ci = shuf(o, 0)
    items += f'<div class="round" data-c="{ci}"><div class="rn">Round {i+1}/8</div><div class="sit">{E(sit)}</div><div class="opts">' + ''.join(
        f'<button class="opt" data-i="{k}">{E(x)}</button>' for k, x in enumerate(oo)) + '</div><div class="fb"></div></div>'
body = f'''<div class="relay"><div class="rules">Teams race: the first spokesperson to stand up answers. <b>2 points</b> = right phrase · <b>1 point</b> = good idea with a small mistake.</div>
{items}<div class="row"><button class="btn" data-relay="-1">← Round</button><button class="btn primary" data-relay="1">Next round →</button><button class="btn" data-sb>Scoreboard</button></div></div>'''
slide('phrases', 'Part 2 · Game', 'Phone relay', body, ('game',), 10)

# 13 Mission brief + checklist
CHECK = ['All the lines of the slip are filled in', "The caller's name is spelled correctly", 'The number was read back and is correct',
         'The message says what to do (call back, confirm…)', 'Urgent? is answered']
body = f'''<div class="grid2"><div class="card"><h3>Your mission</h3><p>Mr Tahiri is out all day. Your team takes <b>three calls</b> at reception.</p>
<ol class="steps"><li>In each call: two of you role-play (caller / receptionist).</li><li>The two others listen and each fill in a slip.</li><li>Change roles: everybody takes one call.</li><li>Check all your slips with the checklist.</li></ol></div>
<div class="card"><h3>Checklist</h3><ul class="chk">{''.join(f'<li><label><input type="checkbox"> {c}</label></li>' for c in CHECK)}</ul></div></div>'''
slide('mission', 'Part 3 · Mission', 'No call is lost', body, ('problem', 'coop'), 5)

# 14-16 Calls
CALLS = [
    ('Call 1 · A supplier', 'Hamid Ouali', 'Sahara Paper', '0528 87 15 40',
     ['Ask for Mr Tahiri.', 'Give your name and company. Spell OUALI.', 'Explain: the 50 boxes of paper will arrive on Monday, not Friday.',
      'Say it is not urgent, but Mr Tahiri should confirm by email.', 'Give your number. Correct the receptionist if he/she makes a mistake.', 'Thank the receptionist and say goodbye.'],
     'Mr Tahiri is at the bank until 3 pm.'),
    ('Call 2 · A client', 'Nadia Lahlou', 'Souss Travel', '0661 23 45 78',
     ['Ask for Mr Tahiri. You are a bit angry.', 'Give your name and company. Spell LAHLOU.', 'Explain: invoice number 2214 says 4,500 dirhams. It should be 3,500.',
      'Say it is urgent: you want a call back today before 4 pm.', 'Give your number slowly.', 'Ask the receptionist to repeat the message, then say goodbye.'],
     'Mr Tahiri is in a meeting until 4:30 pm.'),
    ('Call 3 · A job candidate', 'Youssef Amrani', '— (candidate for the assistant job)', '0700 56 12 98',
     ['Ask for Mr Tahiri.', 'Give your name. Spell AMRANI.', 'Explain: your interview is on Thursday at 10 am. You have an exam. Can you come at 11 am instead?',
      'Ask for an answer by SMS.', 'Give your number.', 'Thank the receptionist and say goodbye.'],
     'Mr Tahiri is on leave until tomorrow.'),
]
B_STEPS = ['Answer the call with the company name.', 'Say Mr Tahiri is not available — and why.', 'Offer to take a message.',
           'Ask the caller to spell the name.', 'Ask for the number and read it back.', 'Promise to pass on the message (I’ll… / He’ll…).']
for i, (t, name, comp, ph, a_steps, absent) in enumerate(CALLS):
    body = f'''<div class="grid2"><div class="rolecard a"><div class="rh">Role A · Caller</div><p class="who"><b>{E(name)}</b> · {E(comp)} · {E(ph)}</p><ol>{''.join(f'<li>{E(s)}</li>' for s in a_steps)}</ol></div>
<div class="rolecard b"><div class="rh">Role B · Receptionist</div><p class="who"><b>Today:</b> {E(absent)}</p><ol>{''.join(f'<li>{E(s)}</li>' for s in B_STEPS)}</ol></div></div>
<p class="small">Listeners: fill in a slip during the call. Don't read the role cards of the others!</p>'''
    slide('mission', f'Part 3 · Mission · call {i+1}/3', t, body, ('problem',), 8, 'Call')

# 17 Check & perform
body = f'''<div class="grid2"><div class="card"><h3>Team check (5 min)</h3><p>Swap slips inside your team. Use the checklist. Give one correction politely:</p>
<p class="say">“I think the number is 0528 87 15 <b>40</b>, not 14. Can you check?”<br>“Maybe add: <i>please call back before 4 pm</i>.”</p></div>
<div class="card"><h3>On stage (5 min)</h3><p>Two teams perform one call. Everybody else fills in a slip. Is the slip complete? <b>+2 points</b> for each complete slip.</p><button class="btn" data-sb>Scoreboard</button></div></div>'''
slide('mission', 'Part 3 · Check', 'Check and perform', body, ('coop', 'game'), 10)

# 18 Speak up: technique
body = f'''<div class="grid2"><div class="card"><h3>Today's technique: pace and pauses</h3><ol class="steps"><li><b>Slow down</b> for names and numbers.</li><li><b>Pause</b> at every full stop — count “one” in your head.</li><li><b>Stress</b> the key word: your topic.</li></ol></div>
<div class="card"><h3>Which one is clearer? Why?</h3><div class="row"><button class="btn" data-say="fast">{ic('play')} Version 1</button><button class="btn" data-say="slow">{ic('play')} Version 2</button></div>
<p class="small">“Good morning everyone. My name is Imane. Today, I'm going to talk about time management at work.”</p></div></div>
<p class="small">Same skill as on the phone: a clear speaker is a speaker people can follow.</p>'''
slide('speak', 'Part 4 · Speak up · module project', 'Pace and pauses', body, ('project',), 8)

# 19 Speak up task
body = f'''<div class="grid2"><div class="card"><h3>Your 1-minute opening</h3><p>Use <b>your presentation topic</b> (drawn in Session 1). Prepare 4 sentences:</p>
<ol class="steps"><li>Greeting — <i>Good morning everyone.</i></li><li>Name — <i>My name is …</i></li><li>Topic — <i>Today, I'm going to talk about …</i></li><li>Why it matters — <i>This is important because …</i></li></ol></div>
<div class="card"><h3>Practise in pairs</h3><p>Your partner listens and gives feedback:</p><ul class="chk"><li>Pace: too fast · OK · too slow</li><li>Pauses: yes · not yet</li></ul>
<p>Then <b>3 volunteers</b> present to the class (marked in the app: voice, eye contact).</p><button class="tbtn big" data-timer="60">{ic('clock')}<span>1-minute timer</span></button></div></div>'''
slide('speak', 'Part 4 · Speak up · module project', 'Open your presentation', body, ('project',), 22)

# 20 Essence of the lesson
body = '''<div class="card"><h3>The essence of the lesson</h3><p>In your team, write what you learned today in <b>exactly 12 words</b>. The spokesperson reads it. The class chooses the best one.</p>
<textarea class="ess" rows="2" placeholder="Type your team's sentence here…"></textarea><div class="wc"><b>0</b> / 12 words</div></div>'''
slide('wrap', 'Conclusion · Summary', 'Your summary', body, ('game',), 7)

# 21 Exit ticket — checks the session objective only
body = f'''<div class="grid2"><div class="card"><h3>Take the message</h3><p>A new call for Mr Tahiri. Listen and complete your slip on your phone (Exit ticket in the app) or on paper.</p>
<button class="btn primary" data-play="exit">{ic('play')} Play the call</button><p class="small">You can listen twice.</p>
<details><summary>Answer</summary>Laila Fassi · Agadir Print · 0528 33 90 12 · Brochures are ready — collect them tomorrow after 10 · not urgent</details></div>
<div class="slip"><div class="sh">TELEPHONE MESSAGE · To: Mr Tahiri</div>{''.join(f'<div class="sl"><span>{l}</span><i></i></div>' for l in ['From','Company','Phone','Message','Action'])}</div></div>
<p class="small"><b>Objective reached:</b> at least 4 of the 5 details correct. Results are saved with the session; trainees below it get a short catch-up with the next prep pack.</p>'''
slide('wrap', 'Conclusion · Evaluation', 'Did we reach today’s objective?', body, (), 10)

# 22 Next session
body = f'''<div class="grid2"><div class="card"><h3>Next session · 4</h3><p><b>Arranging appointments</b> — days, dates and times; checking availability.</p></div>
<div class="card"><h3>{ic('flip')} Prep pack S4 — opens tonight</h3><ul class="can"><li>9 new words with audio</li><li>Short sheet: <b>at / on / in</b> for time</li><li>5-question check (before Thursday)</li></ul><p class="small">Your speaking task continues: next step = a clear structure (3 ideas).</p></div></div>'''
slide('wrap', 'Conclusion · Next session', 'See you on Thursday', body, ('flip',), 3)

# ---------------- page ----------------
agenda = ''.join(f'<button class="ag" data-go="{k}"><b>{i+1}</b><span>{l}</span><em>{m}′</em></button>' for i, (k, l, m) in enumerate(PARTS))
DATA = {'main': SCRIPT, 'exit': EXIT_CALL,
        'fast': [('Imane', "Good morning everyone. My name is Imane. Today, I'm going to talk about time management at work.")],
        'slow': [('Imane', "Good morning, everyone. ... My name is Imane. ... Today, ... I'm going to talk about ... time management ... at work.")],
        'parts': {k: l for k, l, m in PARTS}}

CSS = open('deck.css').read()
JS = open('deck.js').read() + '\n' + open(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'deckfx.js')).read()  # 3.8 animations
page = f'''<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>S3 · Taking phone messages (sample)</title><meta name="claude:search" content="A sample interactive English lesson deck for vocational trainees: taking phone messages at reception. Slides with an agenda track, listening with a call script, a message slip to fill in and check, phrase sorting, a team game with a scoreboard, role-play cards, a public-speaking practice and an exit ticket. Teal classroom slide deck with timers.">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Montserrat:wght@600;700;800&family=Inter:wght@400;500;600&display=swap">
<style>{CSS}</style></head><body>
<header class="deck-head"><div class="brand"><span class="code">AA · T1</span><span class="ttl">Session 3 · Taking phone messages</span></div><nav class="agenda">{agenda}</nav></header>
<main id="deck">{''.join(slides)}</main>
<footer class="deck-footer"><button class="nav-btn" id="prevBtn">← Prev</button><div class="deck-counter"><b id="slidePart">Introduction</b> · Slide <span id="slideNum">1</span> / <span id="slideTotal">1</span></div><button class="nav-btn primary" id="nextBtn">Next →</button></footer>
<div id="tmr" class="tmr" hidden><div class="tv">00:00</div><button data-t="pause">Pause</button><button data-t="plus">+1 min</button><button data-t="close">✕</button></div>
<div id="sb" class="sb" hidden><div class="sbh"><b>Team scoreboard</b><button data-sbx>✕</button></div><div class="sbl"></div><div class="row"><button class="btn" data-sbadd>+ Team</button><button class="btn" data-sbreset>Reset</button></div></div>
<script>const DATA={json.dumps(DATA)};</script><script>{JS}</script></body></html>'''
open('S3_taking_phone_messages_sample.html', 'w').write(page)
print('slides', len(slides), 'bytes', len(page))
