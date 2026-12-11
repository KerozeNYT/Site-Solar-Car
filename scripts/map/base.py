"""
The background of the town maps (src/templates/pages.js, routeMap): built-up areas, woods,
vineyards and the road network around the workshop, simplified, in content/zones-base.js. The
page draws the part in view, faintly, under the rivers and the route.

Roads by distance from the workshop (the maps far away are wide: their small roads would only be
noise): motorways, trunk and primary roads everywhere, secondary roads within 70 km, tertiary
roads within 32 km. Woods and built-up areas everywhere (the larger ones far away, the largest
only beyond 75 km: Le Mans, Orléans, Poitiers), vineyards within 40 km (Vouvray, Montlouis).

Open data only: Overture Maps (OpenStreetMap; ODbL / CDLA), s3://overturemaps-us-west-2.
Usage: python scripts/map/base.py   (needs: pyarrow shapely requests)
"""
import json, math, os, sys
from shapely import wkb
from shapely.geometry import LineString, MultiLineString, Polygon, MultiPolygon, box
from shapely.ops import linemerge, unary_union

sys.path.insert(0, os.path.dirname(__file__))
from common import WORKSHOP  # noqa
from overture import scan, REL

BBOX = (-0.62, 46.50, 2.00, 48.06)  # the towns of the pages (scripts/map/towns.py)
OUT = os.path.join(os.path.dirname(__file__), '..', '..', 'content', 'zones-base.js')
WX, WY = WORKSHOP
KX = 111.32 * math.cos(math.radians(47.4))
KY = 110.574


def km(lon, lat):
    return math.hypot((lon - WX) * KX, (lat - WY) * KY)


def far(g):
    """the distance from the workshop to the nearest point of the shape's box (km)"""
    x0, y0, x1, y1 = g.bounds
    cx = min(max(WX, x0), x1)
    cy = min(max(WY, y0), y1)
    return km(cx, cy)


def coords(line):
    out, last = [], None
    for x, y in line.coords:
        p = (round(x, 4), round(y, 4))
        if p != last:
            out.append(p)
        last = p
    return out


def lines_of(g):
    if isinstance(g, LineString):
        return [g]
    if isinstance(g, MultiLineString):
        return list(g.geoms)
    return []


def polys_of(g):
    if isinstance(g, Polygon):
        return [g]
    if isinstance(g, MultiPolygon):
        return list(g.geoms)
    return []


def area_km2(p):
    return p.area * KX * KY


area = box(*BBOX)


def rows(table):
    """the rows of a table, a batch at a time (a wide area does not fit in memory as one list)"""
    for batch in table.to_batches(max_chunksize=100000):
        yield from batch.to_pylist()


# ----------------------------------------------------------------- roads
LIMIT = {'motorway': 1e9, 'trunk': 1e9, 'primary': 1e9, 'secondary': 70, 'tertiary': 32}
TOL = {'motorway': 0.0004, 'trunk': 0.0004, 'primary': 0.0004, 'secondary': 0.0004, 'tertiary': 0.0003}
raw = {k: [] for k in LIMIT}
print(REL)
t = scan(f'{REL}/theme=transportation/type=segment/', BBOX, columns=['subtype', 'class', 'geometry'], clip=True)
for r in rows(t):
    c = r['class']
    if r['subtype'] != 'road' or c not in LIMIT:
        continue
    g = wkb.loads(r['geometry'])
    if not g.intersects(area) or far(g) > LIMIT[c]:
        continue
    raw[c] += lines_of(g)
# the small segments of a road joined into long lines, then simplified (far fewer points)
roads = {}
for c, ls in raw.items():
    merged = linemerge(unary_union(ls))
    roads[c] = [pts for ln in lines_of(merged) for s in lines_of(ln.simplify(TOL[c], preserve_topology=False)) if len(pts := coords(s)) > 1]
print({k: len(v) for k, v in roads.items()})

# ----------------------------------------------------------------- built-up areas, vineyards
urban, vine = [], []
t = scan(f'{REL}/theme=base/type=land_use/', BBOX, columns=['subtype', 'class', 'geometry'], clip=True)
for r in rows(t):
    sub, cls = r['subtype'], r['class']
    is_urban = sub in ('residential', 'developed') or cls in ('residential', 'commercial', 'industrial', 'retail')
    is_vine = cls == 'vineyard'
    if not (is_urban or is_vine):
        continue
    g = wkb.loads(r['geometry'])
    if not g.intersects(area):
        continue
    d = far(g)
    for p in polys_of(g):
        a = area_km2(p)
        if is_vine and (d > 40 or a < 0.02):
            continue
        if is_urban and a < (0.015 if d < 30 else 0.08 if d < 75 else 0.3):
            continue
        s = p.simplify(0.0003 if d < 30 else 0.0006 if d < 75 else 0.001, preserve_topology=False)
        if s.is_empty or not isinstance(s, Polygon):
            continue
        pts = coords(s.exterior)
        if len(pts) > 3:
            (vine if is_vine else urban).append(pts)
print('urban', len(urban), 'vine', len(vine))

# ----------------------------------------------------------------- woods
wood = []
t = scan(f'{REL}/theme=base/type=land/', BBOX, columns=['subtype', 'class', 'geometry'], clip=True)
for r in rows(t):
    if r['subtype'] not in ('forest', 'tree') and r['class'] not in ('forest', 'wood'):
        continue
    g = wkb.loads(r['geometry'])
    if not g.intersects(area):
        continue
    d = far(g)
    for p in polys_of(g):
        if area_km2(p) < (0.05 if d < 30 else 0.4 if d < 75 else 1.5):
            continue
        s = p.simplify(0.0004 if d < 30 else 0.0008 if d < 75 else 0.0014, preserve_topology=False)
        if s.is_empty or not isinstance(s, Polygon):
            continue
        pts = coords(s.exterior)
        if len(pts) > 3:
            wood.append(pts)
print('wood', len(wood))

data = {'roads': roads, 'urban': urban, 'wood': wood, 'vine': vine}
with open(OUT, 'w') as f:
    f.write('// Generated by scripts/map/base.py: the background of the town maps (built-up areas, woods,\n')
    f.write(f'// vineyards, roads; Overture Maps / OpenStreetMap, {REL}), simplified. Do not edit by hand.\n')
    f.write('export default ' + json.dumps(data, separators=(',', ':')) + ';\n')
print(OUT, os.path.getsize(OUT) // 1024, 'KB')
