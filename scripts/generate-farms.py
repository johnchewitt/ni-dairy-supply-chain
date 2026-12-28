#!/usr/bin/env python3
"""
Builds the synthetic farm dataset. SYNTHETIC DATA: farm locations, herd sizes and processor
links are modelled, NOT real. The published figures it is scaled to are listed in DATA_SOURCES.md.

Run from the repository root, then keep the farms out of the water:
    git clone https://github.com/martinjc/UK-GeoJSON /tmp/uk-geojson
    pip install numpy shapely basemap-data-hires
    python3 scripts/generate-farms.py /tmp/uk-geojson/json/administrative/ni/lgd.json
    python3 scripts/keep-farms-on-land.py
"""
import json, math, random, csv, sys
from shapely.geometry import shape, Point

random.seed(42)

# ---------- calibration targets (published figures) ----------
TARGETS = {
    "n_farms": 3050,            # dairy farms 2025 (Irish Farmers Journal, from DAERA census)
    "total_cows": 331835,       # dairy cows June 2026 (DAERA census)
    "total_litres": 2.8e9,      # raw milk 2025 (DAERA TIFF release)
    "avg_herd": 109,            # total_cows / n_farms
    "share_herds_over_100": 0.40
}

# ---------- assumptions (to be replaced with real data in funded phase) ----------
# LGD distribution of dairy farms - ASSUMPTION, replace with DAERA census DEA/LGD table
LGD_WEIGHTS = {
    "Mid Ulster": 0.165,
    "Fermanagh and Omagh": 0.150,
    "Armagh Banbridge and Craigavon": 0.130,
    "Newry Mourne and Down": 0.110,
    "Causeway Coast and Glens": 0.100,
    "Mid and East Antrim": 0.090,
    "Derry and Strabane": 0.070,
    "Antrim and Newtownabbey": 0.060,
    "Lisburn and Castlereagh": 0.060,
    "East Coast": 0.050,          # = Ards and North Down in this boundary file
    "Belfast": 0.005,
}
LGD_DISPLAY = {"East Coast": "Ards and North Down", "Derry and Strabane": "Derry City and Strabane"}

# Processor volume shares - ASSUMPTION (Lakeland "nearly half" post-LacPatrick per CMA/IFJ;
# Dale Farm 1,400+ members incl GB; others estimated)
PROCESSORS = {
    "Lakeland Dairies": {"share": 0.42, "colour": "#1f77b4",
        "sites": [("Artigarvan", 54.856, -7.407), ("Newtownards", 54.597, -5.723)]},
    "Dale Farm": {"share": 0.30, "colour": "#d62728",
        "sites": [("Pennybridge, Ballymena", 54.851, -6.260), ("Dunmanbridge, Cookstown", 54.662, -6.722)]},
    "Strathroy Dairy": {"share": 0.10, "colour": "#2ca02c",
        "sites": [("Omagh", 54.615, -7.311)]},
    "Tirlan": {"share": 0.06, "colour": "#9467bd",
        "sites": [("Cross-border collection (to ROI plants)", 54.210, -6.900)]},
    "Leprino Foods": {"share": 0.05, "colour": "#ff7f0e",
        "sites": [("Magheralin", 54.463, -6.248)]},
    "Aurivo": {"share": 0.04, "colour": "#17becf",
        "sites": [("Cross-border collection NW (to ROI plants)", 54.780, -7.550)]},
    "Other/direct": {"share": 0.03, "colour": "#7f7f7f", "sites": []},
}
GRAVITY_LAMBDA_KM = 35.0

# DVO offices (approximate locations) and annual TB herd incidence %, 12 months to October 2026.
# Source: DAERA tuberculosis disease statistics, monthly release for October 2026.
DVOS = {
    "Newtownards": (54.592, -5.691, 14.59, "cited"),
    "Coleraine":   (55.132, -6.664, 12.14, "cited"),
    "Enniskillen": (54.344, -7.631,  9.24, "cited"),
    "Armagh":      (54.350, -6.653, 10.13, "cited"),
    "Dungannon":   (54.508, -6.767,  7.17, "cited"),
    "Newry":       (54.175, -6.340, 11.26, "cited"),
    "Ballymena":   (54.865, -6.280,  8.35, "cited"),
    "Londonderry": (54.997, -7.309,  7.96, "cited"),  # DAERA: Londonderry/Strabane
    "Omagh":       (54.598, -7.300, 10.27, "cited"),
    "Mallusk":     (54.672, -5.983,  7.20, "cited"),
}
NI_TB_INCIDENCE = 10.01  # cited, 12m annual herd incidence
TB_PERIOD = "12 months to October 2026"
NOTE = "ALL FARM RECORDS SYNTHETIC. Calibrated to the DAERA June 2026 census (dairy cows), 2025 milk output and TB statistics to October 2026."

# Illustrative flood-scenario corridors (polylines) - ILLUSTRATIVE ONLY,
# replace with DfI Rivers flood maps in funded phase.
FLOOD_CORRIDORS = {
    "Foyle/Mourne (A5 corridor)": [(54.99, -7.32), (54.60, -7.30), (54.45, -7.30)],
    "Lower Bann": [(55.10, -6.67), (54.87, -6.47), (54.72, -6.45)],
    "Blackwater": [(54.38, -6.85), (54.50, -6.60)],
}
FLOOD_BUFFER_KM = 6.0

def haversine(lat1, lon1, lat2, lon2):
    R = 6371.0
    p1, p2 = math.radians(lat1), math.radians(lat2)
    dp, dl = math.radians(lat2 - lat1), math.radians(lon2 - lon1)
    a = math.sin(dp/2)**2 + math.cos(p1)*math.cos(p2)*math.sin(dl/2)**2
    return 2*R*math.asin(math.sqrt(a))

def dist_to_segment_km(lat, lon, a, b):
    # planar approx good enough at this scale
    kx = 111.32 * math.cos(math.radians(54.6)); ky = 110.57
    px, py = lon*kx, lat*ky
    ax, ay = a[1]*kx, a[0]*ky
    bx, by = b[1]*kx, b[0]*ky
    dx, dy = bx-ax, by-ay
    t = 0 if (dx==dy==0) else max(0, min(1, ((px-ax)*dx+(py-ay)*dy)/(dx*dx+dy*dy)))
    cx, cy = ax+t*dx, ay+t*dy
    return math.hypot(px-cx, py-cy)

# ---------- load LGD polygons ----------
if len(sys.argv) != 2:
    sys.exit(__doc__)
gj = json.load(open(sys.argv[1]))
lgd_geoms = {}
for ft in gj['features']:
    name = ft['properties']['LGDNAME']
    lgd_geoms[name] = shape(ft['geometry'])

def sample_point_in(geom):
    minx, miny, maxx, maxy = geom.bounds
    for _ in range(2000):
        x = random.uniform(minx, maxx); y = random.uniform(miny, maxy)
        p = Point(x, y)
        if geom.contains(p):
            return y, x  # lat, lon
    c = geom.centroid
    return c.y, c.x

# ---------- herd sizes: lognormal calibrated to mean 108, P(>100)=0.40 ----------
MU, SIGMA = 4.4231, 0.7198
def draw_herd():
    h = math.exp(random.gauss(MU, SIGMA))
    return min(max(h, 30), 1200)

N = TARGETS["n_farms"]
herds = [draw_herd() for _ in range(N)]
scale = TARGETS["total_cows"] / sum(herds)
herds = [max(30, round(h*scale)) for h in herds]
# nudge to exact cow total
diff = TARGETS["total_cows"] - sum(herds)
i = 0
while diff != 0:
    step = 1 if diff > 0 else -1
    if herds[i % N] + step >= 30:
        herds[i % N] += step; diff -= step
    i += 1

# ---------- allocate farms to LGDs ----------
wsum = sum(LGD_WEIGHTS.values())
alloc = {k: int(round(v/wsum*N)) for k, v in LGD_WEIGHTS.items()}
d = N - sum(alloc.values()); alloc["Mid Ulster"] += d

farms = []
fid = 0
for lgd, count in alloc.items():
    geom = lgd_geoms[lgd]
    for _ in range(count):
        lat, lon = sample_point_in(geom)
        farms.append({"id": f"SYN{fid:04d}", "lat": round(lat,5), "lon": round(lon,5),
                      "lgd": LGD_DISPLAY.get(lgd, lgd)})
        fid += 1
random.shuffle(herds)
for f, h in zip(farms, herds):
    f["herd"] = h

# ---------- yields and volumes, calibrated to 2.8bn litres ----------
base_yield = TARGETS["total_litres"] / TARGETS["total_cows"]
for f in farms:
    f["yield"] = random.gauss(base_yield, 850)
vol_scale = TARGETS["total_litres"] / sum(f["herd"]*f["yield"] for f in farms)
for f in farms:
    f["litres"] = int(round(f["herd"] * f["yield"] * vol_scale))
    del f["yield"]

# ---------- DVO + TB ----------
for f in farms:
    best = min(DVOS.items(), key=lambda kv: haversine(f["lat"], f["lon"], kv[1][0], kv[1][1]))
    f["dvo"] = best[0]
    f["tb_incidence_pct"] = best[1][2]

# ---------- processor assignment: gravity + share calibration ----------
proc_names = list(PROCESSORS)
adj = {p: PROCESSORS[p]["share"] for p in proc_names}
def weights_for(f):
    w = {}
    for p in proc_names:
        sites = PROCESSORS[p]["sites"]
        if sites:
            dmin = min(haversine(f["lat"], f["lon"], s[1], s[2]) for s in sites)
        else:
            dmin = 50.0
        w[p] = adj[p] * math.exp(-dmin / GRAVITY_LAMBDA_KM)
    return w

for it in range(25):
    for f in farms:
        w = weights_for(f)
        tot = sum(w.values())
        r = random.random() * tot
        acc = 0
        for p, wv in w.items():
            acc += wv
            if r <= acc:
                f["processor"] = p; break
    volshare = {p: 0.0 for p in proc_names}
    tv = sum(f["litres"] for f in farms)
    for f in farms:
        volshare[f["processor"]] += f["litres"] / tv
    done = all(abs(volshare[p] - PROCESSORS[p]["share"]) < 0.01 for p in proc_names)
    for p in proc_names:
        adj[p] *= (PROCESSORS[p]["share"] / max(volshare[p], 1e-6)) ** 0.7
    if done:
        break

for f in farms:
    sites = PROCESSORS[f["processor"]]["sites"]
    if sites:
        s = min(sites, key=lambda s: haversine(f["lat"], f["lon"], s[1], s[2]))
        f["plant"] = s[0]
        f["km_to_plant"] = round(haversine(f["lat"], f["lon"], s[1], s[2]), 1)
    else:
        f["plant"] = "n/a"; f["km_to_plant"] = None

# ---------- flood corridor flag ----------
for f in farms:
    flagged = None
    for cname, pts in FLOOD_CORRIDORS.items():
        for a, b in zip(pts, pts[1:]):
            if dist_to_segment_km(f["lat"], f["lon"], a, b) <= FLOOD_BUFFER_KM:
                flagged = cname; break
        if flagged: break
    f["flood_corridor"] = flagged or ""

# ---------- outputs ----------
cols = ["id","lat","lon","lgd","dvo","herd","litres","processor","plant","km_to_plant",
        "tb_incidence_pct","flood_corridor"]
with open("data-src/ni_dairy_synthetic_farms.csv","w",newline="") as fh:
    w = csv.DictWriter(fh, fieldnames=cols); w.writeheader()
    for f in farms: w.writerow({c: f[c] for c in cols})

floods = ["", *FLOOD_CORRIDORS]
rows = [[f["id"], f["lat"], f["lon"], f["lgd"], f["dvo"], f["herd"], f["litres"], proc_names.index(f["processor"]),
         f["plant"], f["km_to_plant"], f["tb_incidence_pct"], floods.index(f["flood_corridor"])] for f in farms]
compact = lambda v: json.dumps(v, separators=(",", ":"))
farms_json = ('{"cols":' + compact(["id","lat","lon","lgd","dvo","herd","litres","proc","plant","km","tb","flood"])
              + ',\n"processors":' + json.dumps(proc_names) + ',\n"floods":' + json.dumps(floods)
              + ',\n"rows":[\n' + ",\n".join(compact(r) for r in rows) + '\n]}')
for folder in ("data-src", "public/data"):
    with open(f"{folder}/farms.json", "w") as fh:
        fh.write(farms_json)

with open("public/data/processors.json", "w") as fh:
    json.dump([{"name": p, "share": m["share"], "sites": [{"name": n, "lat": la, "lon": lo} for n, la, lo in m["sites"]]}
               for p, m in PROCESSORS.items()], fh, indent=1)
with open("data-src/processors.csv","w",newline="") as fh:
    w = csv.writer(fh); w.writerow(["processor","site","lat","lon","assumed_volume_share"])
    for p, meta in PROCESSORS.items():
        for s in meta["sites"]:
            w.writerow([p, s[0], s[1], s[2], meta["share"]])

assumptions = {"targets":TARGETS,"lgd_weights_assumption":LGD_WEIGHTS,
           "processor_shares_assumption":{p:PROCESSORS[p]["share"] for p in PROCESSORS},
           "tb_period":TB_PERIOD,
           "tb_incidence_by_dvo":{k:{"pct":v[2],"status":v[3]} for k,v in DVOS.items()},
           "ni_tb_incidence_cited":NI_TB_INCIDENCE,
           "gravity_lambda_km":GRAVITY_LAMBDA_KM,
           "flood_corridors":"illustrative only - replace with DfI Rivers flood maps",
           "flood_buffer_km":FLOOD_BUFFER_KM, "flood_lines":FLOOD_CORRIDORS,
           "farm_locations":"kept on dry land: 250 m or more from the coast and large loughs (GSHHG shorelines); others found on water against the OpenStreetMap basemap also moved",
           "note":NOTE}
for folder in ("data-src", "public/data"):
    with open(f"{folder}/assumptions.json", "w") as fh:
        json.dump(assumptions, fh, indent=1)

# ---------- verification ----------
tv = sum(f["litres"] for f in farms)
tc = sum(f["herd"] for f in farms)
over100 = sum(1 for f in farms if f["herd"] > 100) / N
print(f"farms={N} cows={tc} litres={tv/1e9:.3f}bn avg_herd={tc/N:.1f} herds>100={over100:.1%}")
print("volume shares:")
for p in proc_names:
    sh = sum(f['litres'] for f in farms if f['processor']==p)/tv
    print(f"  {p:18s} {sh:.1%} (target {PROCESSORS[p]['share']:.0%})")
print("farms by LGD:", {LGD_DISPLAY.get(k,k): sum(1 for f in farms if f['lgd']==LGD_DISPLAY.get(k,k)) for k in alloc})
print("flood-corridor farms:", sum(1 for f in farms if f["flood_corridor"]))
