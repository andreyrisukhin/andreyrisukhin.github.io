// node _scripts/home-bayan-test.js
const assert = require("node:assert/strict");
const { createPlayTracker } = require("../assets/js/home-bayan.js");

// Emits bayan-play once on first interaction and bayan-session once on flush.
{
  const events = [];
  const t = createPlayTracker(
    "home",
    (name, payload) => events.push({ name, payload }),
    () => false
  );
  t.flush();
  assert.equal(events.length, 0, "Idle visitor emits nothing on exit");

  t.record("note", "C4");
  t.record("note", "E4");
  t.record("chord", "Am");
  assert.equal(events.length, 1, "Only first interaction fires bayan-play");
  assert.deepEqual(events[0], { name: "bayan-play", payload: { source: "home", kind: "note", first: "C4" } });

  t.flush();
  t.flush();
  assert.equal(events.length, 2, "Flush emits bayan-session once");
  assert.deepEqual(events[1], { name: "bayan-session", payload: { source: "home", notes: 2, chords: 1 } });
}

// Honors Do Not Track.
{
  const events = [];
  const t = createPlayTracker(
    "home",
    (name, payload) => events.push({ name, payload }),
    () => true
  );
  t.record("note", "C4");
  t.flush();
  assert.equal(events.length, 0, "DNT suppresses all bayan events");
}

console.log("Homepage bayan analytics tests passed.");
