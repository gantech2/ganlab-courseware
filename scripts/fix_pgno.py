# -*- coding: utf-8 -*-
import json, os
G8B = r'C:\Users\Administrator\Doubao\chats\2026-12-13\new-chat-1\ganlab-g8b'
G9  = r'C:\Users\Administrator\Doubao\chats\2026-12-13\new-chat-2\ganlab-g9'
rows = json.load(open(r'C:\Users\Administrator\Doubao\chats\2026-12-13\new-chat-9\tidy\trimmed.json', encoding='utf-8'))
n = 0
for r in rows:
    base = G8B if r['id'].startswith('g8b') else G9
    p = os.path.join(base, r['id'], 'index.html')
    s = open(p, encoding='utf-8').read()
    old = '>1 / %d</div>' % r['old']
    if old in s:
        s = s.replace(old, '>1 / %d</div>' % r['pages'])
        open(p, 'w', encoding='utf-8', newline='').write(s)
        n += 1
print('patched', n, 'of', len(rows))
