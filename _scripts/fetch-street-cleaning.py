#!/usr/bin/env python3
"""Fetch and normalize San Francisco street sweeping schedules from DataSF.

Dataset: Street Sweeping Schedule (yhqp-riqs), San Francisco Public Works.
Coverage: Hayes Valley, Lower Haight, Civic Center, Duboce Triangle, and
adjacent blocks (bounded by Turk/Eddy to 15th/16th, Pierce/Steiner to
Van Ness/9th).

Usage:
    python3 _scripts/fetch-street-cleaning.py
"""

from __future__ import annotations

import datetime as dt
import json
import math
import pathlib
import urllib.parse
import urllib.request
from collections import defaultdict

DATASET_ID = "yhqp-riqs"
DATASET_URL = f"https://data.sfgov.org/resource/{DATASET_ID}.json"
SOURCE_PAGE = f"https://data.sfgov.org/City-Infrastructure/Street-Sweeping-Schedule/{DATASET_ID}"

# Rounded neighborhood bounding box: [south, west, north, east]
BOUNDS = {
    "south": 37.7660,
    "west": -122.4355,
    "north": 37.7810,
    "east": -122.4150,
}

# Neighborhood-centered default map viewport (Hayes Valley area)
DEFAULT_CENTER = [37.7752, -122.4250]
DEFAULT_ZOOM = 16

DAY_MAP = {
    "Mon": "Mon",
    "Tues": "Tue",
    "Tue": "Tue",
    "Wed": "Wed",
    "Thu": "Thu",
    "Thurs": "Thu",
    "Fri": "Fri",
    "Sat": "Sat",
    "Sun": "Sun",
    "Holiday": "Holiday",
}

DAY_ORDER = {"Mon": 0, "Tue": 1, "Wed": 2, "Thu": 3, "Fri": 4, "Sat": 5, "Sun": 6, "Holiday": 7}

CARDINAL_DIRS = [
    "East",
    "NorthEast",
    "North",
    "NorthWest",
    "West",
    "SouthWest",
    "South",
    "SouthEast",
]


def infer_cardinal_side(coords_lng_lat: list[list[float]], rl: str) -> str:
    """Infer cardinal curb side from street centerline direction and L/R flag."""
    if len(coords_lng_lat) < 2 or rl not in ("L", "R"):
        return "Left" if rl == "L" else "Right"
    x0, y0 = coords_lng_lat[0]
    x1, y1 = coords_lng_lat[-1]
    mid_lat = 0.5 * (y0 + y1)
    dx = (x1 - x0) * math.cos(math.radians(mid_lat))
    dy = y1 - y0
    if abs(dx) < 1e-12 and abs(dy) < 1e-12:
        return "Left" if rl == "L" else "Right"
    if rl == "L":
        nx, ny = -dy, dx
    else:
        nx, ny = dy, -dx
    angle = math.degrees(math.atan2(ny, nx)) % 360.0
    idx = int((angle + 22.5) // 45.0) % 8
    return CARDINAL_DIRS[idx]


def clean_limits(raw: str | None) -> str:
    if not raw:
        return ""
    parts = [p.strip() for p in raw.split("-") if p.strip()]
    return " – ".join(parts) if len(parts) == 2 else " ".join(raw.split())


def fetch_rows() -> list[dict]:
    where = (
        f"within_box(line, {BOUNDS['north']}, {BOUNDS['west']}, "
        f"{BOUNDS['south']}, {BOUNDS['east']})"
    )
    rows: list[dict] = []
    limit = 5000
    offset = 0
    while True:
        params = urllib.parse.urlencode(
            {"$where": where, "$limit": limit, "$offset": offset, "$order": "cnn,blocksweepid"}
        )
        req = urllib.request.Request(
            f"{DATASET_URL}?{params}",
            headers={"User-Agent": "andreyrisukhin.github.io street-cleaning-fetch/1.0"},
        )
        with urllib.request.urlopen(req, timeout=30) as resp:
            batch = json.loads(resp.read().decode("utf-8"))
        rows.extend(batch)
        if len(batch) < limit:
            break
        offset += limit
    return rows


def normalize(rows: list[dict]) -> dict:
    by_cnn: dict[str, dict] = {}
    side_rules: dict[tuple[str, str], dict] = {}

    for row in rows:
        cnn = str(row.get("cnn") or "").strip()
        line = row.get("line") or {}
        coords_raw = line.get("coordinates") or []
        if not cnn or len(coords_raw) < 2:
            continue

        rl = str(row.get("cnnrightleft") or "").strip().upper()
        if rl not in ("L", "R"):
            continue

        day = DAY_MAP.get(str(row.get("weekday") or "").strip())
        if not day:
            continue

        try:
            from_hr = int(row.get("fromhour"))
            to_hr = int(row.get("tohour"))
        except (TypeError, ValueError):
            continue

        week_mask = "".join("1" if str(row.get(f"week{i}")) == "1" else "0" for i in range(1, 6))
        holidays = 1 if str(row.get("holidays")) == "1" else 0

        if cnn not in by_cnn:
            by_cnn[cnn] = {
                "id": cnn,
                "s": " ".join(str(row.get("corridor") or "").split()),
                "l": clean_limits(row.get("limits")),
                # Store [lat, lng] rounded to 6 decimals (~0.1m) for Leaflet
                "c": [[round(float(pt[1]), 6), round(float(pt[0]), 6)] for pt in coords_raw],
                "_raw_coords": coords_raw,
            }

        key = (cnn, rl)
        if key not in side_rules:
            explicit_side = str(row.get("blockside") or "").strip()
            cardinal = explicit_side if explicit_side and explicit_side != "None" else infer_cardinal_side(coords_raw, rl)
            side_rules[key] = {
                "rl": rl,
                "b": cardinal,
                "_seen": set(),
                "r": [],
            }
        elif row.get("blockside") and side_rules[key]["b"] in ("Left", "Right"):
            side_rules[key]["b"] = str(row["blockside"]).strip()

        sig = (day, from_hr, to_hr, week_mask, holidays)
        if sig not in side_rules[key]["_seen"]:
            side_rules[key]["_seen"].add(sig)
            side_rules[key]["r"].append(
                {
                    "d": day,
                    "f": from_hr,
                    "t": to_hr,
                    "w": week_mask,
                    "h": holidays,
                }
            )

    blocks = []
    for cnn in sorted(by_cnn.keys(), key=lambda cid: (by_cnn[cid]["s"], by_cnn[cid]["l"], cid)):
        blk = by_cnn[cnn]
        sides = []
        for rl in ("L", "R"):
            entry = side_rules.get((cnn, rl))
            if not entry or not entry["r"]:
                continue
            entry["r"].sort(key=lambda x: (DAY_ORDER.get(x["d"], 99), x["f"], x["t"], x["w"]))
            sides.append({"rl": entry["rl"], "b": entry["b"], "r": entry["r"]})
        if sides:
            blocks.append(
                {
                    "id": blk["id"],
                    "s": blk["s"],
                    "l": blk["l"],
                    "c": blk["c"],
                    "sides": sides,
                }
            )

    return {
        "meta": {
            "area": "Hayes Valley & Nearby, San Francisco",
            "source": f"San Francisco Public Works (DataSF {DATASET_ID})",
            "sourceUrl": SOURCE_PAGE,
            "fetchedAt": dt.date.today().isoformat(),
            "bounds": [BOUNDS["south"], BOUNDS["west"], BOUNDS["north"], BOUNDS["east"]],
            "defaultCenter": DEFAULT_CENTER,
            "defaultZoom": DEFAULT_ZOOM,
            "blockCount": len(blocks),
            "sideCount": sum(len(b["sides"]) for b in blocks),
        },
        "blocks": blocks,
    }


def main() -> None:
    root = pathlib.Path(__file__).resolve().parent.parent
    out_path = root / "assets" / "data" / "sf-street-cleaning.json"
    out_path.parent.mkdir(parents=True, exist_ok=True)
    rows = fetch_rows()
    payload = normalize(rows)
    out_path.write_text(json.dumps(payload, separators=(",", ":"), ensure_ascii=False) + "\n", encoding="utf-8")
    meta = payload["meta"]
    print(
        f"Wrote {out_path} ({out_path.stat().st_size:,} bytes): "
        f"{meta['blockCount']} blocks, {meta['sideCount']} curb sides from {len(rows)} rows."
    )


if __name__ == "__main__":
    main()
