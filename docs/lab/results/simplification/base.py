import json,re,glob,os,collections
DD=re.compile(r'<dd class="([A-Za-z]+)">(.*?)</dd>',re.S)
out=[]
for f in glob.glob('x/**/*.xml',recursive=True):
    s=open(f,encoding='utf8').read(); h,_,b=s.partition('</header>'); d=dict(DD.findall(h))
    clean=lambda v: re.sub(r'\s+',' ',re.sub('<[^>]+>',' ',v or '')).strip()
    r=clean(d.get('refid')); 
    out.append(dict(file=f,ref=r,title=clean(d.get('title')),short=clean(d.get('titleShort')),last_in_force=clean(d.get('lastChangeInForce')),last_by=clean(d.get('lastChangedBy')),force=clean(d.get('dateInForce')),basis=re.findall(r'href="([^"]+)',d.get('basedOn','')),eea=clean(d.get('eeaReferences')),ministry=clean(d.get('ministry')),misc=clean(d.get('miscInformation')),applies=clean(d.get('appliesTo')),keys=list(d),words=len(clean(b).split()),lang=re.search(r'<html[^>]*lang="(\w+)',s).group(1)))
json.dump(out,open('base.json','w'),ensure_ascii=False)
print(len(out),collections.Counter(k for o in out for k in o['keys'] ).most_common(40))
