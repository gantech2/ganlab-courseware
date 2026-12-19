# -*- coding: utf-8 -*-
import json, os, re
from pptx import Presentation

ROOT = r'D:\甘的实验室互动课件'
CN2NUM = {'七':7,'八':8,'九':9,'十':10,'十一':11,'十二':12,'十三':13,'十四':14,'十五':15,'十六':16,'十七':17,'十八':18,'十九':19,'二十':20,'二十一':21,'二十二':22}

def walk(shapes, buf):
    for sh in shapes:
        try:
            if sh.shape_type == 6:
                walk(sh.shapes, buf); continue
        except Exception: pass
        try:
            if sh.has_text_frame: buf.append(sh.text_frame.text)
        except Exception: pass
        try:
            if getattr(sh, 'has_table', False):
                for row in sh.table.rows:
                    for cell in row.cells: buf.append(cell.text)
        except Exception: pass

items = []
for base, dirs, files in os.walk(os.path.join(ROOT, '八年级下册')):
    for name in sorted(files):
        if not name.lower().endswith('.pptx'): continue
        m = re.match(r'^第(.+)章', name)
        if m and m.group(1) in CN2NUM:
            items.append((f'g8b{CN2NUM[m.group(1)]:02d}99', os.path.join(base, name))); continue
        m = re.match(r'^(\d+)\.(\d+)', name)
        if m:
            items.append((f'g8b{int(m.group(1)):02d}{int(m.group(2)):02d}', os.path.join(base, name)))
print('mapped', len(items), flush=True)
res = []
for i, (lid, path) in enumerate(items, 1):
    rec = {'id': lid, 'file': os.path.basename(path), 'total': 0, 'hits': []}
    try:
        prs = Presentation(path)
        rec['total'] = len(prs.slides)
        for idx, slide in enumerate(prs.slides, 1):
            buf = []; walk(slide.shapes, buf)
            t = '\n'.join(buf); flat = re.sub(r'\s+', '', t)
            kind = None
            if '致老师同学' in flat: kind = '致老师同学'
            elif '免责声明' in flat and '视频资源' in flat: kind = '致老师同学'
            elif '学习目录' in flat: kind = '学习目录'
            if kind:
                rec['hits'].append({'page': idx, 'kind': kind, 'snip': re.sub(r'\s+', ' ', t).strip()[:70]})
        print(f'[{i}/{len(items)}] {lid} total={rec["total"]} hits={[(h["page"],h["kind"]) for h in rec["hits"]]}', flush=True)
    except Exception as e:
        print(f'[{i}/{len(items)}] {lid} ERROR {e}', flush=True); rec['error'] = str(e)
    res.append(rec)
out = r'C:\Users\Administrator\Doubao\chats\2026-12-13\new-chat-9\tidy\scan-intro-g8b.json'
json.dump(res, open(out, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
print('DONE', out)
