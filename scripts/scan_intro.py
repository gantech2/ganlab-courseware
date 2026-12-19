# -*- coding: utf-8 -*-
import json, os, re, sys
from pptx import Presentation

ROOT = r'D:\甘的实验室互动课件'
CN = {7:'七',8:'八',9:'九',10:'十',11:'十一',12:'十二',13:'十三',14:'十四',15:'十五',16:'十六',17:'十七',18:'十八',19:'十九',20:'二十',21:'二十一',22:'二十二'}
CN2NUM = {v:k for k,v in CN.items()}

def walk(shapes, buf):
    for sh in shapes:
        try:
            if sh.shape_type == 6:  # group
                walk(sh.shapes, buf)
                continue
        except Exception:
            pass
        try:
            if sh.has_text_frame:
                buf.append(sh.text_frame.text)
        except Exception:
            pass
        try:
            if getattr(sh, 'has_table', False):
                for row in sh.table.rows:
                    for cell in row.cells:
                        buf.append(cell.text)
        except Exception:
            pass

def slide_text(slide):
    buf = []
    walk(slide.shapes, buf)
    return '\n'.join(buf)

items = []
d = os.path.join(ROOT, '八上课件')
for name in sorted(os.listdir(d)):
    if not name.lower().endswith('.pptx'): continue
    m = re.match(r'^(\d+)\.(\d+)', name)
    if m:
        items.append((f'g8a{int(m.group(1))}{int(m.group(2)):02d}', os.path.join(d, name)))

d = os.path.join(ROOT, '八年级下册')
for name in sorted(os.listdir(d)):
    if not name.lower().endswith('.pptx'): continue
    m = re.match(r'^第(.+)章', name)
    if m and m.group(1) in CN2NUM:
        items.append((f'g8b{CN2NUM[m.group(1)]:02d}99', os.path.join(d, name)))
        continue
    m = re.match(r'^(\d+)\.(\d+)', name)
    if m:
        items.append((f'g8b{int(m.group(1)):02d}{int(m.group(2)):02d}', os.path.join(d, name)))

d = os.path.join(ROOT, '九年级全')
for name in sorted(os.listdir(d)):
    if not name.lower().endswith('.pptx'): continue
    m = re.match(r'^第(\d+)章', name)
    if m:
        items.append((f'g9{int(m.group(1)):02d}099', os.path.join(d, name)))
        continue
    m = re.match(r'^(\d+)\.(\d+)(?:\.(\d+))?', name)
    if m:
        ch = int(m.group(1)); sec = int(m.group(2)) * 10 + (int(m.group(3)) if m.group(3) else 0)
        items.append((f'g9{ch:02d}{sec:03d}', os.path.join(d, name)))

print('mapped', len(items), flush=True)
res = []
for i, (lid, path) in enumerate(items, 1):
    rec = {'id': lid, 'file': os.path.basename(path), 'total': 0, 'hits': []}
    try:
        prs = Presentation(path)
        rec['total'] = len(prs.slides)
        for idx, slide in enumerate(prs.slides, 1):
            t = slide_text(slide)
            flat = re.sub(r'\s+', '', t)
            kind = None
            if '致老师同学' in flat:
                kind = '致老师同学'
            elif '免责声明' in flat and '视频资源' in flat:
                kind = '致老师同学'
            elif '学习目录' in flat:
                kind = '学习目录'
            if kind:
                snip = re.sub(r'\s+', ' ', t).strip()[:70]
                rec['hits'].append({'page': idx, 'kind': kind, 'snip': snip})
        print(f'[{i}/{len(items)}] {lid} total={rec["total"]} hits={[(h["page"],h["kind"]) for h in rec["hits"]]}', flush=True)
    except Exception as e:
        print(f'[{i}/{len(items)}] {lid} ERROR {e}', flush=True)
        rec['error'] = str(e)
    res.append(rec)

out = r'C:\Users\Administrator\Doubao\chats\2026-12-13\new-chat-9\tidy\scan-intro.json'
with open(out, 'w', encoding='utf-8') as f:
    json.dump(res, f, ensure_ascii=False, indent=1)
print('DONE', out)
