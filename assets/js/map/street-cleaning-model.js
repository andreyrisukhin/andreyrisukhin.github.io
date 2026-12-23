/*
 * Pure schedule, timezone, and curb-geometry model for the San Francisco
 * street cleaning map. Runs both in the browser (window.StreetCleaningModel)
 * and in Node.js (module.exports) for unit testing.
 */
(function (root, factory) {
  if (typeof module === "object" && module.exports) {
    module.exports = factory();
  } else {
    root.StreetCleaningModel = factory();
  }
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";

  const SF_TIMEZONE = "America/Los_Angeles";
  const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
  const DAY_FULL = {
    Mon: "Monday",
    Tue: "Tuesday",
    Wed: "Wednesday",
    Thu: "Thursday",
    Fri: "Friday",
    Sat: "Saturday",
    Sun: "Sunday",
    Holiday: "Holiday",
  };
  const DAY_INDEX = { Mon: 0, Tue: 1, Wed: 2, Thu: 3, Fri: 4, Sat: 5, Sun: 6 };
  const SIDE_LABELS = {
    North: "North side",
    South: "South side",
    East: "East side",
    West: "West side",
    NorthEast: "Northeast side",
    NorthWest: "Northwest side",
    SouthEast: "Southeast side",
    SouthWest: "Southwest side",
    Left: "Left side",
    Right: "Right side",
  };

  const METERS_PER_DEG_LAT = 111320;

  const sfPartsFormatter = new Intl.DateTimeFormat("en-US", {
    timeZone: SF_TIMEZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    weekday: "short",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });

  function getSfParts(date) {
    const d = date instanceof Date ? date : new Date(date);
    const parts = sfPartsFormatter.formatToParts(d);
    const map = {};
    for (let i = 0; i < parts.length; i++) {
      map[parts[i].type] = parts[i].value;
    }
    let hour = Number(map.hour);
    if (hour === 24) hour = 0;
    const day = Number(map.day);
    return {
      year: Number(map.year),
      month: Number(map.month),
      day: day,
      weekday: map.weekday,
      hour: hour,
      minute: Number(map.minute),
      weekIndex: Math.floor((day - 1) / 7),
    };
  }

  /**
   * Convert a San Francisco wall-clock date/time (year, month 1..12, day 1..31,
   * hour 0..24, minute 0..59) to UTC epoch milliseconds, respecting PST/PDT.
   */
  function sfWallTimeToEpochMs(year, month, day, hour, minute) {
    let extraDays = 0;
    let h = hour;
    if (h >= 24) {
      extraDays = Math.floor(h / 24);
      h = h % 24;
    }
    const baseUtc = new Date(Date.UTC(year, month - 1, day + extraDays, h, minute || 0, 0, 0));
    const targetY = baseUtc.getUTCFullYear();
    const targetM = baseUtc.getUTCMonth() + 1;
    const targetD = baseUtc.getUTCDate();
    const targetH = baseUtc.getUTCHours();
    const targetMin = baseUtc.getUTCMinutes();
    const targetAsUtcMs = Date.UTC(targetY, targetM - 1, targetD, targetH, targetMin, 0, 0);

    // Refine guess twice so DST transitions resolve accurately.
    let guessMs = targetAsUtcMs + 8 * 3600 * 1000;
    for (let iter = 0; iter < 2; iter++) {
      const p = getSfParts(new Date(guessMs));
      const actualAsUtcMs = Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, 0, 0);
      const diffMs = targetAsUtcMs - actualAsUtcMs;
      if (diffMs === 0) break;
      guessMs += diffMs;
    }
    return guessMs;
  }

  function addCalendarDays(year, month, day, delta) {
    const dt = new Date(Date.UTC(year, month - 1, day + delta));
    const y = dt.getUTCFullYear();
    const m = dt.getUTCMonth() + 1;
    const d = dt.getUTCDate();
    const jsDow = dt.getUTCDay(); // 0=Sun..6=Sat
    const weekday = jsDow === 0 ? "Sun" : DAYS[jsDow - 1];
    return {
      year: y,
      month: m,
      day: d,
      weekday: weekday,
      weekIndex: Math.floor((d - 1) / 7),
    };
  }

  function formatHour(hour) {
    const h = ((hour % 24) + 24) % 24;
    if (h === 0) return "12 AM";
    if (h === 12) return "12 PM";
    return h < 12 ? h + " AM" : h - 12 + " PM";
  }

  function formatTimeRange(fromHour, toHour) {
    const f = ((fromHour % 24) + 24) % 24;
    const t = ((toHour % 24) + 24) % 24;
    const fMeridiem = f < 12 ? "AM" : "PM";
    const tMeridiem = t < 12 ? "AM" : "PM";
    const fNum = f % 12 === 0 ? 12 : f % 12;
    const tNum = t % 12 === 0 ? 12 : t % 12;
    if (fMeridiem === tMeridiem && toHour < 24) {
      return fNum + "\u2013" + tNum + " " + tMeridiem;
    }
    return formatHour(fromHour) + "\u2013" + formatHour(toHour);
  }

  function formatWeekMask(mask) {
    if (!mask || mask === "11111") return "";
    const ordinals = ["1st", "2nd", "3rd", "4th", "5th"];
    const active = [];
    for (let i = 0; i < 5; i++) {
      if (mask[i] === "1") active.push(ordinals[i]);
    }
    if (active.length === 0 || active.length === 5) return "";
    if (active.length === 1) return active[0];
    if (active.length === 2) return active[0] + " & " + active[1];
    return active.slice(0, -1).join(", ") + " & " + active[active.length - 1];
  }

  function formatDayList(days) {
    const unique = [];
    for (let i = 0; i < DAYS.length; i++) {
      if (days.indexOf(DAYS[i]) !== -1) unique.push(DAYS[i]);
    }
    if (unique.length === 7) return "Daily";
    if (unique.length === 5 && unique[0] === "Mon" && unique[1] === "Tue" && unique[2] === "Wed" && unique[3] === "Thu" && unique[4] === "Fri") {
      return "Mon\u2013Fri";
    }
    if (unique.length === 6 && unique[0] === "Mon" && unique[5] === "Sat") {
      return "Mon\u2013Sat";
    }
    return unique.join(", ");
  }

  function formatSideLabel(cardinal) {
    return SIDE_LABELS[cardinal] || (cardinal ? cardinal + " side" : "Curb side");
  }

  /**
   * Group weekday rules sharing identical hours and week-of-month pattern.
   * Returns { entries: [{ daysLabel, timeLabel, weekLabel, holidays, days, from, to, mask }], holidayRules: [...] }.
   */
  function summarizeSideRules(rules) {
    const groups = new Map();
    const holidayRules = [];
    for (let i = 0; i < rules.length; i++) {
      const rule = rules[i];
      if (rule.d === "Holiday") {
        holidayRules.push(rule);
        continue;
      }
      const key = rule.f + "-" + rule.t + "-" + (rule.w || "11111") + "-" + (rule.h ? "1" : "0");
      if (!groups.has(key)) {
        groups.set(key, {
          days: [],
          from: rule.f,
          to: rule.t,
          mask: rule.w || "11111",
          holidays: !!rule.h,
        });
      }
      const g = groups.get(key);
      if (g.days.indexOf(rule.d) === -1) g.days.push(rule.d);
    }

    const entries = [];
    groups.forEach(function (g) {
      g.days.sort(function (a, b) {
        return DAY_INDEX[a] - DAY_INDEX[b];
      });
      entries.push({
        days: g.days,
        daysLabel: formatDayList(g.days),
        timeLabel: formatTimeRange(g.from, g.to),
        weekLabel: formatWeekMask(g.mask),
        holidays: g.holidays,
        from: g.from,
        to: g.to,
        mask: g.mask,
      });
    });

    entries.sort(function (a, b) {
      const da = DAY_INDEX[a.days[0]] ?? 99;
      const db = DAY_INDEX[b.days[0]] ?? 99;
      return da - db || a.from - b.from;
    });

    return { entries: entries, holidayRules: holidayRules };
  }

  function formatCompactSchedule(rules) {
    const summary = summarizeSideRules(rules);
    return summary.entries
      .map(function (e) {
        const prefix = e.weekLabel ? e.weekLabel + " " : "";
        return prefix + e.daysLabel + " " + e.timeLabel;
      })
      .join(" · ");
  }

  function getSideDays(rules) {
    const set = {};
    const out = [];
    for (let i = 0; i < rules.length; i++) {
      const d = rules[i].d;
      if (d !== "Holiday" && !set[d]) {
        set[d] = true;
        out.push(d);
      }
    }
    out.sort(function (a, b) {
      return DAY_INDEX[a] - DAY_INDEX[b];
    });
    return out;
  }

  function getSideCategory(rules) {
    const days = getSideDays(rules);
    if (days.length === 1) return days[0];
    if (days.length > 1) return "Multi";
    return "Other";
  }

  function matchesDayFilter(rules, dayFilter) {
    if (!dayFilter || dayFilter === "All") return true;
    const days = getSideDays(rules);
    if (dayFilter === "Multi") return days.length > 1;
    return days.indexOf(dayFilter) !== -1;
  }

  /**
   * Compute the active or next upcoming street sweeping window in SF time.
   * Scans up to 65 days ahead so every week-of-month schedule resolves.
   */
  function getNextSweep(rules, nowDate) {
    const now = nowDate instanceof Date ? nowDate : new Date(nowDate || Date.now());
    const nowMs = now.getTime();
    const sfNow = getSfParts(now);

    let bestActive = null;
    let bestUpcoming = null;

    for (let offset = 0; offset <= 65; offset++) {
      const cal = addCalendarDays(sfNow.year, sfNow.month, sfNow.day, offset);
      for (let i = 0; i < rules.length; i++) {
        const rule = rules[i];
        if (rule.d !== cal.weekday) continue;
        const mask = rule.w || "11111";
        if (mask[cal.weekIndex] !== "1") continue;

        const startMs = sfWallTimeToEpochMs(cal.year, cal.month, cal.day, rule.f, 0);
        const endHour = rule.t <= rule.f ? rule.t + 24 : rule.t;
        const endMs = sfWallTimeToEpochMs(cal.year, cal.month, cal.day, endHour, 0);

        if (startMs <= nowMs && nowMs < endMs) {
          if (!bestActive || endMs < bestActive.endMs) {
            bestActive = {
              state: "active",
              startMs: startMs,
              endMs: endMs,
              msUntilStart: 0,
              msUntilEnd: endMs - nowMs,
              rule: rule,
              cal: cal,
            };
          }
        } else if (startMs > nowMs) {
          if (!bestUpcoming || startMs < bestUpcoming.startMs) {
            bestUpcoming = {
              state: "upcoming",
              startMs: startMs,
              endMs: endMs,
              msUntilStart: startMs - nowMs,
              msUntilEnd: endMs - nowMs,
              rule: rule,
              cal: cal,
            };
          }
        }
      }
      if (bestActive) return bestActive;
      if (bestUpcoming && offset >= 1) return bestUpcoming;
    }

    return bestUpcoming;
  }

  function sweepsOnSfDate(rules, nowDate) {
    const now = nowDate instanceof Date ? nowDate : new Date(nowDate || Date.now());
    const sfNow = getSfParts(now);
    for (let i = 0; i < rules.length; i++) {
      const rule = rules[i];
      if (rule.d !== sfNow.weekday) continue;
      const mask = rule.w || "11111";
      if (mask[sfNow.weekIndex] === "1") return true;
    }
    return false;
  }

  function isSafeForWindow(rules, nowDate, windowHours) {
    const next = getNextSweep(rules, nowDate);
    if (!next) return { safe: true, next: null };
    if (next.state === "active") return { safe: false, next: next };
    const safe = next.msUntilStart >= windowHours * 3600 * 1000;
    return { safe: safe, next: next };
  }

  function formatDuration(ms) {
    const totalMinutes = Math.max(0, Math.round(ms / 60000));
    if (totalMinutes < 60) return totalMinutes + "m";
    const hours = Math.floor(totalMinutes / 60);
    const mins = totalMinutes % 60;
    if (hours < 24) return mins > 0 ? hours + "h " + mins + "m" : hours + "h";
    const days = Math.floor(hours / 24);
    const remHours = hours % 24;
    return remHours > 0 ? days + "d " + remHours + "h" : days + "d";
  }

  function formatNextSweepLabel(next) {
    if (!next) return "No scheduled sweep";
    if (next.state === "active") {
      return "Sweeping now (ends in " + formatDuration(next.msUntilEnd) + ")";
    }
    const monthNames = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
    const datePart = next.cal.weekday + " " + monthNames[next.cal.month - 1] + " " + next.cal.day;
    const timePart = formatTimeRange(next.rule.f, next.rule.t);
    return datePart + ", " + timePart + " (in " + formatDuration(next.msUntilStart) + ")";
  }

  /**
   * Offset a [lat, lng] polyline perpendicular to its direction onto the L or R
   * curb side and trim both ends slightly so curbs do not overlap at corners.
   */
  function offsetPolyline(coordsLatLng, rl, offsetMeters, trimMeters) {
    if (!Array.isArray(coordsLatLng) || coordsLatLng.length < 2) return coordsLatLng || [];
    const offset = typeof offsetMeters === "number" ? offsetMeters : 4.2;
    const trim = typeof trimMeters === "number" ? trimMeters : 6.0;

    let sumLat = 0;
    for (let i = 0; i < coordsLatLng.length; i++) sumLat += coordsLatLng[i][0];
    const refLat = sumLat / coordsLatLng.length;
    const refLng = coordsLatLng[0][1];
    const mPerDegLng = METERS_PER_DEG_LAT * Math.cos((refLat * Math.PI) / 180);

    // Project to local meters (x = east, y = north)
    const pts = coordsLatLng.map(function (c) {
      return [(c[1] - refLng) * mPerDegLng, (c[0] - refLat) * METERS_PER_DEG_LAT];
    });

    // Compute total length and trim ends proportionally if short
    const segLens = [];
    let totalLen = 0;
    for (let i = 0; i < pts.length - 1; i++) {
      const dx = pts[i + 1][0] - pts[i][0];
      const dy = pts[i + 1][1] - pts[i][1];
      const len = Math.hypot(dx, dy);
      segLens.push(len);
      totalLen += len;
    }
    if (totalLen < 1e-6) return coordsLatLng;

    const effTrim = Math.min(trim, totalLen * 0.22);

    function pointAtDist(dist) {
      let acc = 0;
      for (let i = 0; i < segLens.length; i++) {
        const len = segLens[i];
        if (acc + len >= dist || i === segLens.length - 1) {
          const t = len > 1e-6 ? Math.max(0, Math.min(1, (dist - acc) / len)) : 0;
          return [pts[i][0] + (pts[i + 1][0] - pts[i][0]) * t, pts[i][1] + (pts[i + 1][1] - pts[i][1]) * t];
        }
        acc += len;
      }
      return pts[pts.length - 1];
    }

    // Build trimmed polyline in local meters
    const trimmed = [];
    if (effTrim > 0.2) {
      trimmed.push(pointAtDist(effTrim));
      let acc = 0;
      for (let i = 0; i < segLens.length; i++) {
        acc += segLens[i];
        if (acc > effTrim + 0.1 && acc < totalLen - effTrim - 0.1) {
          trimmed.push(pts[i + 1]);
        }
      }
      trimmed.push(pointAtDist(totalLen - effTrim));
    } else {
      for (let i = 0; i < pts.length; i++) trimmed.push(pts[i]);
    }

    // Compute unit normals per segment (Left = (-dy, dx), Right = (dy, -dx))
    const sign = rl === "L" ? 1 : -1;
    const normals = [];
    for (let i = 0; i < trimmed.length - 1; i++) {
      const dx = trimmed[i + 1][0] - trimmed[i][0];
      const dy = trimmed[i + 1][1] - trimmed[i][1];
      const len = Math.hypot(dx, dy) || 1;
      normals.push([(-dy / len) * sign, (dx / len) * sign]);
    }

    const shifted = [];
    for (let i = 0; i < trimmed.length; i++) {
      let nx, ny;
      if (i === 0) {
        nx = normals[0][0];
        ny = normals[0][1];
      } else if (i === trimmed.length - 1) {
        nx = normals[normals.length - 1][0];
        ny = normals[normals.length - 1][1];
      } else {
        const ax = normals[i - 1][0] + normals[i][0];
        const ay = normals[i - 1][1] + normals[i][1];
        const alen = Math.hypot(ax, ay);
        if (alen > 0.2) {
          // Mild miter scale clamped at 1.5x to avoid spikes at sharp bends
          const dot = normals[i - 1][0] * (ax / alen) + normals[i - 1][1] * (ay / alen);
          const scale = Math.min(1.5, 1 / Math.max(0.5, dot));
          nx = (ax / alen) * scale;
          ny = (ay / alen) * scale;
        } else {
          nx = normals[i][0];
          ny = normals[i][1];
        }
      }
      const sx = trimmed[i][0] + nx * offset;
      const sy = trimmed[i][1] + ny * offset;
      shifted.push([refLat + sy / METERS_PER_DEG_LAT, refLng + sx / mPerDegLng]);
    }

    return shifted;
  }

  function formatStreetLabel(name) {
    if (!name) return "";
    return String(name)
      .trim()
      .replace(/,\s*Frontage\b.*$/i, "")
      .replace(/^0(?=\d)/, "");
  }

  function isFrontageStreet(name) {
    return /,\s*Frontage\b/i.test(String(name || ""));
  }

  function polylineLengthMeters(coordsLatLng) {
    if (!Array.isArray(coordsLatLng) || coordsLatLng.length < 2) return 0;
    const refLat = coordsLatLng[0][0];
    const mPerDegLng = METERS_PER_DEG_LAT * Math.cos((refLat * Math.PI) / 180);
    let total = 0;
    for (let i = 0; i < coordsLatLng.length - 1; i++) {
      const dx = (coordsLatLng[i + 1][1] - coordsLatLng[i][1]) * mPerDegLng;
      const dy = (coordsLatLng[i + 1][0] - coordsLatLng[i][0]) * METERS_PER_DEG_LAT;
      total += Math.hypot(dx, dy);
    }
    return total;
  }

  function coordsClose(a, b, tolDeg) {
    return Math.abs(a[0] - b[0]) <= tolDeg && Math.abs(a[1] - b[1]) <= tolDeg;
  }

  function segmentUnitDir(p0, p1) {
    const dx = p1[1] - p0[1];
    const dy = p1[0] - p0[0];
    const len = Math.hypot(dx, dy);
    if (len < 1e-9) return [0, 0];
    return [dx / len, dy / len];
  }

  /**
   * Stitch contiguous collinear street blocks sharing a display name into
   * continuous corridor polylines so alley-split streets still label cleanly
   * across every zoom level.
   */
  function buildStreetCorridors(blocks) {
    if (!Array.isArray(blocks) || blocks.length === 0) return [];
    const nonFrontageNames = new Set();
    for (let i = 0; i < blocks.length; i++) {
      const b = blocks[i];
      if (!b || !b.s || !Array.isArray(b.c) || b.c.length < 2) continue;
      if (!isFrontageStreet(b.s)) {
        nonFrontageNames.add(formatStreetLabel(b.s));
      }
    }

    const groups = new Map();
    for (let i = 0; i < blocks.length; i++) {
      const b = blocks[i];
      if (!b || !b.s || !Array.isArray(b.c) || b.c.length < 2) continue;
      const label = formatStreetLabel(b.s);
      if (!label) continue;
      if (isFrontageStreet(b.s) && nonFrontageNames.has(label)) continue;
      if (!groups.has(label)) groups.set(label, []);
      groups.get(label).push(b);
    }

    const tol = 0.00014;
    const corridors = [];

    groups.forEach(function (groupBlocks, label) {
      // Deduplicate dual-carriageway blocks that share identical endpoints.
      const deduped = [];
      for (let i = 0; i < groupBlocks.length; i++) {
        const b = groupBlocks[i];
        const first = b.c[0];
        const last = b.c[b.c.length - 1];
        let dup = null;
        for (let j = 0; j < deduped.length; j++) {
          const ex = deduped[j];
          const ef = ex.coords[0];
          const el = ex.coords[ex.coords.length - 1];
          if ((coordsClose(first, ef, 1e-5) && coordsClose(last, el, 1e-5)) || (coordsClose(first, el, 1e-5) && coordsClose(last, ef, 1e-5))) {
            dup = ex;
            break;
          }
        }
        if (dup) {
          dup.blockIds.push(b.id);
        } else {
          deduped.push({ coords: b.c.slice(), blockIds: [b.id] });
        }
      }

      const used = new Array(deduped.length).fill(false);
      for (let i = 0; i < deduped.length; i++) {
        if (used[i]) continue;
        used[i] = true;
        let chain = deduped[i].coords.slice();
        const blockIds = deduped[i].blockIds.slice();

        let extended = true;
        while (extended) {
          extended = false;
          const head = chain[0];
          const headDir = segmentUnitDir(chain[1], chain[0]);
          const tail = chain[chain.length - 1];
          const tailDir = segmentUnitDir(chain[chain.length - 2], tail);

          let bestIdx = -1;
          let bestAttach = null;
          let bestDot = 0.5;

          for (let j = 0; j < deduped.length; j++) {
            if (used[j]) continue;
            const seg = deduped[j].coords;
            const sFirst = seg[0];
            const sLast = seg[seg.length - 1];
            const sFwd = segmentUnitDir(sFirst, seg[1]);
            const sRev = segmentUnitDir(sLast, seg[seg.length - 2]);

            if (coordsClose(tail, sFirst, tol)) {
              const dot = tailDir[0] * sFwd[0] + tailDir[1] * sFwd[1];
              if (dot > bestDot) {
                bestDot = dot;
                bestIdx = j;
                bestAttach = "tail-fwd";
              }
            }
            if (coordsClose(tail, sLast, tol)) {
              const dot = tailDir[0] * sRev[0] + tailDir[1] * sRev[1];
              if (dot > bestDot) {
                bestDot = dot;
                bestIdx = j;
                bestAttach = "tail-rev";
              }
            }
            if (coordsClose(head, sLast, tol)) {
              const dot = headDir[0] * sRev[0] + headDir[1] * sRev[1];
              if (dot > bestDot) {
                bestDot = dot;
                bestIdx = j;
                bestAttach = "head-fwd";
              }
            }
            if (coordsClose(head, sFirst, tol)) {
              const dot = headDir[0] * sFwd[0] + headDir[1] * sFwd[1];
              if (dot > bestDot) {
                bestDot = dot;
                bestIdx = j;
                bestAttach = "head-rev";
              }
            }
          }

          if (bestIdx !== -1) {
            used[bestIdx] = true;
            const seg = deduped[bestIdx].coords;
            for (let k = 0; k < deduped[bestIdx].blockIds.length; k++) {
              blockIds.push(deduped[bestIdx].blockIds[k]);
            }
            if (bestAttach === "tail-fwd") {
              chain = chain.concat(seg.slice(1));
            } else if (bestAttach === "tail-rev") {
              chain = chain.concat(seg.slice(0, -1).reverse());
            } else if (bestAttach === "head-fwd") {
              chain = seg.slice(0, -1).concat(chain);
            } else if (bestAttach === "head-rev") {
              chain = seg.slice(1).reverse().concat(chain);
            }
            extended = true;
          }
        }

        corridors.push({
          name: label,
          coords: chain,
          blockIds: blockIds,
          lengthMeters: polylineLengthMeters(chain),
        });
      }
    });

    corridors.sort(function (a, b) {
      return b.lengthMeters - a.lengthMeters || a.name.localeCompare(b.name);
    });
    return corridors;
  }

  function normalizeUprightAngle(rad) {
    let a = rad;
    while (a > Math.PI / 2) a -= Math.PI;
    while (a <= -Math.PI / 2) a += Math.PI;
    return a;
  }

  /**
   * Separating Axis Theorem overlap test for two oriented rectangles
   * { cx, cy, halfW, halfH, cos, sin }.
   */
  function orientedBoxesOverlap(a, b) {
    const dx = b.cx - a.cx;
    const dy = b.cy - a.cy;
    const axes = [
      [a.cos, a.sin],
      [-a.sin, a.cos],
      [b.cos, b.sin],
      [-b.sin, b.cos],
    ];
    for (let i = 0; i < 4; i++) {
      const ax = axes[i][0];
      const ay = axes[i][1];
      const dist = Math.abs(dx * ax + dy * ay);
      const projA = a.halfW * Math.abs(a.cos * ax + a.sin * ay) + a.halfH * Math.abs(-a.sin * ax + a.cos * ay);
      const projB = b.halfW * Math.abs(b.cos * ax + b.sin * ay) + b.halfH * Math.abs(-b.sin * ax + b.cos * ay);
      if (dist > projA + projB) return false;
    }
    return true;
  }

  /**
   * Sample upright label positions along a screen-space polyline [{ x, y }, ...]
   * clipped to the visible viewport bounds.
   */
  function samplePolylineLabels(screenPts, opts) {
    if (!Array.isArray(screenPts) || screenPts.length < 2) return [];
    const o = opts || {};
    const minX = o.minX != null ? o.minX : 0;
    const maxX = o.maxX != null ? o.maxX : 1000;
    const minY = o.minY != null ? o.minY : 0;
    const maxY = o.maxY != null ? o.maxY : 1000;
    const labelWidth = o.labelWidth || 50;
    const intervalPx = o.intervalPx || 200;
    const minVisibleLenPx = o.minVisibleLenPx != null ? o.minVisibleLenPx : 36;

    const cum = [0];
    for (let i = 0; i < screenPts.length - 1; i++) {
      const dx = screenPts[i + 1].x - screenPts[i].x;
      const dy = screenPts[i + 1].y - screenPts[i].y;
      cum.push(cum[i] + Math.hypot(dx, dy));
    }
    const totalLen = cum[cum.length - 1];
    if (totalLen < minVisibleLenPx) return [];

    function pointAt(dist) {
      const d = Math.max(0, Math.min(totalLen, dist));
      for (let i = 0; i < cum.length - 1; i++) {
        if (cum[i + 1] >= d || i === cum.length - 2) {
          const segLen = cum[i + 1] - cum[i];
          const t = segLen > 1e-6 ? (d - cum[i]) / segLen : 0;
          return {
            x: screenPts[i].x + (screenPts[i + 1].x - screenPts[i].x) * t,
            y: screenPts[i].y + (screenPts[i + 1].y - screenPts[i].y) * t,
          };
        }
      }
      return screenPts[screenPts.length - 1];
    }

    function inside(p) {
      return p.x >= minX && p.x <= maxX && p.y >= minY && p.y <= maxY;
    }

    // Walk in 12px steps to locate contiguous runs inside the viewport.
    const step = 12;
    const runs = [];
    let runStart = null;
    for (let d = 0; d <= totalLen; d += step) {
      const p = pointAt(d);
      if (inside(p)) {
        if (runStart === null) runStart = d;
      } else if (runStart !== null) {
        runs.push([runStart, d - step]);
        runStart = null;
      }
    }
    if (runStart !== null) {
      runs.push([runStart, totalLen]);
    }

    const out = [];
    const span = Math.max(20, labelWidth * 0.65);

    for (let r = 0; r < runs.length; r++) {
      const a = runs[r][0];
      const b = runs[r][1];
      const runLen = b - a;
      if (runLen < minVisibleLenPx) continue;

      const count = Math.max(1, Math.floor(runLen / intervalPx));
      const stride = runLen / count;
      for (let k = 0; k < count; k++) {
        const d = a + stride * (k + 0.5);
        const pt = pointAt(d);
        if (!inside(pt)) continue;
        const p0 = pointAt(d - span * 0.5);
        const p1 = pointAt(d + span * 0.5);
        const dx = p1.x - p0.x;
        const dy = p1.y - p0.y;
        if (Math.hypot(dx, dy) < 2) continue;
        out.push({
          x: pt.x,
          y: pt.y,
          angle: normalizeUprightAngle(Math.atan2(dy, dx)),
          visibleLen: runLen,
        });
      }
    }

    return out;
  }

  return {
    SF_TIMEZONE: SF_TIMEZONE,
    DAYS: DAYS,
    DAY_FULL: DAY_FULL,
    getSfParts: getSfParts,
    sfWallTimeToEpochMs: sfWallTimeToEpochMs,
    addCalendarDays: addCalendarDays,
    formatHour: formatHour,
    formatTimeRange: formatTimeRange,
    formatWeekMask: formatWeekMask,
    formatDayList: formatDayList,
    formatSideLabel: formatSideLabel,
    summarizeSideRules: summarizeSideRules,
    formatCompactSchedule: formatCompactSchedule,
    getSideDays: getSideDays,
    getSideCategory: getSideCategory,
    matchesDayFilter: matchesDayFilter,
    getNextSweep: getNextSweep,
    sweepsOnSfDate: sweepsOnSfDate,
    isSafeForWindow: isSafeForWindow,
    formatDuration: formatDuration,
    formatNextSweepLabel: formatNextSweepLabel,
    offsetPolyline: offsetPolyline,
    formatStreetLabel: formatStreetLabel,
    buildStreetCorridors: buildStreetCorridors,
    normalizeUprightAngle: normalizeUprightAngle,
    orientedBoxesOverlap: orientedBoxesOverlap,
    samplePolylineLabels: samplePolylineLabels,
  };
});
