"""Facts the engine reads, once: outdated references, life signs, what each document is. Writes facts.json."""
import json,re,collections,sys,glob,os
sys.path.insert(0,'core/publish'); 
from concurrent.futures import ProcessPoolExecutor
from ogl_publish.steps import outdatedreferences as od
def rd(f): return od.read_file(('nl/'+os.path.basename(f) if '/nl' in f else 'sf/'+os.path.basename(f),open(f,encoding='utf8').read()))
if __name__=='__main__':
    fs=[f for f in glob.glob('x/**/*.xml',recursive=True) if not f.endswith('-nn.xml')]
    with ProcessPoolExecutor(4) as p: files=[r for r in p.map(rd,fs,chunksize=40) if r]
    rows,c=od.find(files,[json.loads(l) for l in open('repeals/repeals.jsonl')])
    rows=[r for r in rows if not r['set_aside']]
    json.dump(rows,open('outdated.json','w'),ensure_ascii=False); print(len(rows),collections.Counter(r['kind'] for r in rows),dict(c))
