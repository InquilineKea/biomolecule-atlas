"""Reproducible derived comparisons of the public DFT archive, no new quantum jobs.
Align all pairs on the common heavy nuclei (proper Kabsch rotation, not reflection).
The file carries per-state source hashes and exact atom ordering assertions.
"""
from pathlib import Path
import hashlib, itertools, json
import numpy as np
ROOT = Path(__file__).resolve().parents[2]
PUB = ROOT / "public"
def read(f): return json.loads(f.read_text())
def digest(f): return hashlib.sha256(f.read_bytes()).hexdigest()
def rnd(x): return np.asarray(x).round(10).tolist()
def fit(a,b,ix):
    a,b=np.array(a),np.array(b)
    ca,cb=a[ix].mean(0),b[ix].mean(0)
    u,_,vt=np.linalg.svd((b[ix]-cb).T@(a[ix]-ca))
    R=u@np.diag([1,1,np.linalg.det(u@vt)])@vt
    t=ca-cb@R
    return R,t
CORES=read(ROOT/'src/data/molecules.core.json')
QUIN=read(ROOT/'src/data/molecules.quinone.json')
CAT={m['id']:m for m in CORES}
CAT.update({m['id']:m for m in QUIN if m['id'] not in CAT})
def state(file, key, symbols, bonds):
    if not file.exists(): return {'accepted':False,'reason':'No archived result'}
    r=read(file)
    extra=1 if key=='neutral' else 0
    # Neither a rejected optimization nor a failed SCF can populate comparisons.
    if not r.get('accepted'):
        return {'accepted':False,'reason':f"Rejected: {r.get('imaginaryModes','unknown')} imaginary mode(s); SCF {'converged' if r.get('scfConverged') else 'unconfirmed'}", 'source':str(file.relative_to(PUB)), 'sha256':digest(file)}
    assert r['scfConverged'] and r['imaginaryModes']==0
    assert r['expected']==len(r['modes'])==3*(len(symbols)+extra)-6
    assert len(r['positions'])==len(symbols)+extra
    if 'elements' in r: assert r['elements']==symbols+(['H'] if extra else [])
    if key!='parent':
        assert r['wavefunctionStable'] and abs(r['spinSquare']-.75)<.05
        assert len(r['spinPopulation'])==len(r['positions'])
    if extra:
        assert r['addedAtom']['element']=='H' and r['addedAtom']['bondedTo']==r['protonatedOxygen']
        assert symbols[r['protonatedOxygen']]=='O'
    return {'accepted':True,'source':str(file.relative_to(PUB)),'sha256':digest(file),'method':r['method'],
            'charge':r['charge'],'multiplicity':r['multiplicity'],'energyHartree':r['energyHartree'],
            'positions':r['positions'],'modes':r['modes'],'spin':r.get('spinPopulation'),
            'spinSquare':r.get('spinSquare'),'symbols':symbols+(['H'] if extra else []),
            'protonatedOxygen':r.get('protonatedOxygen'),
            'bonds':bonds + ([{'a':r['protonatedOxygen'],'b':len(symbols),'order':1}] if extra else [])}
def graph_bonds(m): return {tuple(sorted((b['a'],b['b']))) for b in m['bonds']}
out=[]
for q in QUIN:
    if not q.get('radicalElectrons'): continue
    rid=q['id']; parent=q['provenance']['parent']; p=CAT[parent]
    syms=[a['element'] for a in q['atoms']]
    # Radical generation keeps the parent's order and topology; neutral appends one H.
    assert syms==[a['element'] for a in p['atoms']]
    assert graph_bonds(q)==graph_bonds(p)
    # Radical input retained coordinates from the actual parent (no duplicated element is remapped).
    assert np.max(np.abs(np.asarray([a['pos'] for a in q['atoms']])-np.asarray([a['pos'] for a in p['atoms']]))) < .0001, rid
    states={
      'parent':state(PUB/f'dft/closed/{parent}.json','parent',syms,p['bonds']),
      'gas':state(PUB/f'radicals/{rid}.json','gas',syms,q['bonds']),
      'water':state(PUB/f'dft/water/{rid}.json','water',syms,q['bonds']),
      'neutral':state(PUB/f'dft/neutral/{rid}.json','neutral',syms,q['bonds'])}
    ix=[i for i,x in enumerate(syms) if x!='H']
    transforms={}
    for a,b in itertools.permutations(states,2):
        A,B=states[a],states[b]
        if not A['accepted'] or not B['accepted']: continue
        x,y=np.array(A['positions'][:len(syms)]),np.array(B['positions'][:len(syms)])
        R,t=fit(x,y,ix)
        delta=np.linalg.norm(y@R+t-x,axis=1)
        transforms[a+':'+b]={'r':rnd(R),'t':rnd(t),'heavyRmsd':float(np.sqrt(np.mean(delta[ix]**2))),
                              'commonRmsd':float(np.sqrt(np.mean(delta**2)))}
    out.append({'id':rid,'parent':parent,'name':p['name'],'commonSymbols':syms,'states':states,'transforms':transforms})
target=ROOT/'src/data/quantum.response.json'
target.write_text(json.dumps(out,separators=(',',':'))+'\n')
print('Built',len(out),'scaffolds;',sum(s['accepted'] for q in out for s in q['states'].values()),'accepted states;',target.stat().st_size,'bytes')
