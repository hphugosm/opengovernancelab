"""Forenklingsmotoren, versjon 0.3. Finds candidates for simplifying Norwegian laws and regulations.

A signal is positive evidence that something can be done, and each signal leads to ONE kind of proposal. Age is not a signal.
Guards (vern) say what kind of proposal a provision must never get, or what must be answered first.
Life signs (livstegn) say who still uses a provision. Reads slim.json, base.json, outdated.json, rep.json, forms; writes candidates.json.
"""
import json,re,collections,hashlib,sys
from datetime import date
TODAY='2026-12-29'; NOW=2026
CFG=dict(min_years_not_in_force=8,dup_words=45,dup_jaccard=.72,dup_docs=2,fragment_regs=8,fragment_words=700,term_docs=4,long_sentence=60,form_hours=2000,paper_form_hours=20,temporary_years=4,theme_regs=5,dead_refs=3,pillar_docs=40)

S=json.load(open('slim.json')); BASE=json.load(open('base.json')); REP=json.load(open('rep.json')); OUT=json.load(open('outdated.json'))
docs=S['docs']; sec=S['sec']; CH=S['chap']
bid={}
for b in BASE:
    m=re.match(r'(lov|forskrift)/(\d{4}-\d\d-\d\d)(?:-(\d+))?$',b['ref'])
    if m and not b['file'].endswith('-nn.xml'): bid[('law:' if m[1]=='lov' else 'forskrift:')+m[2]+('-'+m[3] if m[3] else '-0' if m[1]=='lov' else '')]=b
for i,d in docs.items():
    b=bid.get(i,{}); d.update(force=b.get('force',''),last=b.get('last_in_force',''),basis=b.get('basis',[]),eea=b.get('eea',''),words=b.get('words',0),misc=b.get('misc',''),year=int(d['lov'][:4]))
    lc=re.search(r'\d{4}',d['last'] or ''); d['changed']=int(lc[0]) if lc else d['year']
bysec={s['id']:s for s in sec}; of=collections.defaultdict(list)
for s in sec: of[s['doc']].append(s)
DECISION=re.compile(r'^(?:delvis |del-)?(?:ikraft|i kraft|iverks|delegering|delegasjon|overføring av (?:myndighet|oppgave)|fordeling av (?:myndighet|ansvar)|instruks|vedtak om|kunngjøring|fastsett|justering|endring|.{0,40}delegering av)|ikrafttred|ikraftset|\bendring(?:er|ar)? i\b',re.I)
AMEND=re.compile(r'\bom (?:midlertidige )?(?:endring|opphevelse|oppheving)|endringslov',re.I)
for d in docs.values(): d['decision']=bool(DECISION.search(d['title'])) ; d['amend']=bool(AMEND.search(d['title']))
# rules whose job is over: the only useful proposal is to clear them away, so the other signals leave them alone
SPENT=set()
TEMP=re.compile(r'\bmidl(?:ertidig|\.)|økonomiske tiltak i møte|omsetningsfall|innreisekarantene|avbrutt permittering',re.I)
for i,d in docs.items():
    if d['kind'] and not d['decision'] and TEMP.search(d['title']) and d['changed']<=NOW-2: SPENT.add(i)
TREATY=re.compile(r'\boverenskomst|konvensjon|\bavtale (?:mellom|med)|\btraktat|protokoll',re.I)
def name(i): d=docs[i]; return re.sub(r'\s*[–-]\s*[\w.]{1,12}$','',d['short'] or d['title'])
def key(q):
    m=re.match(r'(lov|forskrift)/(\d{4}-\d\d-\d\d)(?:-(\d+))?',q); return m and ('law:' if m[1]=='lov' else 'forskrift:')+m[2]+('-'+(m[3] or '0') if m[1]=='lov' else ('-'+m[3] if m[3] else ''))
def rkey(i): return ('L' if i[0]=='l' else 'F')+re.sub(r'^\w+:','',i)+('' if re.search(r'\d{4}-\d\d-\d\d-\d+',i) else '-0')

# ---- life signs -------------------------------------------------------------------------------------------------
life=collections.defaultdict(lambda:dict(refs=0,docs=set(),new=set(),under=set(),forms=0,hours=0.,court=0))
def up(t):
    return [t]+([bysec[t]['doc']] if t in bysec else [])
for ty,f,t,ev in S['edges']:
    if t not in bysec and t not in docs: continue
    fd=bysec[f]['doc'] if f in bysec else f if f in docs else None
    if not fd or fd==(bysec[t]['doc'] if t in bysec else t): continue
    for k in up(t):
        L=life[k]; L['refs']+=1; L['docs'].add(fd)
        if docs[fd]['year']>=NOW-10: L['new'].add(fd)
        if ty=='HJEMLER': L['under'].add(fd)
FORM={}
for l in open('forms/oppgaveregisteret_forms.jsonl'): f=json.loads(l); FORM[f['id']]=f
FL=collections.defaultdict(set)
for l in open('fl/service_law_links_asserted.jsonl'):
    r=json.loads(l); u=r.get('target_eli') or ''; m=re.search(r'eli/(lov|forskrift)/(\d{4})/(\d\d)/(\d\d)/(\d+)',u)
    if not m: continue
    i=('law:' if m[1]=='lov' else 'forskrift:')+f'{m[2]}-{m[3]}-{m[4]}-{m[5]}'
    if i not in docs: continue
    FL[r['from']].add((i,r.get('section_number') or ''))
num={(s['doc'],re.sub(r'\s','',(s['num'] or '')).lower()):s['id'] for s in sec}
for fid,ts in FL.items():
    h=(FORM[fid]['content'].get('hours_per_year') or 0) if fid in FORM else 0
    ks={i for i,_ in ts}|{num[(i,re.sub(r'\s','',n).lower())] for i,n in ts if (i,re.sub(r'\s','',n).lower()) in num}
    for k in ks: life[k]['forms']+=1; life[k]['hours']+=h
try:
    for l in open('court/court_decisions.jsonl'):
        r=json.loads(l); txt=' '.join(map(str,r.get('passages') or []))+(r.get('area') or '')
        for i,d in docs.items():
            n=(name(i) or '').lower()
            if d['kind']=='law' and len(n)>7 and re.search(r'\b'+re.escape(n)+r'\b',txt.lower()): life[i]['court']+=1
except FileNotFoundError: pass

# ---- guards -----------------------------------------------------------------------------------------------------
CORE={'law:1814-05-17-0','law:1999-05-21-30','law:1992-11-27-109'}
RIGHT=re.compile(r'\bhar (?:\w+ ){0,2}rett (?:til|på)|\bhar krav på|\brett til (?:å|nødvendig|gratis)|\bhar rett\b',re.I)
PUNISH=re.compile(r'\bstraffes\b|\bfengsel\b|\bbøter\b|\bbot\b|straffast',re.I)
SAFE=re.compile(r'\b(?:liv og helse|fare for liv|sikkerhet(?:en)? (?:for|til)|brann|eksplosjon|smitt|ulykke|strål|barnets beste|vold|overgrep)',re.I)
EEA=re.compile(r'EØS-avtalen|direktiv|forordning \(E|rådsforordning|\b(?:EF|EU|EØF)\b')
def guards(doc,secs):
    t=' '.join(s['text'] for s in secs); g=[]
    if doc in CORE: g.append('grunnlov')
    if RIGHT.search(t): g.append('rettighet')
    if PUNISH.search(t): g.append('straff')
    if SAFE.search(t): g.append('sikkerhet')
    if docs[doc]['eea'] or EEA.search(docs[doc]['misc'] or '') or EEA.search(docs[doc]['title']): g.append('eos')
    if len(life[doc]['docs'])>=CFG['pillar_docs']: g.append('baerer')
    return g

cand=[]
CLEAR={'aldri_i_kraft','utlopt','aret_er_over','midlertidig','gammelt_vedtak','uten_hjemmel','stille'}
def add(sig,doc,secs,why,quotes,facts=None,extra=None):
    if doc in SPENT and sig not in CLEAR: return
    L=life[secs[0]['id']] if len(secs)==1 else life[doc]
    D=life[doc]
    g=guards(doc,secs or of[doc]); 
    k=hashlib.sha1((sig+doc+''.join(s['id'] for s in secs)+(why if extra else '')).encode()).hexdigest()[:10]
    cand.append(dict(id=k,signal=sig,doc=doc,name=name(doc),title=docs[doc]['title'],kind=docs[doc]['kind'],ministry=(docs[doc]['min'] or ['–'])[0],year=docs[doc]['year'],changed=docs[doc]['changed'],
        sections=[dict(id=s['id'],num=s['num'],title=re.sub(r'^§+\s*[\w\-–. ]*?\.?\s*(?=[A-ZÆØÅ(])','',s['title'] or '')[:90],url=s['url']) for s in secs][:12],
        why=why,quotes=quotes[:6],facts=facts or {},guards=g,also=extra or [],
        life=dict(docs=len(D['docs']),new=len(D['new']),under=len(D['under']),forms=D['forms'],hours=round(D['hours']),court=D['court'],sec_docs=len(L['docs']))))
def cut(t,a,b,pad=110):
    x=max(0,a-pad); y=min(len(t),b+pad); 
    return ('…' if x else '')+re.sub(r'\s+',' ',t[x:y]).strip()+('…' if y<len(t) else '')
MON={m:i+1 for i,m in enumerate('januar februar mars april mai juni juli august september oktober november desember'.split())}
def iso(s):
    m=re.match(r'(\d{1,2})\.? ?(\w+) (\d{4})',s); return m and m[2].lower() in MON and f"{m[3]}-{MON[m[2].lower()]:02}-{int(m[1]):02}"

# ---- signals ----------------------------------------------------------------------------------------------------
def s_never_in_force():
    for i,d in docs.items():
        if d['year']>NOW-CFG['min_years_not_in_force'] or (d['decision'] and d['kind']!='law'): continue
        if not re.search(r'(?:Kongen|departementet) (?:bestemmer|fastset)',d['force'],re.I): continue
        whole=not re.search(r'\d{4}',d['force']); n=NOW-d['year']
        add('aldri_i_kraft',i,[],f"Vedtatt i {d['year']}. {'Loven' if d['kind']=='law' else 'Forskriften'} er {'ikke' if whole else 'bare delvis'} satt i kraft {n} år senere.",[f"I kraft fra: {d['force']}"],dict(whole=whole,years=n))
def s_expired():
    for i,d in docs.items():
        m=re.search(r'\d{4}-\d\d-\d\d\s*[–-]\s*(\d{4}-\d\d-\d\d)',d['force'])
        if m and m[1]<TODAY: add('utlopt',i,[],f"Skulle gjelde til {m[1]}.",[f"I kraft: {d['force']}"],dict(end=m[1])); continue
        if d['kind']=='law' and not re.search('midlertidig',d['title'],re.I): continue
        for s in of[i]:
            if not re.search('kraft|virke|gjeld|varighet|opphev|opphør|tid',(s['title'] or ''),re.I) and len(of[i])>3: continue
            for m in re.finditer(r'\b(gjelder|gjeld|gjelde|varer|opphører(?: å gjelde)?|oppheves|blir oppheva|faller bort)\b (?:bare |kun |likevel )?(?:(?:fram |frem )?til (?:og med )?|den |fra )?(?:den )?(\d{1,2}\. ?\w+ \d{4})(?=[.\n, ]|$)',s['text']):
                e=iso(m[2]); st=max(s['text'].rfind('. ',0,m.start()),s['text'].rfind('\n',0,m.start()))+1; pre=s['text'][st:m.start()]
                if re.match(r'art',s['title'] or '',re.I) or (m[1][:3] in('opp','bli','fal') and not re.search(r'(?:[Ff]orskrift(?:en|a)|[Ll]ov(?:en|a)|[Dd]enne) *$',pre)): continue
                if not e or e>=TODAY or (m[1][:4] in('gjel','vare') and not re.search(r'\btil\b',m[0])): continue
                if re.search(r'\b[Ff]orskrift(?:er)? (?:\d|av|om|nr)|\blov (?:\d|av|om)|§|[Kk]apittel|[Vv]edlegg|\bfor\b|som |punkt|ledd|[Bb]estemmels|[Uu]nntak|[Kk]rav|[Tt]illatels|[Gg]odkjen|[Dd]ispens',pre+s['text'][m.end():m.end()+25]) : continue
                add('utlopt',i,[s],f"Teksten sier at den gjelder til {m[2]}.",[cut(s['text'],*m.span())],dict(end=e)); break
            else: continue
            break
def s_past_year():
    for i,d in docs.items():
        if d['kind']=='law' or d['decision']: continue
        ys=[int(y) for y in re.findall(r'(?<![\d.])(?<!nr\. )(20[0-2]\d|19[4-9]\d)(?!/\d{3}|\d)',re.sub(r'\d{1,2}\. ?\w+ \d{4}|\(E[UØF]+\)[^,;]*|\d{4}/\d+|nr\.? \d+','',d['title']))]
        if ys and max(ys)<=NOW-4 and re.search(r'\bfor\b|\bi\b|året|sesongen',d['title']) and not re.search(r'\bfra\b (?:og med )?\d{4}|etter \d{4}|siden|protokoll|konvensjon|avtale|kode|versjon',d['title'],re.I) and d['changed']<=max(ys)+2:
            add('aret_er_over',i,[],f"Tittelen gjelder {max(ys)}, og det året er over.",[d['title']],dict(end=str(max(ys))))
def s_temporary():
    done={c['doc'] for c in cand if c['signal'] in('utlopt','aret_er_over')}
    for i,d in docs.items():
        if i in SPENT and i not in done and re.search('midl',d['title'],re.I) and d['year']<=NOW-CFG['temporary_years'] and not d['amend']:
            add('midlertidig',i,[],f"Kalles midlertidig, men har stått i {NOW-d['year']} år.",[d['title']],dict(years=NOW-d['year'],changed=d['changed']))
_CAR={}
def s_no_basis():
    for i,d in docs.items():
        if d['kind']=='law' or not d['basis']: continue
        ks={key(q) for q in d['basis']}-{None}
        if not ks or any(k in docs or k.startswith('forskrift') and k in docs for k in ks): continue
        gone=[(k,REP[rkey(k)]) for k in ks if rkey(k) in REP]
        if len(gone)<len(ks): continue
        y=max(v[0] for _,v in gone); last=max(gone,key=lambda g:g[1][0])
        byid=(last[1][1] if last[1][1] in docs else None) ; carried=None
        if byid in _CAR: carried=_CAR[byid]
        for s0 in ([] if byid in _CAR else of.get(byid,[])):
            if not re.search(r'overgang|ikraft|opphev|i kraft|slutt|forskrift',(s0['title'] or ''),re.I) or 'orskrift' not in s0['text']: continue
            m=re.search(r'[^.\n]{0,140}[Ff]orskrift\w*[^.\n]{0,160}(?:gjelder|gjeld|består|står ved lag|opprettholdes|virkning)[^.\n]{0,120}\.?',s0['text'])
            if m and re.search(r'overgang|ikraft|opphev|i kraft|slutt|forskrift',(s0['title'] or ''),re.I) and re.search(r'medhold|hjemmel|heimel|gitt|gjeve|fastsatt|fastsett|etter lov',m[0]) and not re.search(r'kan i forskrift|kan gi forskrift|skal gjelde for|ikke skal gjelde',m[0]): carried=dict(num=s0['num'],url=s0['url'],text=m[0].strip()); break
        _CAR[byid]=carried
        add('uten_hjemmel' if not d['decision'] and not re.search('delegering|delegasjon|myndighet',d['title']+d['short'] if d['short'] else d['title'],re.I) else 'gammelt_vedtak',i,[],f"{'Loven' if last[0][0]=='l' else 'Regelen'} {'forskriften' if not d['decision'] else 'vedtaket'} bygger på, ble vedtatt opphevet i {y}."+(' Den nye loven sier at gamle forskrifter gjelder videre.' if carried else ''),[(last[1][3] or '')[:260]],dict(repealed=y,by=last[1][1],by_title=last[1][2],law=sorted(ks),carried=carried))
BODIES=[(r'fylkesmann(?:en|a)?|fylkesmenn(?:ene|a)?','Fylkesmannen','Statsforvalteren',2021),(r'l[iy]gningskontor\w*|likningskontor\w*|fylkesskattekontor\w*','Ligningskontoret og fylkesskattekontoret','Skattekontoret',2008),(r'(?:fylkes)?trygdekontor\w*|rikstrygdeverket','Trygdekontoret og Rikstrygdeverket','Nav',2006),(r'aetat|arbeidskontor(?:et)?','Aetat og arbeidskontoret','Nav',2006),(r'herredsrett\w*|byrett\w*','Herredsretten og byretten','Tingretten',2002),(r'kredittilsyn\w*','Kredittilsynet','Finanstilsynet',2009),(r'oljedirektorat\w*','Oljedirektoratet','Sokkeldirektoratet',2024),(r'petroleumstilsyn\w*','Petroleumstilsynet','Havindustritilsynet',2024),(r'statens forurensningstilsyn|direktoratet for naturforvaltning','SFT og Direktoratet for naturforvaltning','Miljødirektoratet',2013),(r'post- og teletilsyn\w*','Post- og teletilsynet','Nasjonal kommunikasjonsmyndighet',2015),(r'toll- og avgiftsdirektorat\w*','Toll- og avgiftsdirektoratet','Tolldirektoratet',2016),(r'sosial- og helsedirektorat\w*','Sosial- og helsedirektoratet','Helsedirektoratet',2008),(r'(?:statens )?næringsmiddeltilsyn\w*|dyrehelsetilsyn\w*|fiskeridirektoratets kontrollverk','Næringsmiddeltilsynet og Dyrehelsetilsynet','Mattilsynet',2004),(r'fylkesnemnd\w* for (?:barnevern|sosiale)[\w ]*','Fylkesnemnda for barnevern','Barneverns- og helsenemnda',2023),(r'(?:kommunale? )?skatteoppkrever\w*|kommunekasserer\w*','Skatteoppkreveren i kommunen','Skatteetaten',2020),(r'fylkeslege\w*','Fylkeslegen','Statsforvalteren',2003)]
_ANY=re.compile('|'.join(r for r,_,_,_ in BODIES),re.I)
def s_gone_body():
    for i,d in docs.items():
        if d['decision'] or d['amend'] or i in CORE or TREATY.search(d['title']) or re.search(r'omorganisering|fullmakt til|retningslinjer om opprettelse',d['title'],re.I): continue
        hit=collections.defaultdict(list)
        for s in of[i]:
            if re.search(r'overgang|ikraft|opphev|endring',(s['title'] or ''),re.I): continue
            if not _ANY.search(s['text']) or re.search(r'oppheves følgende|blir desse forskriftene|følgende .{0,40}oppheves|erstatte[rs]',s['text'][:300]): continue
            for rx,old,new,y in BODIES:
                m=re.search(r'(?<![\w-])(?:'+rx+r')(?!\w)',s['text'],re.I)
                if m and not re.search(r'tidligere|dåverende|fram til|frem til|før '+str(y),s['text'][max(0,m.start()-60):m.end()+40],re.I) and new.lower() not in s['text'].lower(): hit[(old,new,y)].append((s,m))
        for (old,new,y),hs in hit.items():
            add('borte_organ',i,[h[0] for h in hs],f"Gir {old} en oppgave. Oppgaven ligger nå hos {new} (fra {y}).",[cut(s['text'],*m.span()) for s,m in hs],dict(old=old,new=new,since=y,sections=len(hs)),[old])
def s_dead_refs():
    by=collections.defaultdict(list)
    for r in OUT: by[r['document_id']].append(r)
    for i,rs in by.items():
        if i not in docs or re.search(r'ikrafttre',docs[i]['title'],re.I) or docs[i]['decision'] or docs[i]['amend'] or len(rs)<CFG['dead_refs']: continue
        ss=[bysec[r['section_id']] for r in rs if r['section_id'] in bysec]; ss=list({s['id']:s for s in ss}.values())
        add('dode_henvisninger',i,ss,f"{len(rs)} henvisninger går til regler som er opphevet eller borte.",[f"«{r['citation']}»: {re.sub(chr(10),' ',(r['evidence'] or {}).get('words','ikke i lovdatasettet'))[:170]}" for r in rs],dict(n=len(rs),per_section=round(len(rs)/max(1,len(of[i])),2)))
SKIP=re.compile(r'ikraft|i kraft|iverks|overgang|endring|opphev|definisjon',re.I)
W=re.compile(r'[a-zæøå]+|\d+(?:[.,]\d+)?',re.I)
def dup_groups():
    import random
    toks={}; 
    for s in sec:
        d=docs[s['doc']]
        if d['decision'] or d['amend'] or SKIP.search(s['title'] or '') or re.match(r'(?:artikkel|art)\b',s['title'] or '',re.I): continue
        w=[x.lower() for x in W.findall(s['text'])]
        if len(w)<CFG['dup_words'] or len(w)>900: continue
        n=['#' if x[0].isdigit() else x for x in w]
        toks[s['id']]=(frozenset(zip(n,n[1:],n[2:])),[x for x in w if x[0].isdigit()])
    df=collections.defaultdict(list)
    R=random.Random(7); P=(1<<61)-1; H=[(R.randrange(1,P),R.randrange(P)) for _ in range(48)]
    band=collections.defaultdict(list)
    import numpy as np, zlib
    AA=np.array([a&0xffffffff|1 for a,_ in H],dtype=np.uint64); BB=np.array([b&0xffffffff for _,b in H],dtype=np.uint64)
    for i,(sh,_) in toks.items():
        hs=np.array([zlib.crc32(' '.join(x).encode()) for x in sh],dtype=np.uint64); mh=(((hs[:,None]*AA+BB)>>np.uint64(16))&np.uint64(0xffffffff)).min(0).tolist()
        for b in range(0,48,4): band[(b,*mh[b:b+4])].append(i)
    par={}
    def f(x):
        while par.setdefault(x,x)!=x: par[x]=par[par[x]]; x=par[x]
        return x
    seen=set(); J={}
    for v in band.values():
        for a in range(min(len(v),60)):
            for b in range(a+1,min(len(v),60)):
                p=(v[a],v[b])
                if p in seen: continue
                seen.add(p); A,B=toks[p[0]][0],toks[p[1]][0]; j=len(A&B)/len(A|B)
                if j>=CFG['dup_jaccard']: J[p]=j; par[f(p[0])]=f(p[1])
    G=collections.defaultdict(list)
    for x in list(par): G[f(x)].append(x)
    return [g for g in G.values()],toks,J
NUM=dict(en=1,ett=1,ei=1,to=2,tre=3,fire=4,fem=5,seks=6,sju=7,syv=7,åtte=8,ni=9,ti=10,tolv=12,fjorten=14,tjue=20,tretti=30)
UNIT=dict(uke='uke',dag='dag',måned='måned',år='år',prosent='prosent',pst='prosent',kron='kroner',time='time',virkedag='virkedag',arbeidsdag='arbeidsdag')
def lim(s):
    t=re.sub(r'(?<=\d)[\s\u00a0](?=\d{3}\b)','',s['text'].lower()).replace('\u00a0',' ').replace('%',' prosent'); t=re.sub(r'(\d+) (\d)/(\d)',lambda m:str(int(m[1])+int(m[2])/max(1,int(m[3]))).replace('.',','),t)
    o=[]
    for a,b in re.findall(r'\b(\d+(?:,\d+)?|'+'|'.join(NUM)+r')\s+(virkedag|arbeidsdag|uke|dag|måned|år|prosent|pst|kron|time)(?:er|ar|a|en|et|r|s)?\b',t): o.append((str(NUM.get(a,a)),UNIT[b]))
    return tuple(sorted(o))
def stem(t): return re.sub(r'\W+',' ',re.sub(r'\d+','',t.lower())).strip()
def s_duplicates():
    G,toks,J=dup_groups()
    share=collections.defaultdict(list); 
    for g in G:
        one={}
        for x in g: one.setdefault(bysec[x]['doc'],x)
        ds=sorted(one)
        if len(ds)<2: continue
        for a in range(len(ds)):
            for b in range(a+1,len(ds)): share[(ds[a],ds[b])].append((one[ds[a]],one[ds[b]]))
    n=collections.Counter({k:sum(1 for s in v if len(s['text'].split())>=CFG['dup_words']) for k,v in of.items()})
    par={}
    def f(x):
        while par.setdefault(x,x)!=x: par[x]=par[par[x]]; x=par[x]
        return x
    for (a,b),v in share.items():
        if len(v)>=3 and len(v)/max(1,min(n[a],n[b]))>=.35: par[f(a)]=f(b)
    fam=collections.defaultdict(set)
    for x in list(par): fam[f(x)].add(x)
    inf={}
    for ds in fam.values():
        for d in ds: inf[d]=id(ds)
        stems={stem(docs[d]['title']) for d in ds}
        ps=[(k,v) for k,v in share.items() if k[0] in ds and k[1] in ds]
        dupe={x for _,v in ps for p in v for x in p}; best=max(ps,key=lambda q:len(q[1]))
        words=sum(len(bysec[x]['text'].split()) for x in dupe); ex=max(best[1],key=lambda p:-abs(len(bysec[p[0]]['text'].split())-90)); A,B=bysec[ex[0]],bysec[ex[1]]
        if len(stems)<=max(1,len(ds)//3): sig='arsversjoner'
        elif len({stem(name(d)) for d in ds})<2 or (len(ds)==2 and all(re.search(r'midl|20[12]\d',docs[d]['title']+name(d)) for d in ds)): sig='arsversjoner'
        else: sig='samme_regel'
        top=sorted(ds,key=lambda d:(docs[d]['kind']!='law',-len(life[d]['docs']),d))
        A,B=(A,B) if docs[A['doc']]['kind']=='law' or docs[B['doc']]['kind']!='law' else (B,A)
        mins={(docs[d]['min'] or ['–'])[0] for d in ds}
        if sig=='arsversjoner': continue
        add(sig,A['doc'],[A],f"{len(ds)} regelverk har mange paragrafer som er nesten like. {len(dupe)} paragrafer til sammen.",[re.sub(r'\s+',' ',A['text'])[:420]],dict(n=len(ds),sections=len(dupe),words=words,ministries=len(mins),pair=len(best[1])),
            [dict(doc=B['doc'],name=name(B['doc']),num=B['num'],url=B['url'],text=re.sub(r'\s+',' ',B['text'])[:420])]+[dict(doc=d,name=name(d)) for d in top if d not in(A['doc'],B['doc'])][:14])
    # single rules with different limits
    seen=set()
    for g in G:
        one={}
        for x in g: one.setdefault(bysec[x]['doc'],bysec[x])
        ss=sorted(one.values(),key=lambda s:(docs[s['doc']]['kind']!='law',-len(life[s['doc']]['docs'])))
        if len(ss)<2 or len({lim(s) for s in ss})<2 or len({stem(docs[s['doc']]['title']) for s in ss})<2: continue
        # only the limits differ in value, not in how many there are
        if len({tuple(sorted(u for _,u in lim(s))) for s in ss})>1 or re.search(r'studiepoeng|krigsskade|A Fremragende',ss[0]['text']) or re.search(r'\b20[12]\d\b',' '.join(docs[s['doc']]['title'] for s in ss)): continue
        s0=ss[0]; ss=[s0]+[x for x in ss[1:] if lim(x)!=lim(s0)]
        if re.search(r'rente(?:n|r)? (?:på|settes)',s0['text']): continue
        add('ulike_tall',s0['doc'],[s0],f"Nesten samme regel står i {len(ss)} regelverk, med ulike frister eller grenser.",[re.sub(r'\s+',' ',s0['text'])[:420]],dict(n=len(ss),limits=[' '.join(q) for q in lim(s0)],differs=sorted({' '.join(q) for x in ss for q in lim(x)}-set.intersection(*[{' '.join(q) for q in lim(x)} for x in ss]))),[dict(doc=s['doc'],name=name(s['doc']),num=s['num'],url=s['url'],text=re.sub(r'\s+',' ',s['text'])[:420],limits=[' '.join(q) for q in lim(s)]) for s in ss[1:8]])
PAPER=re.compile(r'\b(?:i (?:to|tre|fire|fem|2|3|4|5) eksemplar(?:er)?|telefaks|telefax|telegram|teleks|rekommandert(?:e)?(?: brev| sending| post)?|på papir|papirutgave|papirskjema|personlig (?:fram|frem)møte|mikrofilm\w*|diskett\w*|egenhendig underskr\w*|original(?:e)? (?:dokument|vitnemål|attest)\w*|bekreftet (?:kopi|avskrift)|bekreftede (?:kopier|avskrifter)|vanlig post)\b',re.I)
def s_paper():
    for i,d in docs.items():
        if d['decision'] or d['amend']: continue
        hs=[(s,m) for s in of[i] if (m:=PAPER.search(s['text'])) and not re.match(r'§?\s*(?:art|lk-|eøsl|ctt)',s['title'] or '',re.I) and s['doc'] not in CORE and not re.search(r'sendt inn på papir|tastatur|elektronisk|digital|like betryggende|annen betryggende|kan kreve[^.]{0,60}papir|direktiv|forordning|tømmermann|om bord',s['text'],re.I)]
        if hs: add('papirkrav',i,[h[0] for h in hs],f"Krever papir eller en gammel måte å sende på: «{hs[0][1][0].lower()}». Teksten nevner ikke noe digitalt valg.",[cut(s['text'],*m.span()) for s,m in hs],dict(sections=len(hs),words=sorted({m[0].lower() for _,m in hs})))
FVL=re.compile(r'(?:^|(?<=[.\n]))[^.\n]{0,80}\b(?:[Ff]orvaltningslov(?:en|a)|[Oo]ffent(?:lig|leg)(?:hets)?lov(?:en|a)|[Aa]rkivlov(?:en|a))[^.\n]{0,60}?\b(?:gjelder|gjeld|kommer til anvendelse|får anvendelse)\b[^.\n]{0,160}\.',re.M)
def s_repeats_general():
    for i,d in docs.items():
        if d['decision'] or d['amend']: continue
        for s in of[i]:
            m=FVL.search(s['text'])
            if m and not re.search(r'\bikke\b|ikkje|unntak|likevel|med de særreg|med mindre|dersom|når|privat|tilsvarende|så langt|særlig|dei særreg|også for|bare|berre|men\b|supplerer|ellers|dessuten|med dei|kapittel|§|aksjeselskap|nemnd|kommisjon|kyrkj|kirke|stiftels|representant|styret|føretak|foretak|barnehag',m[0]):
                add('gjentar_allmenn_lov',i,[s],"Sier bare at en allmenn lov gjelder. Den gjelder oftest uansett.",[m[0].strip()]); break
STOPW=set('forskrift forskrifter føresegn vedtak norsk norske norges noreg norge enkelte visse andre bruk krav regler bestemmelser fastsettelse tilsyn drift området områder område særlige nærmere statlig statlige offentlig offentlige gjennom innen etter mellom under utenfor innenfor'.split())
def words(t): return {w[:9] for w in re.findall(r'[a-zæøå]{6,}',t.lower()) if w not in STOPW}
def s_fragment():
    by=collections.defaultdict(set)
    for ty,f,t,ev in S['edges']:
        if ty=='HJEMLER' and t in bysec and bysec[t]['doc'] not in CORE and f in docs and not docs[f]['decision'] and not docs[f]['amend'] and f not in SPENT and docs[f]['words']<CFG['fragment_words'] and not re.search(r'\bvern\b|fred|nasjonalpark|reservat|vedtekt|verneplan|gjennomføring|forordning|prioritert|betegnelse|beskyttelsestiltak|sanksjon|avtale|myndighet|utvalgt|sikkerhetssone|stenging|adgang|ferdsel',docs[f]['title'],re.I): by[t].add(f)
    used=set(); opts=[]
    for t,fs in by.items():
        w=collections.defaultdict(set)
        for f in fs:
            for x in words(docs[f]['title']): w[x].add(f)
        for x,g in w.items():
            if CFG['theme_regs']<=len(g)<=40 and len(g)<max(6,.95*len(fs)+1): opts.append((len(g),t,x,g))
    for n,t,x,g in sorted(opts,key=lambda o:(-o[0],o[1],o[2])):
        g2=g-used
        if len(g2)<CFG['theme_regs']: continue
        used|=g2; s=bysec[t]; ex=re.search(r'\b'+x+r'\w*',docs[sorted(g2)[0]]['title'].lower())
        add('mange_sma',s['doc'],[s],f"{len(g2)} korte forskrifter om det samme («{ex[0] if ex else x}») har hjemmel i samme paragraf.",[docs[f]['title'][:140] for f in sorted(g2)][:6],dict(n=len(g2),words=sum(docs[f]['words'] for f in g2),theme=x),[dict(doc=f,name=docs[f]['title'][:120]) for f in sorted(g2)][:14])
EXC=re.compile(r'\b(?:med mindre|likevel|unntak|unntatt|dog|bortsett fra|så langt|i den utstrekning|tilsvarende|uten hensyn til|jf\.)\b',re.I)
def s_hard():
    rows=[]
    for s in sec:
        d=docs[s['doc']]
        if d['decision'] or d['amend'] or d['eea'] or EEA.search(d['misc'] or '') or re.match(r'art',s['title'] or '',re.I) or s['doc'] in CORE or s['doc'] in SPENT or re.search(r'restriktive tiltak|sanksjon',d['title'],re.I) or re.match(r'§?\s*ctt',s['title'] or '') or len(s['text'].split())>1000 or 'Norsk betegnelse' in s['text'] or re.search(r' kr .{0,12}kr ',s['text']) or re.search(r'overgangs',d['title'],re.I) or re.search(r'endring|endringar|definitions|overgang|balanse|oppstillingsplan|resultatregnskap',s['title'] or '',re.I): continue
        ps=[p for p in s['text'].split('\n') if p.strip()]
        sent=[x for p in ps for x in re.split(r'(?<=[a-zæøå)]\.)\s+(?=[A-ZÆØÅ])',p) if len(x.split())>3]
        if not sent or len(s['text'].split())<120: continue
        L=max(sent,key=lambda x:len(x.split())); n=len(L.split()); ex=len(EXC.findall(s['text'])); rf=len(re.findall('§',s['text'])); w=len(s['text'].split())
        if re.search(r'[;:].*[;:].*;|---|skal lyde|endringar',L) or len(re.findall(r'\d',L))>len(L)*.06 or re.search('tariff|sats|tabell|ikraft|definisjon',s['title'] or '',re.I): continue
        rows.append((n/60+ex/8+rf/12+w/900,n,ex,rf,w,s,L))
    rows.sort(key=lambda r:-r[0])
    for sc,n,ex,rf,w,s,L in rows[:300]:
        if n<CFG['long_sentence'] and ex<8: continue
        add('tung_tekst',s['doc'],[s],f"Lengste setning har {n} ord. Paragrafen har {w} ord, {ex} forbehold og {rf} henvisninger.",[re.sub(r'\s+',' ',L)[:520]],dict(longest=n,exceptions=ex,refs=rf,words=w,score=round(sc,2)))
def s_terms():
    T=collections.defaultdict(list)
    for s in sec:
        d=docs[s['doc']]
        if d['decision'] or d['amend']: continue
        t=s['text']
        for m in re.finditer(r'\b[Mm]ed ([a-zæøå][\w\- ]{2,40}?) (?:menes|meiner ein|er meint|forstås|forstår ein) ([^.\n]{15,400})',t):
            T[m[1].strip().lower()].append((s,m[2]))
        if re.search('definisjon|forstås|meint|menes',(s['title'] or '')+t[:200],re.I):
            for m in re.finditer(r'(?:^|\n)\s*(?:[a-zæøå0-9]{1,2}[.)]\s*)?([A-ZÆØÅa-zæøå][\wæøå\- ]{2,40}?)\s?: ([^\n]{15,400})',t): T[m[1].strip().lower()].append((s,m[2]))
    for t,v in T.items():
        byd={}
        for s,x in v: byd.setdefault(s['doc'],(s,x))
        bym=collections.defaultdict(list)
        for q in byd.values(): bym[(docs[q[0]['doc']]['min'] or ['–'])[0]].append(q)
        for mi,one in bym.items():
            ti=[x for x in one if not (docs[x[0]['doc']]['eea'] and EEA.search(docs[x[0]['doc']]['title']))]
            sig=[]
            for _,x in ti:
                b=set(W.findall(x.lower())[:40])
                if not any(len(b&c)/max(1,len(b|c))>=.5 or len(b&c)/max(1,min(len(b),len(c)))>=.8 for c in sig): sig.append(b)
            if len(ti)<CFG['term_docs'] or len(sig)<3 or t in('avtalen','avtale','loven','departementet','tilsynsmyndigheten','kommisjonen','tilsynet','partene','bruk','enhet','godkjent','typegodkjent','omsetning','alvorlig bivirkning') or re.search('universitet|høgskol|høyskol|eksamen|ph.?d',' '.join(docs[q[0]['doc']]['title'] for q in ti[:3]),re.I): continue
            o=sorted(ti,key=lambda q:docs[q[0]['doc']]['kind']!='law'); s0,x0=o[0]
            add('ulike_begrep',s0['doc'],[s0],f"«{t}» er forklart på {len(sig)} ulike måter i {len(ti)} regelverk under samme departement.",[x0[:300]],dict(term=t,n=len(ti),ways=len(sig)),[dict(doc=s['doc'],name=name(s['doc']),num=s['num'],url=s['url'],text=x[:300]) for s,x in o[1:10]])
def s_forms():
    seenf=set()
    for fid,f in FORM.items():
        c=f['content']; h=c.get('hours_per_year') or 0
        paper=(c.get('medium') or '')
        only='papir' in paper.lower() and 'elektronisk' not in paper.lower()
        if h<CFG['form_hours'] and not (only and h>=CFG['paper_form_hours']): continue
        ts=[(i,n) for i,n in FL.get(fid,())]
        if not ts: continue
        fk=f.get('form_number') or fid
        if fk in seenf: continue
        seenf.add(fk)
        i,n=sorted(ts,key=lambda q:(docs[q[0]]['kind']!='law',not q[1]))[0]; s=bysec.get(num.get((i,re.sub(r'\s','',n).lower())))
        nm=f.get('title') or f.get('name') or f.get('form_number')
        nm=nm if isinstance(nm,str) else (nm or {}).get('nb') or f.get('form_number')
        add('tungt_skjema',i,[s] if s else [],(f"Skjemaet tar {round(h):,} timer i året for dem som fyller ut.".replace(',',' ') if h else 'Skjemaet finnes bare på papir.')+(' Det finnes bare på papir.' if only and h else ''),[(f.get('purpose') or '')[:300]],dict(form=nm,form_number=f.get('form_number'),owner=f['owner']['name'],hours=round(h),submissions=c.get('submissions_per_year'),paper_share=c.get('paper_share_pct'),medium=paper,url=f['provenance']['source_uri'],minutes=c.get('minutes_electronic') or c.get('minutes_paper')),[nm])
def s_silent():
    for i,d in docs.items():
        L=life[i]
        if d['decision'] or d['amend'] or d['changed']>NOW-20 or L['docs'] or L['forms'] or L['court'] or i in SPENT or re.search(r'betegnelse|fredning|\bvern\b|ferdsel|våpen|våben|flagg|segl|ordensreg|statutt|medalje|arbeidsmiljø|menneskerett|krigsskade',d['title'],re.I) or 'rettighet' in guards(i,of[i]): continue
        add('stille',i,[],f"Vi finner ingen spor av bruk: ingen regler viser hit, ingen skjemaer bygger på den, og den er ikke endret siden {d['changed']}.",[(of[i][0]['text'][:300] if of[i] else '')])
import time
for fn in (s_silent,s_never_in_force,s_expired,s_past_year,s_temporary,s_no_basis,s_gone_body,s_dead_refs,s_duplicates,s_paper,s_repeats_general,s_fragment,s_hard,s_terms,s_forms):
    t0=time.time(); fn(); print(fn.__name__,round(time.time()-t0,1),end='  ')
print()

if __name__=='__main__':
    old=[i for i,d in docs.items() if d['kind']=='forskrift' and d['changed']<=NOW-31]
    oldlaw=[i for i,d in docs.items() if d['kind']=='law' and d['changed']<=NOW-31]
    lifeout={i:dict(docs=len(L['docs']),new=len(L['new']),under=len(L['under']),forms=L['forms'],court=L['court']) for i in docs for L in [life[i]]}
    json.dump(dict(cfg=CFG,candidates=cand,life=lifeout,old=old,oldlaw=oldlaw),open('candidates.json','w'),ensure_ascii=False)
    c=collections.Counter(x['signal'] for x in cand); print(len(cand),c); print('old regs',len(old),'old laws',len(oldlaw))
