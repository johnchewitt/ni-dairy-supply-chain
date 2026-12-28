#!/usr/bin/env python3
"""
Third and last step of the build. Scales the synthetic farms to the June 2026 census and to
published processor estimates. SYNTHETIC DATA: no farm, herd or supply link is real.

Run from the repository root, after generate-farms.py and keep-farms-on-land.py:
    pip install numpy shapely basemap-data-hires
    python3 scripts/calibrate-to-census.py
It refuses to run twice over the same files, because it would move the farms again.

What follows the census exactly: the number of farms with dairy cows, farms and cows in each
herd-size band, and cows in each council district. What is modelled: each farm's position,
its size within the band, its milk volume and its processor.
"""
import csv
import json
import math
import random
import sys
from pathlib import Path

from shapely.geometry import Point, shape
from shapely.prepared import prep

rng = random.Random(2026)
load = lambda path: json.loads(Path(path).read_text())
assumptions = load("data-src/assumptions.json")
if "census" in assumptions:
    sys.exit("Already calibrated. Run generate-farms.py and keep-farms-on-land.py first.")
census = load("data-src/census_2026.json")
raw = load("data-src/farms.json")
farms = [dict(zip(raw["cols"], row)) for row in raw["rows"]]
names, floods = raw["processors"], raw["floods"]
processors = load("public/data/processors.json")

# Volume shares. Lakeland, Dale Farm and Tirlan follow the Irish Farmers Journal (5 December 2026).
# How the other 12 percent divides is our own judgement.
SHARES = {"Lakeland Dairies": 0.48, "Dale Farm": 0.35, "Strathroy Dairy": 0.05, "Tirlan": 0.05,
          "Leprino Foods": 0.05, "Aurivo": 0.015, "Other/direct": 0.005}
DALE_FARM_SUPPLIERS = 1235  # Northern Ireland suppliers, year to March 2025 (Irish Farmers Journal)
TOTAL_LITRES = 2.8e9
LITRES_PER_COW_SD = 850
LAMBDA_KM = assumptions["gravity_lambda_km"]

sys.path.insert(0, "scripts")
from importlib import import_module  # noqa: E402

land = import_module("keep-farms-on-land")  # same distances, offices and corridors as step two


def largest_remainder(weights, total):
    exact = {k: total * v / sum(weights.values()) for k, v in weights.items()}
    out = {k: int(v) for k, v in exact.items()}
    for k in sorted(exact, key=lambda k: exact[k] - out[k], reverse=True)[: total - sum(out.values())]:
        out[k] += 1
    return out


# ---------- farms per district ----------
cows_by_district = census["dairy_cows_by_district"]
type_farms = dict(census["dairy_type_farms_by_district"])
suppressed = [k for k, v in type_farms.items() if v is None]
rest = census["dairy_type_farms_total"] - sum(v for v in type_farms.values() if v is not None)
type_farms.update(largest_remainder({k: cows_by_district[k] for k in suppressed}, rest))
n_farms = sum(b["farms"] for b in census["herd_bands"])
wanted = largest_remainder(type_farms, n_farms)

# ---------- positions: keep the checked ones, drop extras, add beside existing ones ----------
outlines = {f["properties"]["name"]: land.km(shape(f["geometry"]))
            for f in load("data-src/lgd_simplified.json")["features"]}
mainland, lakes = land.shorelines()
dry = land.km(mainland).difference(land.km(lakes)).buffer(-land.SHORE_KM)
next_id = 1 + max(int(f["id"][3:]) for f in farms)
placed = []
for district, count in wanted.items():
    here = [f for f in farms if f["lgd"] == district]
    if len(here) >= count:
        placed += rng.sample(here, count)
        continue
    placed += here
    area = prep(outlines[district].intersection(dry))
    for _ in range(count - len(here)):
        while True:
            base = rng.choice(here)
            bearing, metres = rng.uniform(0, math.tau), rng.uniform(60, 150)
            lat = round(base["lat"] + metres * math.cos(bearing) / 110570, 5)
            lon = round(base["lon"] + metres * math.sin(bearing) / (111320 * math.cos(math.radians(base["lat"]))), 5)
            if area.contains(Point(lon * land.KX, lat * land.KY)):
                break
        placed.append({"id": f"SYN{next_id:04d}", "lat": lat, "lon": lon, "lgd": district})
        next_id += 1
farms = sorted(placed, key=lambda f: f["id"])
assert len(farms) == n_farms

# ---------- herd sizes: exact farms and cows in every census band ----------
herds = []
for band in census["herd_bands"]:
    low, high, count, cows = band["min"], band["max"], band["farms"], band["cows"]
    if high is None:
        excess = [math.exp(rng.gauss(0, 0.9)) for _ in range(count)]
        scale = (cows - low * count) / sum(excess)
        sizes = [low + int(e * scale) for e in excess]
    else:
        sizes = [rng.randint(low, high) for _ in range(count)]
    while sum(sizes) != cows:
        step = 1 if sum(sizes) < cows else -1
        i = rng.randrange(count)
        if low <= sizes[i] + step and (high is None or sizes[i] + step <= high):
            sizes[i] += step
    herds += sizes
rng.shuffle(herds)
for farm, herd in zip(farms, herds):
    farm["herd"] = herd

# Swap herds between districts until each district's cow total is the census figure.
members = {d: [f for f in farms if f["lgd"] == d] for d in wanted}
error = {d: sum(f["herd"] for f in members[d]) - cows_by_district[d] for d in wanted}
while any(error.values()):
    over, under = max(error, key=error.get), min(error, key=error.get)
    target = min(error[over], -error[under])
    best = None
    by_size = {}
    for f in members[under]:
        by_size.setdefault(f["herd"], f)
    for a in members[over]:
        for delta in sorted(range(1, 2 * target), key=lambda d: abs(d - target)):
            b = by_size.get(a["herd"] - delta)
            if b:
                if best is None or abs(delta - target) < abs(best[0] - target):
                    best = (delta, a, b)
                break
        if best and best[0] == target:
            break
    if best is None:
        sys.exit(f"cannot balance districts: {error}")
    delta, a, b = best
    a["herd"], b["herd"] = b["herd"], a["herd"]
    error[over] -= delta
    error[under] += delta

# ---------- milk volumes ----------
base = TOTAL_LITRES / sum(f["herd"] for f in farms)
yields = [max(4000, rng.gauss(base, LITRES_PER_COW_SD)) for _ in farms]
scale = TOTAL_LITRES / sum(f["herd"] * y for f, y in zip(farms, yields))
for farm, y in zip(farms, yields):
    farm["litres"] = round(farm["herd"] * y * scale)

# ---------- processor: nearer sites are likelier, scaled to the shares ----------
sites = {p["name"]: p["sites"] for p in processors}
distance = [{p: min((land.haversine(f["lat"], f["lon"], s["lat"], s["lon"]) for s in sites[p]), default=50.0)
             for p in names} for f in farms]
draws = [rng.random() for _ in farms]
typical = sorted(f["litres"] for f in farms)[n_farms // 2]
pull = dict(SHARES)
tilt = 0.0  # above zero, Dale Farm leans to smaller suppliers, to match its supplier count
for _ in range(400):
    for farm, dist, draw in zip(farms, distance, draws):
        weight = {p: pull[p] * math.exp(-dist[p] / LAMBDA_KM) for p in names}
        weight["Dale Farm"] *= (typical / max(farm["litres"], 20000)) ** tilt
        mark, acc = draw * sum(weight.values()), 0.0
        for p in names:
            acc += weight[p]
            if mark <= acc:
                break
        farm["proc"] = p
    total = sum(f["litres"] for f in farms)
    share = {p: sum(f["litres"] for f in farms if f["proc"] == p) / total for p in names}
    dale = sum(f["proc"] == "Dale Farm" for f in farms)
    if all(abs(share[p] - SHARES[p]) < 0.002 for p in names) and abs(dale - DALE_FARM_SUPPLIERS) <= 10:
        break
    for p in names:
        pull[p] *= (SHARES[p] / max(share[p], 1e-4)) ** 0.3
    tilt += 0.0004 * (DALE_FARM_SUPPLIERS - dale) / 10

# ---------- everything that follows from position and processor ----------
tb = assumptions["tb_incidence_by_dvo"]
for farm, dist in zip(farms, distance):
    dvo = min(land.DVO_OFFICES, key=lambda d: land.haversine(farm["lat"], farm["lon"], *land.DVO_OFFICES[d]))
    farm["dvo"], farm["tb"] = dvo, tb[dvo]["pct"]
    corridor = land.flood_corridor(farm["lat"], farm["lon"])
    farm["flood"] = floods.index(corridor)
    here = sites[farm["proc"]]
    if here:
        site = min(here, key=lambda s: land.haversine(farm["lat"], farm["lon"], s["lat"], s["lon"]))
        farm["plant"], farm["km"] = site["name"], round(dist[farm["proc"]], 1)
    else:
        farm["plant"], farm["km"] = "n/a", None

# ---------- outputs ----------
rows = [[f["id"], f["lat"], f["lon"], f["lgd"], f["dvo"], f["herd"], f["litres"], names.index(f["proc"]),
         f["plant"], f["km"], f["tb"], f["flood"]] for f in farms]
compact = lambda v: json.dumps(v, separators=(",", ":"))
text = ('{"cols":' + compact(raw["cols"]) + ',\n"processors":' + json.dumps(names) + ',\n"floods":' + json.dumps(floods)
        + ',\n"rows":[\n' + ",\n".join(compact(r) for r in rows) + "\n]}")
for folder in ("data-src", "public/data"):
    Path(f"{folder}/farms.json").write_text(text)
with open("data-src/ni_dairy_synthetic_farms.csv", "w", newline="") as fh:
    writer = csv.writer(fh)
    writer.writerow(["id", "lat", "lon", "lgd", "dvo", "herd", "litres", "processor", "plant", "km_to_plant",
                     "tb_incidence_pct", "flood_corridor"])
    for r in rows:
        writer.writerow(r[:7] + [names[r[7]]] + r[8:11] + [floods[r[11]]])
for p in processors:
    p["share"] = SHARES[p["name"]]
Path("public/data/processors.json").write_text(json.dumps(processors, indent=1))
with open("data-src/processors.csv", "w", newline="") as fh:
    writer = csv.writer(fh)
    writer.writerow(["processor", "site", "lat", "lon", "assumed_volume_share"])
    for p in processors:
        for s in p["sites"]:
            writer.writerow([p["name"], s["name"], s["lat"], s["lon"], p["share"]])

over100 = sum(f["herd"] >= 100 for f in farms)
assumptions.pop("lgd_weights_assumption", None)
assumptions["targets"] = {"n_farms": n_farms, "total_cows": sum(f["herd"] for f in farms),
                          "total_litres": TOTAL_LITRES, "avg_herd": round(sum(herds) / n_farms),
                          "share_herds_100_or_more": round(over100 / n_farms, 3)}
assumptions["census"] = {"source": census["source"], "url": census["url"], "tables": census["tables"],
                         "farms_by_district": wanted,
                         "farms_by_district_basis": "dairy-type farms (Table 6.3b) scaled to farms with dairy cows"}
assumptions["processor_shares_assumption"] = SHARES
assumptions["processor_shares_basis"] = (
    "Lakeland, Dale Farm and Tirlan: Irish Farmers Journal estimates, 5 December 2026. "
    "Split of the remaining 12 percent: our judgement. Dale Farm supplier count: 1,235, year to March 2025.")
assumptions["note"] = ("ALL FARM RECORDS SYNTHETIC. Scaled to the DAERA June 2026 census, 2025 milk output, "
                       "TB statistics to October 2026 and published processor estimates.")
for folder in ("data-src", "public/data"):
    Path(f"{folder}/assumptions.json").write_text(json.dumps(assumptions, indent=1))

print(f"farms={n_farms} cows={sum(f['herd'] for f in farms)} litres={total / 1e9:.4f}bn 100+={over100} dale={dale}")
print("shares", {p: round(share[p] * 100, 1) for p in names})
print("farms", {p: sum(f["proc"] == p for f in farms) for p in names}, "tilt", round(tilt, 3))
print("new positions", sum(int(f["id"][3:]) >= 3050 for f in farms))
