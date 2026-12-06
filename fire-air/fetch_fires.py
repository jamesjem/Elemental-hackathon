"""Download NASA FIRMS VIIRS hotspots and write web/data/fires.json.

FIRMS CSV files send no CORS header, so the browser cannot read them. A
scheduled job runs this script and the site reads the JSON instead.
"""
import csv
import http.client
import io
import json
import math
import os
import sys
import urllib.request
from datetime import datetime, timezone

BBOX = (4.5, 21.5, 96.0, 107.0)  # lat min, lat max, lon min, lon max
BASE = "https://firms.modaps.eosdis.nasa.gov/data/active_fire"
SOURCES = [
    ("NOAA-20 VIIRS", BASE + "/noaa-20-viirs-c2/csv/J1_VIIRS_C2_SouthEast_Asia_24h.csv"),
    ("NOAA-21 VIIRS", BASE + "/noaa-21-viirs-c2/csv/J2_VIIRS_C2_SouthEast_Asia_24h.csv"),
]  # Suomi NPP stopped observing on 2 Nov 2026 (NASA Earthdata notice), so it is no longer fetched.
REQUIRED = ("latitude", "longitude", "acq_date", "acq_time", "confidence")
KEEP = ("nominal", "high")
# FIRMS writes confidence as a word, or as n/h/l in some files.
CONFIDENCE = {"n": "nominal", "nominal": "nominal", "h": "high", "high": "high", "l": "low", "low": "low"}


def parse_firms_csv(text):
    reader = csv.DictReader(io.StringIO(text))
    fields = reader.fieldnames or []
    missing = [name for name in REQUIRED if name not in fields]
    if missing:
        raise ValueError("FIRMS CSV header lacks: " + ", ".join(missing))
    lat_min, lat_max, lon_min, lon_max = BBOX
    fires = []
    rows = 0
    parsed = 0
    for row in reader:
        rows += 1
        try:
            confidence = CONFIDENCE[row["confidence"].strip().lower()]
            lat = float(row["latitude"])
            lon = float(row["longitude"])
            when = datetime.strptime(
                row["acq_date"].strip() + row["acq_time"].strip().zfill(4), "%Y-%m-%d%H%M")
        except (ValueError, AttributeError, TypeError, KeyError):
            continue  # malformed row
        parsed += 1
        if confidence not in KEEP:
            continue
        if not (lat_min <= lat <= lat_max and lon_min <= lon <= lon_max):
            continue
        fires.append({
            "lat": round(lat, 4),
            "lon": round(lon, 4),
            "t": when.strftime("%Y-%m-%dT%H:%M:00Z"),
            "c": confidence,
        })
    if rows == 0:
        raise ValueError("FIRMS CSV has no data rows (outage)")
    if parsed == 0:
        raise ValueError("FIRMS CSV has %d data rows but none could be parsed" % rows)
    return fires


SAME_FIRE_KM = 1.0  # NOAA-20 and NOAA-21 pass ~50 min apart and often see one fire twice
SAME_FIRE_SECONDS = 2 * 3600


def _km(a, b):
    p = math.pi / 180
    h = (math.sin((b["lat"] - a["lat"]) * p / 2) ** 2
         + math.cos(a["lat"] * p) * math.cos(b["lat"] * p) * math.sin((b["lon"] - a["lon"]) * p / 2) ** 2)
    return 12742 * math.asin(math.sqrt(h))


def _seconds(fire):
    return datetime.strptime(fire["t"], "%Y-%m-%dT%H:%M:00Z").replace(tzinfo=timezone.utc).timestamp()


def merge_duplicates(fires):
    """Keep one hotspot per fire: drop any within 1 km and 2 hours of one already kept (newest kept first)."""
    kept = []  # (seconds, fire), newest first
    for t, fire in sorted(((_seconds(f), f) for f in fires), key=lambda x: x[0], reverse=True):
        same = False
        for kt, k in reversed(kept):  # closest in time first; later ones are only newer
            if kt - t > SAME_FIRE_SECONDS:
                break
            if abs(k["lat"] - fire["lat"]) <= 0.01 and _km(fire, k) <= SAME_FIRE_KM:
                same = True
                break
        if not same:
            kept.append((t, fire))
    return [f for _, f in kept]


def build_payload(results, fetched_at):
    sources = []
    fires = []
    for name, found in results:
        ok = found is not None
        sources.append({"name": name, "ok": ok, "count": len(found) if ok else 0})
        if ok:
            fires.extend(found)
    return {
        "fetchedAt": fetched_at.astimezone(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"),
        "sources": sources,
        "fires": merge_duplicates(fires),
    }


def fetch_text(url, timeout=60.0):
    request = urllib.request.Request(url, headers={"User-Agent": "fire-air-hackathon/1.0"})
    with urllib.request.urlopen(request, timeout=timeout) as response:
        return response.read().decode("utf-8")


def main(argv):
    default = os.path.join(os.path.dirname(os.path.abspath(__file__)), "web", "data", "fires.json")
    out = argv[1] if len(argv) > 1 else default
    results = []
    for name, url in SOURCES:
        try:
            results.append((name, parse_firms_csv(fetch_text(url))))
        except (OSError, ValueError, csv.Error, http.client.HTTPException) as err:
            print("source failed: %s: %s" % (name, err), file=sys.stderr)
            results.append((name, None))
    if all(found is None for _, found in results):
        print("every source failed; leaving existing file untouched", file=sys.stderr)
        return 1
    payload = build_payload(results, datetime.now(timezone.utc))
    os.makedirs(os.path.dirname(os.path.abspath(out)), exist_ok=True)
    tmp = out + ".tmp"
    with open(tmp, "w", encoding="utf-8") as f:
        json.dump(payload, f, ensure_ascii=False, separators=(",", ":"))
    os.replace(tmp, out)
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv))
