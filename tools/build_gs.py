import sys, re, json
"""Build the Apps Script from the template.
Usage: python3 tools/build_gs.py <file with the key> <output.gs> [<ids.json>]
<ids.json> (optional) replaces the Drive folder IDs, e.g. for the SANDBOX copy of the script.
Never print or commit the key or the output file."""
key = open(sys.argv[1]).read().strip()
t = open('tools/Code.template.gs').read()
ops = open('ops.js').read().replace("if (typeof module !== 'undefined') module.exports = HubOps;", "")
if len(sys.argv) > 3:
    ids = json.load(open(sys.argv[3]))
    block = 'const IDS = ' + json.dumps(ids, indent=2) + ';'
    t, n = re.subn(r'const IDS = \{[^}]*\};', lambda m: block, t, count=1)
    assert n == 1, 'IDS block not found'
open(sys.argv[2], 'w').write(t.replace('__KEY__', key).replace('__OPS__', ops))
