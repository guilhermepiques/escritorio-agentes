import shapefile, json, sys
out = sys.argv[1]
r = shapefile.Reader('land/ne_110m_land.shp')
polys = []
for s in r.shapes():
    pts = s.points; parts = list(s.parts) + [len(pts)]
    for a, b in zip(parts[:-1], parts[1:]):
        ring = pts[a:b]
        simp = []
        for x, y in ring:
            p = [round(x, 1), round(y, 1)]
            if not simp or abs(simp[-1][0]-p[0]) + abs(simp[-1][1]-p[1]) > 0.8:
                simp.append(p)
        if len(simp) >= 4: polys.append(simp)
json.dump(polys, open(out, 'w'), separators=(',', ':'))
print(len(polys), sum(len(p) for p in polys))
