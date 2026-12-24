#!/usr/bin/env python3
"""Deterministic builder for assets/js/fireplace/song-scores.mjs from pinned MIDI / MusicXML sources.

Usage:
  PATH="/home/risuka/.local/bin:$PATH" uv run --with mido python3 _scripts/fireplace-build-scores.py
  PATH="/home/risuka/.local/bin:$PATH" uv run --with mido python3 _scripts/fireplace-build-scores.py --check
"""

import argparse
import hashlib
import json
import os
import subprocess
import sys
import xml.etree.ElementTree as ET

import mido

REPO_ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DEFAULT_MANIFEST = os.path.join(REPO_ROOT, "_scripts", "fireplace-scores-manifest.json")
DEFAULT_MIDI_DIR = os.path.expanduser("~/data/fireplace-scores/midi")
DEFAULT_OUT = os.path.join(REPO_ROOT, "assets", "js", "fireplace", "song-scores.mjs")

STEP_SEMI = {"C": 0, "D": 2, "E": 4, "F": 5, "G": 7, "A": 9, "B": 11}


def sha256_file(path: str) -> str:
    h = hashlib.sha256()
    with open(path, "rb") as f:
        for chunk in iter(lambda: f.read(65536), b""):
            h.update(chunk)
    return h.hexdigest()


def parse_musicxml(path: str):
    tree = ET.parse(path)
    root = tree.getroot()
    divisions = 1
    bpm = 92.0
    notes = []
    tied = {}
    cur_sec = 0.0
    for measure in root.findall(".//part[1]/measure"):
        for sound in measure.findall(".//sound"):
            if sound.attrib.get("tempo"):
                try:
                    bpm = float(sound.attrib["tempo"])
                except ValueError:
                    pass
        div_el = measure.find("attributes/divisions")
        if div_el is not None and div_el.text:
            divisions = max(1, int(div_el.text))
        sec_per_div = (60.0 / bpm) / divisions
        cursor = 0
        last_onset = 0
        max_cursor = 0
        for elem in measure:
            tag = elem.tag
            if tag == "backup":
                cursor = max(0, cursor - int(elem.findtext("duration") or 0))
            elif tag == "forward":
                cursor += int(elem.findtext("duration") or 0)
                max_cursor = max(max_cursor, cursor)
            elif tag == "note":
                if elem.find("grace") is not None:
                    continue
                is_chord = elem.find("chord") is not None
                dur_divs = int(elem.findtext("duration") or 0)
                onset_div = last_onset if is_chord else cursor
                if not is_chord:
                    last_onset = cursor
                    cursor += dur_divs
                    max_cursor = max(max_cursor, cursor)
                if elem.find("rest") is not None:
                    continue
                p = elem.find("pitch")
                if p is None:
                    continue
                midi = (
                    (int(p.findtext("octave")) + 1) * 12
                    + STEP_SEMI[p.findtext("step")]
                    + int(float(p.findtext("alter") or 0))
                )
                staff = int(elem.findtext("staff") or 1)
                start_s = cur_sec + onset_div * sec_per_div
                dur_s = max(0.05, dur_divs * sec_per_div)
                ties = {t.attrib.get("type") for t in elem.findall("tie")}
                key = (staff, midi)
                if "stop" in ties and key in tied:
                    tied[key][1] += dur_s
                    if "start" not in ties:
                        notes.append(tuple(tied.pop(key)))
                elif "start" in ties:
                    tied[key] = [start_s, dur_s, midi, staff]
                else:
                    notes.append((start_s, dur_s, midi, staff))
        cur_sec += max_cursor * sec_per_div
    for key in sorted(tied):
        notes.append(tuple(tied[key]))
    notes.sort(key=lambda x: (x[0], -x[2], x[3]))
    return notes, bpm


def parse_midi(path: str, min_dur: float, max_dur: float):
    mid = mido.MidiFile(path)
    tpb = mid.ticks_per_beat
    events = []
    for ti, tr in enumerate(mid.tracks):
        t = 0
        for mi, msg in enumerate(tr):
            t += msg.time
            # Deterministic order at identical ticks: meta/tempo before note_off before note_on
            kind_pri = 0 if msg.type == "set_tempo" else (1 if msg.type == "note_off" or (msg.type == "note_on" and msg.velocity == 0) else 2)
            events.append((t, kind_pri, ti, mi, msg))
    events.sort(key=lambda x: (x[0], x[1], x[2], x[3]))

    tempo = 500000
    bpm0 = 120.0
    got_bpm = False
    cur_tick = 0
    cur_sec = 0.0
    active = {}
    notes = []

    for tick, _, ti, _, msg in events:
        dt = tick - cur_tick
        if dt > 0:
            cur_sec += mido.tick2second(dt, tpb, tempo)
            cur_tick = tick
        if msg.type == "set_tempo":
            tempo = msg.tempo
            if not got_bpm:
                bpm0 = mido.tempo2bpm(tempo)
                got_bpm = True
        elif getattr(msg, "channel", 0) == 9:
            continue
        elif msg.type == "note_on" and msg.velocity > 0:
            key = (ti, msg.channel, msg.note)
            if key in active:
                st = active.pop(key)
                if cur_sec - st >= min_dur:
                    notes.append((st, min(max_dur, cur_sec - st), msg.note, ti))
            active[key] = cur_sec
        elif msg.type == "note_off" or (msg.type == "note_on" and msg.velocity == 0):
            key = (ti, msg.channel, msg.note)
            if key in active:
                st = active.pop(key)
                if cur_sec - st >= min_dur:
                    notes.append((st, min(max_dur, cur_sec - st), msg.note, ti))
    for key in sorted(active):
        ti, _, note = key
        st = active[key]
        if cur_sec - st >= min_dur:
            notes.append((st, min(max_dur, cur_sec - st), note, ti))
    notes.sort(key=lambda x: (x[0], -x[2], x[3]))
    return notes, bpm0


def extract_full_events(raw_notes, bpm: float, time_scale: float, defaults: dict):
    if not raw_notes:
        return [], 120, 4.0

    cluster_sec = float(defaults.get("onsetClusterMs", 35)) / 1000.0
    max_poly = int(defaults.get("maxPolyphony", 5))
    max_dur = float(defaults.get("maxNoteDurSec", 3.2))
    end_pad = float(defaults.get("endPadSec", 0.75))

    t0 = raw_notes[0][0]
    scaled = [
        ((st - t0) * time_scale, min(max_dur, dur * time_scale), midi, tr)
        for st, dur, midi, tr in raw_notes
    ]

    # Identify lowest-median track as bass/left-hand if multi-track
    tr_pitches = {}
    for _, _, midi, tr in scaled:
        tr_pitches.setdefault(tr, []).append(midi)
    tr_med = {tr: sorted(ps)[len(ps) // 2] for tr, ps in tr_pitches.items()}
    low_tracks = set()
    if len(tr_med) >= 2:
        min_med = min(tr_med.values())
        max_med = max(tr_med.values())
        if max_med - min_med >= 7:
            low_tracks = {tr for tr, m in tr_med.items() if m <= min_med + 4}

    clusters = []
    for ev in scaled:
        if clusters and ev[0] - clusters[-1][0][0] <= cluster_sec:
            clusters[-1].append(ev)
        else:
            clusters.append([ev])

    out = []
    for cl in clusters:
        by_midi = {}
        for st, dur, midi, tr in cl:
            prev = by_midi.get(midi)
            if prev is None or dur > prev[1] or (dur == prev[1] and tr < prev[3]):
                by_midi[midi] = (st, dur, midi, tr)
        items = sorted(by_midi.values(), key=lambda x: (-x[2], x[3]))

        if len(items) > max_poly:
            inner = items[1:-1]
            keep_inner = max(0, max_poly - 2)
            step = max(1, len(inner) // max(1, keep_inner))
            items = [items[0]] + inner[::step][:keep_inner] + [items[-1]]

        lead_assigned = False
        for st, dur, midi, tr in items:
            is_low_tr = tr in low_tracks
            if not lead_assigned and not is_low_tr and midi >= 52:
                role = 0
                lead_assigned = True
            elif is_low_tr or midi < 55:
                role = 2
            else:
                role = 1
            eff_dur = max(0.06, min(max_dur, dur))
            start_cs = max(0, int(round(st * 100)))
            dur_cs = max(6, min(int(round(max_dur * 100)), int(round(eff_dur * 100))))
            out.append([start_cs, dur_cs, int(midi), role])

    out.sort(key=lambda e: (e[0], e[3], -e[2], -e[1]))
    if not any(e[3] == 0 for e in out) and out:
        out[0][3] = 0

    # Let the final chord complete its full decay before looping or advancing tracks.
    max_end = max((e[0] + e[1]) / 100.0 for e in out)
    loop_sec = round(max_end + end_pad, 2)
    eff_bpm = int(round(max(50, min(180, bpm / time_scale))))
    return out, eff_bpm, loop_sec


def render_module(pieces: list) -> str:
    lines = [
        "// Ground-truth seasonal song scores generated deterministically by _scripts/fireplace-build-scores.py",
        "// from _scripts/fireplace-scores-manifest.json (complete arrangements, no mid-song cutoffs).",
        "// Each note event is [startCs, durCs, midi, role] where times are centiseconds (0.01 s)",
        "// and role is 0 (lead melody), 1 (inner harmony), or 2 (bass).",
        "",
        "export const SONG_SCORES = Object.freeze({",
    ]
    for p in pieces:
        lines.append(f'  "{p["id"]}": {{')
        lines.append(f'    title: {json.dumps(p["title"])},')
        lines.append(f'    style: {json.dumps(p["style"])},')
        lines.append(f'    bpm: {p["bpm"]},')
        lines.append(f'    loopSec: {p["loopSec"]},')
        flat = []
        for s, d, m, r in p["notes"]:
            flat.extend([s, d, m, r])
        lines.append("    events: [")
        for i in range(0, len(flat), 24):
            chunk = ", ".join(str(x) for x in flat[i : i + 24])
            lines.append(f"      {chunk},")
        lines.append("    ],")
        lines.append("  },")
    lines.append("});")
    lines.append("")
    raw = "\n".join(lines)
    prettier_bin = os.path.join(REPO_ROOT, "node_modules", ".bin", "prettier")
    if os.path.exists(prettier_bin):
        res = subprocess.run(
            [prettier_bin, "--stdin-filepath", "assets/js/fireplace/song-scores.mjs"],
            input=raw,
            text=True,
            capture_output=True,
            cwd=REPO_ROOT,
            check=True,
        )
        return res.stdout
    return raw


def main():
    ap = argparse.ArgumentParser(description="Build fireplace song-scores.mjs deterministically from pinned manifest.")
    ap.add_argument("--manifest", default=DEFAULT_MANIFEST)
    ap.add_argument("--midi-dir", default=DEFAULT_MIDI_DIR)
    ap.add_argument("--out", default=DEFAULT_OUT)
    ap.add_argument("--check", action="store_true", help="Exit non-zero if generated output differs from --out")
    ap.add_argument("--skip-hash-check", action="store_true", help="Skip source sha256 verification")
    args = ap.parse_args()

    manifest = json.load(open(args.manifest))
    defaults = manifest.get("defaults", {})
    min_dur = float(defaults.get("minNoteDurSec", 0.03))
    max_dur = float(defaults.get("maxNoteDurSec", 3.2))

    pieces = []
    total_notes = 0
    for song in manifest["songs"]:
        sid = song["id"]
        if song["sourceType"] == "musicxml":
            src_path = os.path.join(REPO_ROOT, song["repoPath"])
        else:
            src_path = os.path.join(args.midi_dir, f"{sid}.mid")

        if not os.path.exists(src_path):
            print(f"ERROR: Missing source file for {sid}: {src_path}", file=sys.stderr)
            sys.exit(1)

        if not args.skip_hash_check and song.get("sha256"):
            actual = sha256_file(src_path)
            if actual != song["sha256"]:
                print(
                    f"ERROR: SHA-256 mismatch for {sid} ({src_path}): got {actual}, expected {song['sha256']}",
                    file=sys.stderr,
                )
                sys.exit(1)

        if song["sourceType"] == "musicxml":
            raw, bpm = parse_musicxml(src_path)
        else:
            raw, bpm = parse_midi(src_path, min_dur, max_dur)

        notes, eff_bpm, loop_sec = extract_full_events(raw, bpm, float(song["timeScale"]), defaults)
        total_notes += len(notes)
        pieces.append(
            {
                "id": sid,
                "title": song["title"],
                "style": song["style"],
                "bpm": eff_bpm,
                "loopSec": loop_sec,
                "notes": notes,
            }
        )
        r0 = sum(1 for n in notes if n[3] == 0)
        r1 = sum(1 for n in notes if n[3] == 1)
        r2 = sum(1 for n in notes if n[3] == 2)
        print(
            f"{sid:24s} bpm={eff_bpm:3d} full={loop_sec:6.2f}s notes={len(notes):4d} "
            f"(lead={r0:4d}, harm={r1:4d}, bass={r2:4d})"
        )

    content = render_module(pieces)
    if args.check:
        if not os.path.exists(args.out):
            print(f"FAIL: {args.out} does not exist.", file=sys.stderr)
            sys.exit(1)
        existing = open(args.out, "r", encoding="utf-8").read()
        if existing != content:
            print(f"FAIL: {args.out} differs from deterministic manifest build.", file=sys.stderr)
            sys.exit(1)
        print(f"OK: {args.out} matches deterministic build ({len(content):,} bytes, {total_notes:,} notes).")
        return

    with open(args.out, "w", encoding="utf-8") as f:
        f.write(content)
    print(f"\nWrote {args.out} ({len(content):,} bytes, {total_notes:,} notes across {len(pieces)} complete songs)")


if __name__ == "__main__":
    main()
