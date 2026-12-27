#!/usr/bin/env python3
"""
Moves any synthetic farm that sits in (or within 250 m of) water to dry land in the same
council district, then recalculates the values that depend on its location.
Herd, litres and processor are untouched, so the calibrated totals do not change.
Safe to re-run: farms already on dry land stay where they are.

Run from the repository root:
    pip install numpy shapely basemap-data-hires
    python3 scripts/keep-farms-on-land.py

Coastline and lakes: GSHHG full resolution (Wessel and Smith), LGPL, via basemap-data-hires.
"""
import csv
import json
import math
import random
from importlib.util import find_spec
from pathlib import Path

import numpy as np
from shapely import clip_by_rect, make_valid
from shapely.affinity import scale
from shapely.geometry import Point, Polygon, shape
from shapely.ops import unary_union
from shapely.prepared import prep

BBOX = (-8.35, 53.85, -5.25, 55.45)
KX, KY = 111.32 * math.cos(math.radians(54.6)), 110.57  # km per degree
SHORE_KM = 0.25

# The outline above misses small loughs, reservoirs, wide rivers and some bays. These farms were
# found on water by looking at each one against the OpenStreetMap basemap, so they are moved too.
SEEN_ON_WATER = {
    "SYN0026", "SYN0048", "SYN0395", "SYN0465", "SYN0474", "SYN0479", "SYN0516", "SYN0579",
    "SYN0588", "SYN0701", "SYN0831", "SYN1055", "SYN1079", "SYN1137", "SYN1211", "SYN1397",
    "SYN1708", "SYN2125", "SYN2235", "SYN2329", "SYN2483", "SYN2524", "SYN2624", "SYN2928",
}

# The same rules the generator used for everything that follows from a farm's location.
DVO_OFFICES = {
    "Newtownards": (54.592, -5.691), "Coleraine": (55.132, -6.664), "Enniskillen": (54.344, -7.631),
    "Armagh": (54.350, -6.653), "Dungannon": (54.508, -6.767), "Newry": (54.175, -6.340),
    "Ballymena": (54.865, -6.280), "Londonderry": (54.997, -7.309), "Omagh": (54.598, -7.300),
    "Mallusk": (54.672, -5.983),
}
FLOOD_CORRIDORS = {
    "Foyle/Mourne (A5 corridor)": [(54.99, -7.32), (54.60, -7.30), (54.45, -7.30)],
    "Lower Bann": [(55.10, -6.67), (54.87, -6.47), (54.72, -6.45)],
    "Blackwater": [(54.38, -6.85), (54.50, -6.60)],
}
FLOOD_BUFFER_KM = 6.0


def haversine(lat1, lon1, lat2, lon2):
    p1, p2 = math.radians(lat1), math.radians(lat2)
    a = math.sin((p2 - p1) / 2) ** 2 + math.cos(p1) * math.cos(p2) * math.sin(math.radians(lon2 - lon1) / 2) ** 2
    return 2 * 6371.0 * math.asin(math.sqrt(a))


def segment_km(lat, lon, a, b):
    px, py, ax, ay, bx, by = lon * KX, lat * KY, a[1] * KX, a[0] * KY, b[1] * KX, b[0] * KY
    dx, dy = bx - ax, by - ay
    t = 0 if dx == dy == 0 else max(0, min(1, ((px - ax) * dx + (py - ay) * dy) / (dx * dx + dy * dy)))
    return math.hypot(px - ax - t * dx, py - ay - t * dy)


def flood_corridor(lat, lon):
    for name, pts in FLOOD_CORRIDORS.items():
        if any(segment_km(lat, lon, a, b) <= FLOOD_BUFFER_KM for a, b in zip(pts, pts[1:])):
            return name
    return ""


def shorelines():
    """The island of Ireland and its large lakes around Northern Ireland, in degrees."""
    folder = Path(find_spec("mpl_toolkits.basemap_data").submodule_search_locations[0])
    data = (folder / "gshhs_f.dat").read_bytes()
    mainland, lakes = None, []
    for line in (folder / "gshhsmeta_f.dat").read_text().splitlines():
        parts = line.split()
        level, south, north, start, length = int(parts[0]), float(parts[3]), float(parts[4]), int(parts[5]), int(parts[6])
        if level > 2 or north < BBOX[1] or south > BBOX[3]:
            continue  # islands in lakes (level 3) count as water
        xy = np.frombuffer(data[start:start + length], dtype="<f4").reshape(-1, 2).astype(float)
        xy[xy[:, 0] > 180, 0] -= 360
        if len(xy) < 4 or xy[:, 0].max() < BBOX[0] or xy[:, 0].min() > BBOX[2]:
            continue
        ring = make_valid(Polygon(xy))
        if level == 2:
            lakes.append(clip_by_rect(ring, *BBOX))
        elif ring.contains(Point(-6.9, 54.6)):
            mainland = make_valid(clip_by_rect(Polygon(xy), *BBOX))
    return mainland, unary_union([lake for lake in lakes if not lake.is_empty])


def rings(geometry):
    parts = getattr(geometry, "geoms", [geometry])
    return [[[round(x, 5), round(y, 5)] for x, y in p.exterior.coords] for p in parts if p.geom_type == "Polygon"]


def km(geometry):
    return scale(geometry, xfact=KX, yfact=KY, origin=(0, 0))


def main():
    mainland, lakes = shorelines()
    safe = km(mainland).difference(km(lakes)).buffer(-SHORE_KM)
    is_safe = prep(safe)
    districts = {f["properties"]["name"]: km(shape(f["geometry"]))
                 for f in json.loads(Path("data-src/lgd_simplified.json").read_text())["features"]}

    dataset = json.loads(Path("public/data/farms.json").read_text())
    col = {name: i for i, name in enumerate(dataset["cols"])}
    text = Path("public/data/farms.json").read_text()
    tb_by_dvo = json.loads(Path("public/data/assumptions.json").read_text())["tb_incidence_by_dvo"]
    moved = {}
    for row in dataset["rows"]:
        lat, lon = row[col["lat"]], row[col["lon"]]
        seen = row[col["id"]] in SEEN_ON_WATER
        if not seen and is_safe.contains(Point(lon * KX, lat * KY)):
            continue
        before = json.dumps(row, separators=(",", ":"))
        area = districts[row[col["lgd"]]].intersection(safe)
        rng = random.Random(f"land-{row[col['id']]}{'-seen' if seen else ''}")
        minx, miny, maxx, maxy = area.bounds
        while True:
            x, y = rng.uniform(minx, maxx), rng.uniform(miny, maxy)
            lat, lon = round(y / KY, 5), round(x / KX, 5)
            if area.contains(Point(lon * KX, lat * KY)):
                break
        dvo = min(DVO_OFFICES, key=lambda name: haversine(lat, lon, *DVO_OFFICES[name]))
        tb = tb_by_dvo[dvo]["pct"]
        row[col["lat"]], row[col["lon"]], row[col["dvo"]], row[col["tb"]] = lat, lon, dvo, tb
        flood = flood_corridor(lat, lon)
        row[col["flood"]] = dataset["floods"].index(flood)
        sites = [s for p in json.loads(Path("public/data/processors.json").read_text())
                 if p["name"] == dataset["processors"][row[col["proc"]]] for s in p["sites"]]
        if sites:
            site = min(sites, key=lambda s: haversine(lat, lon, s["lat"], s["lon"]))
            row[col["plant"]], row[col["km"]] = site["name"], round(haversine(lat, lon, site["lat"], site["lon"]), 1)
        assert before in text, f"unexpected file layout at {row[col['id']]}"
        text = text.replace(before, json.dumps(row, separators=(",", ":")), 1)
        if json.dumps(row, separators=(",", ":")) != before:
            moved[row[col["id"]]] = (row, flood)

    for path in ("public/data/farms.json", "data-src/farms.json"):
        Path(path).write_text(text)

    table = Path("data-src/ni_dairy_synthetic_farms.csv")
    with table.open(newline="") as fh:
        reader = csv.DictReader(fh)
        fields, records = reader.fieldnames, list(reader)
    for record in records:
        if record["id"] in moved:
            row, flood = moved[record["id"]]
            for name, key in (("lat", "lat"), ("lon", "lon"), ("dvo", "dvo"), ("plant", "plant"),
                              ("km_to_plant", "km"), ("tb_incidence_pct", "tb")):
                record[name] = "" if row[col[key]] is None else row[col[key]]
            record["flood_corridor"] = flood
    with table.open("w", newline="") as fh:
        writer = csv.DictWriter(fh, fieldnames=fields)
        writer.writeheader()
        writer.writerows(records)

    # Used by the unit test that keeps farms out of the water.
    Path("data-src/water_ni.json").write_text(json.dumps(
        {"source": "GSHHG full resolution (Wessel and Smith), LGPL, clipped to Northern Ireland",
         "land": rings(mainland), "lakes": rings(lakes)}, separators=(",", ":")) + "\n")
    print(f"moved {len(moved)} farms")


if __name__ == "__main__":
    main()
