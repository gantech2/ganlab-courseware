# -*- coding: utf-8 -*-
import json, os, re, shutil, sys

G8B = r'C:\Users\Administrator\Doubao\chats\2026-12-13\new-chat-1\ganlab-g8b'
G9  = r'C:\Users\Administrator\Doubao\chats\2026-12-13\new-chat-2\ganlab-g9'
OUT = r'C:\Users\Administrator\Doubao\chats\2026-12-13\new-chat-9\tidy'

scan = json.load(open(os.path.join(OUT, 'scan-intro.json'), encoding='utf-8'))
scan += json.load(open(os.path.join(OUT, 'scan-intro-g8b.json'), encoding='utf-8'))

DIV = re.compile(r'<div class="sl" data-title="(\d+)"><img src="assets/(\d+)\.jpg" alt="第 \d+ 页"></div>')

done, skipped, problems = [], [], []
for rec in scan:
    hits = [h for h in rec['hits'] if h['page'] == 2]
    if not hits:
        continue
    lid = rec['id']
    base = G8B if lid.startswith('g8b') else G9
    d = os.path.join(base, lid)
    p = os.path.join(d, 'index.html')
    if not os.path.exists(p):
        problems.append((lid, 'no index.html')); continue
    html = open(p, encoding='utf-8').read()
    matches = list(DIV.finditer(html))
    if len(matches) != rec['total'] - 1:
        problems.append((lid, f'divs={len(matches)} total={rec["total"]}')); continue
    # 找出 002.jpg 那一块的区间
    target = [m for m in matches if m.group(2) == '002']
    if len(target) != 1:
        problems.append((lid, 'no 002 block')); continue
    tstart, tend = target[0].span()
    new_html = html[:tstart] + html[tend:]
    # 重新编号 data-title / alt（按出现顺序）
    seq = [0]
    def repl(m):
        seq[0] += 1
        return f'<div class="sl" data-title="{seq[0]+1}"><img src="assets/{m.group(2)}.jpg" alt="第 {seq[0]+1} 页"></div>'
    new_html = DIV.sub(repl, new_html)
    bak = os.path.join(d, 'index.bak-intro.html')
    if not os.path.exists(bak):
        shutil.copy2(p, bak)
    open(p, 'w', encoding='utf-8', newline='').write(new_html)
    done.append((lid, seq[0] + 1, rec['total']))

print('done', len(done))
print('problems', problems)
print('sample', done[:3])
json.dump([{'id': a, 'pages': b, 'old': c} for a, b, c in done], open(os.path.join(OUT, 'trimmed.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
