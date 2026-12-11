"""
Road routes from the towns around to the workshop, for the local pages (content/zones-data.js):
distance by road, driving time without traffic, direction, the main roads taken and the route
itself (simplified, for the map of each page), computed on the Overture Maps road network
(OpenStreetMap data). Town centres = Overture locality points. Also the rivers of the area for
those maps (content/zones-rivers.js).

Far from Vouvray (Blois, Angers, Le Mans, Orléans, Poitiers) only the main roads are kept: every
road near the workshop and near each town, the motorways, trunk, primary and secondary roads
elsewhere.

The road data is the newest Overture release (scripts/map/overture.py): a new run may move a
figure by a few hundred metres, as the map itself changes. After a run, read the diff of
content/zones-data.js: the words of content/zones.js name the roads of each route.

Usage: python scripts/map/towns.py   (needs: numpy pyarrow shapely requests; about 10 minutes)
"""
import heapq, json, math, os, re, sys, time
import numpy as np
import pyarrow as arrow
import pyarrow.compute as pc
from shapely import wkb
from shapely.geometry import LineString

sys.path.insert(0, os.path.dirname(__file__))
from common import WORKSHOP  # noqa
from overture import scan, REL

TOWNS = [
    'Tours', 'Joué-lès-Tours', 'Saint-Cyr-sur-Loire', 'Saint-Pierre-des-Corps', 'Saint-Avertin', 'Chambray-lès-Tours',
    'La Riche', 'Fondettes', 'Montlouis-sur-Loire', 'Amboise', 'Rochecorbon', 'Vernou-sur-Brenne', 'Monnaie', 'Parçay-Meslay',
    'Blois', 'Angers', 'Ballan-Miré', 'Luynes', 'Nazelles-Négron', 'Château-Renault', 'Bléré', 'Veigné', 'Montbazon', 'Loches',
    'Noizay', 'Reugny', 'Chançay', 'Notre-Dame-d\'Oé', 'Chanceaux-sur-Choisille', 'Mettray', 'Saint-Martin-le-Beau', 'Véretz',
    'Larçay', 'Azay-sur-Cher', 'Esvres', 'Langeais', 'Pocé-sur-Cisse', 'Limeray',
    # December 2026: the communes around Vouvray and the Touraine
    'La Ville-aux-Dames', 'La Membrolle-sur-Choisille', 'Cerelles', 'Nouzilly', 'Saint-Antoine-du-Rocher', 'Villedômer',
    'Auzouer-en-Touraine', 'Saint-Ouen-les-Vignes', 'Athée-sur-Cher', 'Chargé', 'Truyes', 'Cormery', 'La Croix-en-Touraine',
    'Semblançay', 'Savonnières', 'Monts', 'Sorigny', 'Saint-Branchs', 'Artannes-sur-Indre', 'Neuillé-Pont-Pierre',
    'Cinq-Mars-la-Pile', 'Saint-Étienne-de-Chigny', 'Civray-de-Touraine', 'Azay-le-Rideau', 'Sainte-Maure-de-Touraine', 'Chinon',
    'Bourgueil', 'Descartes',
    # … and the larger towns an hour or so away
    'Montrichard', 'Onzain', 'Vendôme', 'Montoire-sur-le-Loir', 'Château-du-Loir', 'Vineuil', 'Romorantin-Lanthenay', 'Saumur',
    'Châtellerault', 'Le Mans', 'Orléans', 'Poitiers', 'La Flèche',
    # listed on /zones-intervention/ (no page of their own)
    'Lussault-sur-Loire', 'Villandry', 'Rouziers-de-Touraine', 'Charentilly', 'Saint-Genouph', 'Saint-Georges-sur-Cher',
    'Saint-Aignan', 'Mer', 'Contres', 'Ligueil', 'Richelieu', 'Loudun', 'Chenonceaux', 'Saint-Roch', 'Pernay', 'Druye',
]
# the name people use → the name of the place in the data (communes merged since 2016)
ALIAS = {'Montrichard': 'Montrichard Val de Cher', 'Onzain': 'Veuzain-sur-Loire'}
BBOX = (-0.62, 46.50, 2.00, 48.06)
# every road is kept here (the workshop's area) and within NEAR_KM of a town; elsewhere the main roads only
INNER = (0.45, 47.25, 1.05, 47.56)
NEAR_KM = 4
MAIN = {'motorway', 'trunk', 'primary', 'secondary'}
RIVERS = {'La Loire': 'Loire', 'Le Cher': 'Cher', 'L\'Indre': 'Indre', 'La Vienne': 'Vienne', 'La Maine': 'Maine', 'Le Loir': 'Loir', 'La Cisse': 'Cisse', 'La Brenne': 'Brenne',
          'Loire': 'Loire', 'Cher': 'Cher', 'Indre': 'Indre', 'Vienne': 'Vienne', 'Maine': 'Maine', 'Loir': 'Loir', 'Cisse': 'Cisse', 'Brenne': 'Brenne',
          'La Sarthe': 'Sarthe', 'Sarthe': 'Sarthe', 'L\'Huisne': 'Huisne', 'Huisne': 'Huisne', 'Le Clain': 'Clain', 'Clain': 'Clain',
          'La Creuse': 'Creuse', 'Creuse': 'Creuse', 'La Sauldre': 'Sauldre', 'Sauldre': 'Sauldre', 'Le Thouet': 'Thouet', 'Thouet': 'Thouet'}
RIVERS_OUT = os.path.join(os.path.dirname(__file__), '..', '..', 'content', 'zones-rivers.js')
SPEED = {'motorway': 110, 'trunk': 90, 'primary': 70, 'secondary': 60, 'tertiary': 50, 'unclassified': 40, 'residential': 30, 'living_street': 15, 'service': 15}
LAT0 = 47.42
KX, KY = 111320 * math.cos(math.radians(LAT0)), 110574  # metres per degree
OUT = os.path.join(os.path.dirname(__file__), '..', '..', 'content', 'zones-data.js')


def main():
    t0 = time.time()
    print(REL)
    div = scan(f'{REL}/theme=divisions/type=division/', BBOX, columns=['names', 'subtype', 'geometry', 'population'])
    named = {ALIAS.get(t, t): t for t in TOWNS}
    centres = {}
    for r in div.to_pylist():
        n = named.get((r['names'] or {}).get('primary'))
        # several places of a name in a wide area (Vineuil, Chargé, Richelieu): the largest
        if r['subtype'] == 'locality' and n and (n not in centres or (r.get('population') or 0) > (centres[n][2] or 0)):
            g = wkb.loads(r['geometry'])
            if BBOX[0] <= g.x <= BBOX[2] and BBOX[1] <= g.y <= BBOX[3]:
                centres[n] = (g.x, g.y, r['population'])
    centres = {t: centres[t] for t in TOWNS if t in centres}
    print('towns', len(centres), sorted(set(TOWNS) - set(centres)))

    near = [((lon - BBOX[0]) * KX, (lat - BBOX[1]) * KY) for lon, lat, _ in centres.values()]

    seg = scan(f'{REL}/theme=transportation/type=segment/', BBOX, columns=['subtype', 'class', 'geometry', 'connectors', 'routes', 'names', 'bbox'], clip=True)
    print('segments', seg.num_rows, round(time.time() - t0), 's')
    # the roads kept, chosen on the middle of each segment's box before its shape is read
    seg = seg.filter(pc.and_(pc.equal(seg['subtype'], 'road'), pc.is_in(seg['class'], value_set=arrow.array(list(SPEED)))))
    box = seg['bbox'].combine_chunks()
    side = lambda k: pc.struct_field(box, k).to_numpy(zero_copy_only=False).astype(float)
    cx, cy = (side('xmin') + side('xmax')) / 2, (side('ymin') + side('ymax')) / 2
    kept = pc.is_in(seg['class'], value_set=arrow.array(list(MAIN))).combine_chunks().to_numpy(zero_copy_only=False)
    kept = kept | ((cx >= INNER[0]) & (cx <= INNER[2]) & (cy >= INNER[1]) & (cy <= INNER[3]))
    px, py = (cx - BBOX[0]) * KX, (cy - BBOX[1]) * KY
    for a, b in near:
        kept |= (px - a) ** 2 + (py - b) ** 2 < (NEAR_KM * 1000) ** 2
    seg = seg.filter(arrow.array(kept)).drop_columns(['bbox', 'subtype'])
    print('kept', seg.num_rows, round(time.time() - t0), 's')
    # a service road that touches a motorway is the back gate of a rest area, of a toll plaza or of
    # the road works: nobody may join or leave the motorway there (without this, the routes from
    # the north left the A10 at the Monnaie toll plaza, where there is no exit)
    on_motorway = {c['connector_id'] for cons in seg.filter(pc.equal(seg['class'], 'motorway'))['connectors'].to_pylist() for c in cons or []}
    graph, coord = {}, {}
    rows = (r for batch in seg.to_batches(max_chunksize=100000) for r in batch.to_pylist())
    for r in rows:
        if not r['connectors']:
            continue
        if r['class'] == 'service' and any(c['connector_id'] in on_motorway for c in r['connectors']):
            continue
        line = wkb.loads(r['geometry'])
        pts = [((x - BBOX[0]) * KX, (y - BBOX[1]) * KY) for x, y in line.coords]
        loc = LineString(pts)
        refs = sorted({(x.get('ref') or '').replace(' ', '') for x in (r['routes'] or []) if x.get('ref')})
        name = (r['names'] or {}).get('primary') or ''
        label = name or (refs[0] if refs else '')
        cons = sorted(r['connectors'], key=lambda c: c['at'])
        for a, b in zip(cons, cons[1:]):
            d0, d1 = a['at'] * loc.length, b['at'] * loc.length
            if d1 - d0 < 0.01:
                continue
            pa, pb = loc.interpolate(d0), loc.interpolate(d1)
            cost = (d1 - d0) / (SPEED[r['class']] / 3.6)
            ida, idb = a['connector_id'], b['connector_id']
            coord[ida], coord[idb] = (pa.x, pa.y), (pb.x, pb.y)
            e = (cost, d1 - d0, label, refs, r['class'])
            graph.setdefault(ida, []).append((idb,) + e)
            graph.setdefault(idb, []).append((ida,) + e)
    keys = list(coord)
    arr = np.array([coord[k] for k in keys])
    deg = np.array([len(graph.get(k, [])) for k in keys])
    print('graph', len(graph), round(time.time() - t0), 's')

    def nearest(lon, lat):
        p = np.array([(lon - BBOX[0]) * KX, (lat - BBOX[1]) * KY])
        d = ((arr - p) ** 2).sum(1) + (deg < 2) * 1e9
        return keys[int(d.argmin())]

    dst = nearest(*WORKSHOP)
    # one Dijkstra from the workshop (roads are taken both ways)
    dist, prev = {dst: 0.0}, {}
    pq = [(0.0, dst)]
    while pq:
        d, u = heapq.heappop(pq)
        if d > dist.get(u, 1e18):
            continue
        for v, cost, length, label, refs, cls in graph.get(u, []):
            nd = d + cost
            if nd < dist.get(v, 1e18):
                dist[v], prev[v] = nd, (u, length, label, refs, cls)
                heapq.heappush(pq, (nd, v))

    # a town starts from the nearest crossing the workshop can be reached from (the very nearest may
    # be on a few streets cut off from the rest: a car park, a pedestrian centre)
    deg = np.where(np.array([k in dist for k in keys]), deg, 0)
    out = {}
    wx, wy = (WORKSHOP[0] - BBOX[0]) * KX, (WORKSHOP[1] - BBOX[1]) * KY
    for town, (lon, lat, pop) in centres.items():
        src = nearest(lon, lat)
        if src not in prev and src != dst:
            print('no route', town)
            continue
        legs, metres, v = [], 0.0, src
        path = [coord[src]]
        while v != dst:
            u, length, label, refs, cls = prev[v]
            metres += length
            path.append(coord[u])
            if legs and legs[-1]['name'] == label:
                legs[-1]['m'] += length
            else:
                legs.append({'name': label, 'refs': refs, 'cls': cls, 'm': length})
            v = u
        # main roads: named stretches of 400 m or more, in driving order, merged when repeated
        # (a bare European number, « E60 », is the link between two roads: not a step)
        main = []
        for l in legs:
            if l['m'] >= 400 and l['name'] and not re.fullmatch(r'E\d+', l['name']) and (not main or main[-1]['name'] != l['name']):
                main.append({'name': l['name'], 'refs': l['refs'], 'km': round(l['m'] / 1000, 1)})
        tx, ty = (lon - BBOX[0]) * KX, (lat - BBOX[1]) * KY
        bearing = (math.degrees(math.atan2(wx - tx, wy - ty)) + 360) % 360
        crow = math.hypot(wx - tx, wy - ty) / 1000
        # the route, simplified to ~40 m, back in degrees (the map of the page)
        line = LineString(path).simplify(40 if metres < 40000 else 120)
        route = [[round(x / KX + BBOX[0], 5), round(y / KY + BBOX[1], 5)] for x, y in line.coords]
        out[town] = {
            'lon': round(lon, 5), 'lat': round(lat, 5), 'population': pop,
            'roadKm': round(metres / 1000, 1), 'crowKm': round(crow, 1), 'bearing': round(bearing),
            # driving time at the usual speed of each kind of road, without traffic
            'minutes': round(dist[src] / 60),
            # the eight longest stretches, in driving order (a long route keeps its motorways)
            'roads': [main[i] for i in sorted(sorted(range(len(main)), key=lambda i: -main[i]['km'])[:8])],
            'route': route,
        }
        print(f"{town:24s} {metres / 1000:5.1f} km  {[m['name'] for m in main[:6]]}")
    with open(OUT, 'w') as f:
        f.write('// Generated by scripts/map/towns.py: road routes from nearby towns to the workshop\n')
        f.write(f'// (Overture Maps / OpenStreetMap road network, {REL}). Do not edit by hand.\n')
        f.write('export default ' + json.dumps(out, ensure_ascii=False, indent=2) + ';\n')
    rivers()
    print('done', round(time.time() - t0), 's')


def rivers():
    """the rivers of the area (lines), simplified, for the maps of the local pages"""
    water = scan(f'{REL}/theme=base/type=water/', BBOX, columns=['names', 'subtype', 'class', 'geometry'], clip=True)
    from shapely.ops import linemerge
    from shapely.geometry import MultiLineString
    parts = {}
    for r in water.to_pylist():
        name = RIVERS.get((r['names'] or {}).get('primary') or '')
        if not name or r['class'] not in ('river', 'stream', 'canal'):
            continue
        g = wkb.loads(r['geometry'])
        if g.geom_type not in ('LineString', 'MultiLineString'):
            continue
        for ln in getattr(g, 'geoms', [g]):
            parts.setdefault(name, []).append(LineString([((x - BBOX[0]) * KX, (y - BBOX[1]) * KY) for x, y in ln.coords]))
    out = {}
    for name, lines in parts.items():
        merged = linemerge(MultiLineString(lines))
        geoms = [g.simplify(70) for g in getattr(merged, 'geoms', [merged]) if g.length > 1500]
        out[name] = [[[round(x / KX + BBOX[0], 4), round(y / KY + BBOX[1], 4)] for x, y in g.coords] for g in geoms]
        print(f"river {name:8s} {len(geoms)} lines {sum(len(g.coords) for g in geoms)} points")
    with open(RIVERS_OUT, 'w') as f:
        f.write('// Generated by scripts/map/towns.py: the rivers of the area (Overture Maps / OpenStreetMap),\n')
        f.write('// simplified, for the maps of the local pages. Do not edit by hand.\n')
        f.write('export default ' + json.dumps(out, ensure_ascii=False, separators=(',', ':')) + ';\n')


if __name__ == '__main__':
    main()
