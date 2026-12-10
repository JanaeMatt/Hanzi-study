import pdfplumber,re,json,unicodedata,logging
logging.disable(logging.CRITICAL)
A='/mnt/user-data/attachments/9051f2ac-6683-5bf8-a876-8e0becf502a6/'
M={'⺠':'民','⻅':'见','⻆':'角','⻋':'车','⻑':'長','⻓':'长'}
def fx(s): return ''.join(M.get(c,c) for c in s)
def norm(s): return unicodedata.normalize('NFKC',s)
rows=[];cur=None;stop=False
with pdfplumber.open(A+'d617c1dc-Appendix_Mandarin_Frequency_lists_1-1000.pdf') as pdf:
    for pn,p in enumerate(pdf.pages):
        if pn==0 or stop: continue
        ws=sorted(p.extract_words(),key=lambda w:(round(w['top']/3),w['x0']))
        ws=sorted(p.extract_words(),key=lambda w:(w['top'],w['x0']))
        # group into entries: new entry when a word in col1 (x0<100)
        for w in ws:
            t=fx(norm(w['text']))
            if t.startswith('Retrieved'): stop=True;break
            if t in('Traditional','Simplified','Pinyin','Meaning') and w['top']<50 and pn==1: continue
            x=w['x0']
            col=0 if x<100 else 1 if x<160 else 2 if x<240 else 3
            if col==0:
                cur={'t':t,'s':'','p':'','m':[]};rows.append(cur)
            elif cur is None: continue
            elif col==1: cur['s']+=t
            elif col==2: cur['p']+=(' ' if cur['p'] else '')+t
            else: cur['m'].append(t)
for i,r in enumerate(rows):
    m=' '.join(r['m'])
    m=re.sub(r'\S+:\s*\(file\)','',m)
    m=re.sub(r'\(file\)','',m)
    m=re.sub(r'\s+',' ',m).strip().strip(',').strip()
    r['m']=m;r['rank']=i+1
print(len(rows))
bad=[r for r in rows if not r['s'] or not r['p'] or not r['m']]
print('incomplete',len(bad),bad[:8])
odd=[r for r in rows if re.search(r'[^一-鿿]',r['t']+r['s'])]
print('odd',len(odd),odd[:8])
json.dump(rows,open('wik_words.json','w'),ensure_ascii=False)
print(rows[:3],rows[-2:])
# top chars
chars=[]
txt=open('top.txt').read()
for line in txt.splitlines():
    mm=re.match(r'^\s*(\d+)\s+(\S)\s{2,}(\S.*?)\s{2,}(\S.*)$',line)
    if mm: chars.append({'rank':int(mm.group(1)),'s':mm.group(2),'p':mm.group(3).strip(),'m':mm.group(4).strip()})
print(len(chars),[c['rank'] for c in chars if c['rank']!=chars.index(c)+1][:5])
json.dump(chars,open('top_chars.json','w'),ensure_ascii=False)
print(chars[:2],chars[-2:])
