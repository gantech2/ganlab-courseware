# -*- coding: utf-8 -*-
import json, re, shutil, os

site = r'C:\Users\Administrator\Doubao\chats\2026-12-13\new-chat\ganlab-restore\site-src\index.html'
rows = json.load(open(r'C:\Users\Administrator\Doubao\chats\2026-12-13\new-chat-9\tidy\trimmed.json', encoding='utf-8'))
newpages = {r['id']: r['pages'] for r in rows}
s = open(site, encoding='utf-8').read()
if not os.path.exists(os.path.join(os.path.dirname(site), 'index.bak-intro.html')):
    shutil.copy2(site, os.path.join(os.path.dirname(site), 'index.bak-intro.html'))

changed = 0
missed = []
for lid, pages in newpages.items():
    pat = re.compile(r'(' + lid + r':\{ch:\d+,sec:\d+,s:)(\d+)(,)')
    m = pat.search(s)
    if m:
        if int(m.group(2)) != pages:
            s = s[:m.start(2)] + str(pages) + s[m.end(2):]
            changed += 1
    else:
        missed.append(lid)
open(site, 'w', encoding='utf-8', newline='').write(s)
print('changed', changed, 'missed', missed)
