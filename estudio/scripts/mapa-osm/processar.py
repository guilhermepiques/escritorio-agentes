import json, math, re, sys, unicodedata
LAT0, LON0 = -23.5614, -46.6559
KX = 111.32 * math.cos(math.radians(LAT0)); KY = 110.57
def P(g): return [((p['lon']-LON0)*KX, (p['lat']-LAT0)*KY) for p in g]
def dp(pts, tol):
    if len(pts) < 3: return pts
    (x1,y1),(x2,y2) = pts[0], pts[-1]
    dx, dy = x2-x1, y2-y1; L = math.hypot(dx,dy) or 1e-9
    imax, dmax = 0, 0
    for i in range(1, len(pts)-1):
        x,y = pts[i]
        d = abs(dy*x - dx*y + x2*y1 - y2*x1)/L if L>1e-9 else math.hypot(x-x1,y-y1)
        if d > dmax: imax, dmax = i, d
    if dmax > tol: return dp(pts[:imax+1], tol)[:-1] + dp(pts[imax:], tol)
    return [pts[0], pts[-1]]
def norm(s): return unicodedata.normalize('NFKD', s).encode('ascii','ignore').decode().lower()
GRANDES = ['paulista','marginal','radial leste','23 de maio','bandeirantes','anchieta','imigrantes','alcantara machado','dutra','ayrton senna']
def tol_for(pts):
    r = min(math.hypot(x,y) for x,y in pts)
    return 0.02 if r < 15 else (0.06 if r < 40 else 0.15)
def rnd(pts): return [[round(x,2), round(y,2)] for x,y in pts]
out = {'grande': [], 'via': [], 'menor': [], 'rio': [], 'costa': [], 'parque': []}
for f, cls in [('qa','via'),('qb','via'),('qc','menor')]:
    for e in json.load(open(f+'.json',encoding='utf8'))['elements']:
        g = e.get('geometry');
        if not g: continue
        nm = norm(e.get('tags',{}).get('name',''))
        c = 'grande' if any(k in nm for k in GRANDES) else cls
        pts = P(g); pts = dp(pts, tol_for(pts))
        out[c].append(rnd(pts))
for e in json.load(open('qd.json',encoding='utf8'))['elements']:
    t = e.get('tags',{}); g = e.get('geometry')
    if not g: continue
    nm = norm(t.get('name',''))
    if t.get('waterway') == 'river':
        if nm.startswith('rio tiete') or nm.startswith('rio pinheiros') or nm == 'rio tamanduatei' or nm in ('rio tiete','rio pinheiros'):
            pts = P(g); out['rio'].append(rnd(dp(pts, 0.03)))
    elif t.get('natural') == 'coastline':
        pts = P(g); out['costa'].append(rnd(dp(pts, 0.08)))
for e in json.load(open('qe.json',encoding='utf8'))['elements']:
    nm = norm(e.get('tags',{}).get('name',''))
    if 'area de protecao' in nm: continue
    if e['type']=='way': rings=[e['geometry']]
    else: rings=[m['geometry'] for m in e['members'] if m.get('role')=='outer' and m.get('geometry')]
    # junta os pedaços de anel (relação) por pontas
    segs=[P(r) for r in rings]
    chains=[]
    while segs:
        c=segs.pop(0); mudou=True
        while mudou:
            mudou=False
            for i,s in enumerate(segs):
                if math.dist(c[-1],s[0])<1e-4: c=c+s[1:]; segs.pop(i); mudou=True; break
                if math.dist(c[-1],s[-1])<1e-4: c=c+s[::-1][1:]; segs.pop(i); mudou=True; break
                if math.dist(c[0],s[-1])<1e-4: c=s+c[1:]; segs.pop(i); mudou=True; break
                if math.dist(c[0],s[0])<1e-4: c=s[::-1]+c[1:]; segs.pop(i); mudou=True; break
        chains.append(c)
    for c in chains:
        if len(c)>3: out['parque'].append(rnd(dp(c,0.03)))
# costa: junta segmentos
segs=out['costa']; chains=[]
while segs:
    c=segs.pop(0); mudou=True
    while mudou:
        mudou=False
        for i,s in enumerate(segs):
            if c[-1]==s[0]: c=c+s[1:]; segs.pop(i); mudou=True; break
            if c[0]==s[-1]: c=s+c[1:]; segs.pop(i); mudou=True; break
    chains.append(c)
out['costa']=chains
for k,v in out.items(): print(k, len(v), sum(len(p) for p in v))
print('rios', set())
json.dump(out, open(sys.argv[1],'w'), separators=(',',':'))
