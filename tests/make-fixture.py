#!/usr/bin/env python3
"""Builds tests/fixture.json, the made-up data used by the automatic checks.
Usage: python3 tests/make-fixture.py <hub.json> tests/fixture.json

Only COURSE CONTENT is taken from the source file (group type, session titles, objectives, lesson plans,
question banks, test papers, reading texts, presentation topics). Everything about people is NEW and
random: trainer, trainees (TRAINEE001 Sara…), marks, absences, badges. Nothing a trainee wrote, no
comment about a trainee, no note, no link, no log is copied.
The script stops without writing if it finds a name from the source, a CEF, a phone number or an email."""
import json, random, re, sys

src, dst = sys.argv[1], sys.argv[2]
S = json.load(open(src, encoding='utf-8'))
R = random.Random(2027)
FIRST = ['Sara', 'Yassine', 'Nadia', 'Omar', 'Hiba', 'Anas', 'Salma', 'Reda', 'Aya', 'Hamza', 'Kawtar', 'Ilyas', 'Rim', 'Adam', 'Lina', 'Zineb', 'Walid', 'Meryem', 'Ayoub', 'Chaimae']

GROUP_KEEP = ['code', 'sample', 'filiere', 'filiereCode', 'niveau', 'annee', 'module', 'moduleCode', 'hours', 'sessionLength', 'color',
              'day', 'time', 'room', 'startDate', 'endDate', 'objectif', 'timetable', 'profile', 'autoLessons', 'level', 'archived', 'archiveUntil']
SESSION_KEEP = ['n', 'hours', 'title', 'objective', 'plannedDate', 'plannedTime', 'room', 'doneDate', 'doneHours', 'prep', 'bank', 'recap',
                'summary', 'hw', 'check', 'prepPack', 'listening', 'dialogue', 'reading', 'video', 'comp', 'draft']
ASSESS_KEEP = ['type', 'format', 'covers', 'afterSession', 'plannedDate', 'plannedTime', 'doneDate', 'paper', 'reading', 'writingTask',
               'talkMin', 'prepMin', 'online', 'proposalSent', 'gradesReturned', 'resultsPosted', 'published']
TOPIC_KEEP = ['n', 'c', 't', 'q']


def pick(o, keys):
    return {k: o[k] for k in keys if k in o}


def rmark(lo, hi, step=0.5):
    return round(round(R.uniform(lo, hi) / step) * step, 2)


out = {'schema': S.get('schema', 2), 'updated': '2027-01-01T00:00:00.000Z', 'year': S.get('year', '2026/2027'),
       'trainer': {'nom': 'DEMO Trainer', 'matricule': '00000', 'grade': 'Trainer', 'dateRecrutement': '2026-01-01', 'diplome': 'Degree',
                   'specialiteOrigine': 'English', 'specialiteAffectation': 'English', 'directionRegionale': 'Demo region',
                   'etablissement': 'Demo institute', 'secteur': 'Demo', 'tel': '', 'wa': '', 'maxWeeklyHours': 36, 'etab': 'demo'},
       'holidays': S.get('holidays', []), 'competences': [], 'perfectionnement': [],
       'formationsAnnee': [{'theme': 'Demo training', 'lieu': 'Demo centre', 'du': '2026-12-21', 'au': '2026-12-25', 'jours': '5', 'recup': ''}],
       'activites': [], 'todos': [{'id': 'todo-demo', 'text': 'Demo task for the tests', 'due': '2026-12-20', 'status': 'open'}],
       'events': [], 'etabs': [{'id': 'demo', 'name': 'Demo institute', 'city': 'Demo city', 'dr': 'Demo region'}], 'groups': [], 'library': [], 'alumni': []}

tn = 0
for sg in S.get('groups', []):
    g = pick(sg, GROUP_KEEP)
    g['id'] = sg['code'].lower()
    g['etab'] = 'demo'
    n = len([s for s in sg.get('students', []) if not s.get('demo')]) or 20
    st = []
    for i in range(n):
        tn += 1
        tid, fn = 'T%03d' % tn, FIRST[tn % len(FIRST)]
        st.append({'id': tid, 'cef': tid, 'nom': 'TRAINEE%03d' % tn, 'prenom': fn, 'name': 'TRAINEE%03d %s' % (tn, fn), 'code': 'C%03dX' % tn, 'dob': '2006-01-01', 'zipgradeId': str(4001 + i)})
    st.append({'id': 'demo-' + g['id'], 'demo': True, 'nom': 'DEMO', 'prenom': 'Trainee', 'name': 'DEMO Trainee', 'cef': '2000010100000'})
    g['students'] = st
    g['effectif'] = n
    ids = [s['id'] for s in st if not s.get('demo')]
    g['sessions'] = []
    for ss in sg.get('sessions', []):
        s = pick(ss, SESSION_KEEP)
        if s.get('doneDate'):
            s['absents'] = R.sample(ids, R.randint(0, 3))
            s['contentDone'] = ['Demo note on what was covered.']
        g['sessions'].append(s)
    g['assessments'] = []
    for sa in sg.get('assessments', []):
        a = pick(sa, ASSESS_KEEP)
        if sa.get('topics'):
            a['topics'] = [pick(t, TOPIC_KEEP) for t in sa['topics']]
        if (sa.get('analysis') or {}).get('skills'):
            a['analysis'] = {'skills': sa['analysis']['skills']}
        g['assessments'].append(a)
    marks = {}
    for t in ids:
        m = {}
        for a in g['assessments']:
            if a.get('doneDate') and a['type'] in ('CC1', 'CC2'):
                m[a['type'].lower()] = rmark(8, 19)
            elif a.get('doneDate') and a['type'] == 'EFM':
                m['efm'] = rmark(14, 38)
        marks[t] = m
    g['marks'] = marks
    g['participation'] = {t: R.randint(1, 3) for t in R.sample(ids, min(5, len(ids)))}
    g['badges'] = {R.choice(ids): [{'b': 'speaker', 'd': (g['sessions'] or [{}])[0].get('plannedDate', '2026-11-13')}]}
    g['questions'] = [{'id': 'q1', 'sid': ids[0], 'at': '2026-12-01T10:00:00.000Z', 'text': 'Sample question from a trainee?', 'n': None, 'answer': 'Sample answer.', 'answeredAt': '2026-12-01T12:00:00.000Z'}]
    out['groups'].append(g)
    if sg.get('archived'):
        for t in ids[:5]:
            out['alumni'].append({'cef': t, 'name': next(s['name'] for s in st if s['id'] == t), 'records': [{'group': g['code'], 'filiere': g.get('filiere', ''), 'niveau': g.get('niveau', ''),
                                  'module': 'Technical English', 'year': g.get('annee', ''), 'end': g.get('endDate', ''), 'level': '', 'avg': rmark(8, 18, 0.01), 'absences': R.randint(0, 3), 'comment': ''}]})
for L in S.get('library', []):
    lib = pick(L, ['id', 'name', 'filiere', 'filiereCode', 'niveau', 'annee', 'module', 'moduleCode', 'hours', 'sessionLength', 'level', 'color', 'profile', 'objectif', 'at'])
    lib['sessions'] = [pick(s, SESSION_KEEP) for s in L.get('sessions', [])]
    for s in lib['sessions']:
        s.pop('doneDate', None)
    lib['assessments'] = [pick(a, ['type', 'format', 'covers', 'afterSession', 'paper', 'reading', 'writingTask', 'talkMin', 'prepMin']) for a in L.get('assessments', [])]
    out['library'].append(lib)

text = json.dumps(out, ensure_ascii=False)

# ---- stop if anything about a real person is left
bad, names = [], set()
for g in S.get('groups', []):
    for s in g.get('students', []):
        if not s.get('demo'):
            names |= {w for w in re.split(r"[\s'\-]+", '%s %s' % (s.get('nom', ''), s.get('prenom', ''))) if len(w) >= 3}
            if s.get('cef') and str(s['cef']) in text:
                bad.append('CEF')
for a in S.get('alumni', []):
    names |= {w for w in re.split(r"[\s'\-]+", a.get('name', '')) if len(w) >= 3}
names |= {w for w in re.split(r'\s+', S.get('trainer', {}).get('nom', '')) if len(w) >= 3}
names |= {'Zakaria', 'Ghachi', 'Guelmim', 'Melloul'}
names -= set(FIRST) | {'DEMO', 'Trainee'}
for w in names:
    if re.search(r'(?<![A-Za-z])' + re.escape(w) + r'(?![A-Za-z])', text, flags=re.I):
        bad.append('name ' + w)
if re.search(r'[\w.+-]+@[\w-]+\.[\w.]+', text):
    bad.append('email')
if re.search(r'(?<!\d)(?:\+?212|0)[5-7]\d{8}(?!\d)', text):
    bad.append('phone')
if re.search(r'chat\.whatsapp\.com|script\.google\.com', text):
    bad.append('link')
if bad:
    sys.exit('Personal data found, fixture NOT written: ' + ', '.join(sorted(set(bad))[:20]))
open(dst, 'w', encoding='utf-8').write(text)
print('fixture written:', dst, len(text) // 1024, 'KB,', tn, 'made-up trainees')
