const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { parseRange, resolveMeasureRange, resolveStaffMap, sliceMusicXml } = require("../assets/js/sheet-music/excerpts.js");

// Minimal DOMParser-compatible XML shim built on a tiny pure-JS DOM so this test
// runs with zero external dependencies in Node.
function parseXml(xmlStr) {
  const attrsRe = /([A-Za-z_][\w:.-]*)\s*=\s*"([^"]*)"/g;
  const tagRe = /<!--[\s\S]*?-->|<\?[\s\S]*?\?>|<!DOCTYPE[\s\S]*?>|<\/([A-Za-z_][\w:.-]*)\s*>|<([A-Za-z_][\w:.-]*)([^>]*?)(\/?)>|([^<]+)/g;
  const createEl = (tagName) => {
    const el = {
      nodeType: 1,
      tagName,
      attributes: {},
      childNodes: [],
      parentNode: null,
      get firstChild() {
        return this.childNodes[0] || null;
      },
      get nextSibling() {
        if (!this.parentNode) return null;
        const i = this.parentNode.childNodes.indexOf(this);
        return i >= 0 ? this.parentNode.childNodes[i + 1] || null : null;
      },
      get textContent() {
        return this.childNodes.map((c) => (c.nodeType === 3 ? c.data : c.textContent)).join("");
      },
      set textContent(val) {
        this.childNodes = [{ nodeType: 3, data: String(val), parentNode: this }];
      },
      getAttribute(k) {
        return Object.prototype.hasOwnProperty.call(this.attributes, k) ? this.attributes[k] : null;
      },
      setAttribute(k, v) {
        this.attributes[k] = String(v);
      },
      appendChild(child) {
        if (child.parentNode) child.parentNode.removeChild(child);
        child.parentNode = this;
        this.childNodes.push(child);
        return child;
      },
      insertBefore(child, ref) {
        if (!ref) return this.appendChild(child);
        if (child.parentNode) child.parentNode.removeChild(child);
        const i = this.childNodes.indexOf(ref);
        child.parentNode = this;
        if (i === -1) this.childNodes.push(child);
        else this.childNodes.splice(i, 0, child);
        return child;
      },
      removeChild(child) {
        const i = this.childNodes.indexOf(child);
        if (i >= 0) this.childNodes.splice(i, 1);
        child.parentNode = null;
        return child;
      },
      querySelector(sel) {
        const parts = sel.split(">").map((s) => s.trim());
        const find = (node, idx) => {
          for (const c of node.childNodes) {
            if (c.nodeType !== 1) continue;
            if (c.tagName === parts[idx]) {
              if (idx === parts.length - 1) return c;
              const deeper = find(c, idx + 1);
              if (deeper) return deeper;
            }
          }
          return null;
        };
        if (parts[0] === this.tagName) return parts.length === 1 ? this : find(this, 1);
        return find(this, 0);
      },
    };
    return el;
  };
  const cloneNode = (node, deep) => {
    if (node.nodeType === 3) return { nodeType: 3, data: node.data, parentNode: null };
    const copy = createEl(node.tagName);
    copy.attributes = { ...node.attributes };
    if (deep) {
      for (const c of node.childNodes) copy.appendChild(cloneNode(c, true));
    }
    return copy;
  };
  const makeDoc = (rootEl) => ({
    documentElement: rootEl,
    createElement: createEl,
    importNode: (node, deep) => cloneNode(node, deep),
    querySelector: (sel) => rootEl.querySelector(sel),
    implementation: {
      createDocument: (_ns, qname) => makeDoc(createEl(qname)),
    },
  });

  const stack = [];
  let rootEl = null;
  let m;
  while ((m = tagRe.exec(xmlStr))) {
    if (m[1]) {
      stack.pop();
    } else if (m[2]) {
      const el = createEl(m[2]);
      let am;
      attrsRe.lastIndex = 0;
      while ((am = attrsRe.exec(m[3] || ""))) el.setAttribute(am[1], am[2]);
      if (stack.length) stack[stack.length - 1].appendChild(el);
      else rootEl = el;
      if (!m[4]) stack.push(el);
    } else if (m[5] && stack.length) {
      if (m[5].trim()) stack[stack.length - 1].childNodes.push({ nodeType: 3, data: m[5], parentNode: stack[stack.length - 1] });
    }
  }
  return makeDoc(rootEl);
}

const xmlPath = path.join(__dirname, "../assets/music/sheet-music/we-will-all-go-together/we-will-all-go-together-bayan.musicxml");
const doc = parseXml(fs.readFileSync(xmlPath, "utf8"));

// 1. parseRange
assert.deepEqual(parseRange("22-24"), { start: "22", end: "24" });
assert.deepEqual(parseRange("71–77"), { start: "71", end: "77" });
assert.deepEqual(parseRange("38"), { start: "38", end: "38" });
assert.equal(parseRange("invalid"), null);

// 2. resolveMeasureRange accounts for m0 pickup offset (+1)
const r22 = resolveMeasureRange(doc, "22-24");
assert.deepEqual(r22, { startNumber: "22", endNumber: "24", startPlayerMeasure: 23, endPlayerMeasure: 25 });
const r71 = resolveMeasureRange(doc, "71-77");
assert.deepEqual(r71, { startNumber: "71", endNumber: "77", startPlayerMeasure: 72, endPlayerMeasure: 78 });

// 3. sliceMusicXml filters parts to P2 and preserves key/time/clef/divisions
const s22 = sliceMusicXml(doc, "22", "24", ["P2"]);
assert.ok(s22);
const parts22 = s22.documentElement.childNodes.filter((c) => c.tagName === "part");
assert.equal(parts22.length, 1);
assert.equal(parts22[0].getAttribute("id"), "P2");
const m22List = parts22[0].childNodes.filter((c) => c.tagName === "measure");
assert.deepEqual(
  m22List.map((m) => m.getAttribute("number")),
  ["22", "23", "24"]
);
const m22Attrs = m22List[0].childNodes.find((c) => c.tagName === "attributes");
assert.equal(m22Attrs.childNodes.find((c) => c.tagName === "divisions").textContent, "60");
assert.equal(m22Attrs.childNodes.find((c) => c.tagName === "key").childNodes.find((c) => c.tagName === "fifths").textContent, "-1");
assert.equal(m22Attrs.childNodes.filter((c) => c.tagName === "clef").length, 2);

// 4. Boundary tie trimming on m38 (incoming F4 stop) and m57 (outgoing A3+C4 start)
const s38 = sliceMusicXml(doc, "38", "40", ["P2"]);
const m38 = s38.documentElement.childNodes.find((c) => c.tagName === "part").childNodes[0];
const m38StopTies = m38.childNodes
  .filter((c) => c.tagName === "note")
  .flatMap((n) => n.childNodes.filter((c) => c.tagName === "tie" && c.getAttribute("type") === "stop"));
assert.equal(m38StopTies.length, 0, "Dangling incoming tie on m38 should be stripped");

const s54 = sliceMusicXml(doc, "54", "57", ["P2"]);
const m57 = s54.documentElement.childNodes.find((c) => c.tagName === "part").childNodes[3];
const m57StartTies = m57.childNodes
  .filter((c) => c.tagName === "note")
  .flatMap((n) => n.childNodes.filter((c) => c.tagName === "tie" && c.getAttribute("type") === "start"));
assert.equal(m57StartTies.length, 0, "Dangling outgoing ties on m57 should be stripped");

// 5. Carried-over Stradella chord word on m64 (inherits "E" from m63)
const s64 = sliceMusicXml(doc, "64", "67", ["P2"]);
const m64 = s64.documentElement.childNodes.find((c) => c.tagName === "part").childNodes[0];
const m64Words = m64.childNodes
  .filter((c) => c.tagName === "direction")
  .map((d) => d.childNodes.find((c) => c.tagName === "direction-type")?.childNodes.find((c) => c.tagName === "words")?.textContent);
assert.ok(m64Words.includes("E"), "m64 excerpt should carry forward the active E chord cue from m63");

// 6. Waltz m71-77 preserves 4-sharp key and 3/4 time signature
const s71 = sliceMusicXml(doc, "71", "77", ["P2"]);
const m71 = s71.documentElement.childNodes.find((c) => c.tagName === "part").childNodes[0];
const m71Attrs = m71.childNodes.find((c) => c.tagName === "attributes");
assert.equal(m71Attrs.childNodes.find((c) => c.tagName === "key").childNodes.find((c) => c.tagName === "fifths").textContent, "4");
assert.equal(m71Attrs.childNodes.find((c) => c.tagName === "time").childNodes.find((c) => c.tagName === "beats").textContent, "3");

// 7. resolveStaffMap maps excerpt local staves back to canonical full-score staff IDs
assert.deepEqual(resolveStaffMap(doc, ["P2"]), { staffMap: [1, 2], totalStaves: 3 });
assert.deepEqual(resolveStaffMap(doc, ["P1"]), { staffMap: [0], totalStaves: 3 });
assert.deepEqual(resolveStaffMap(doc, null), { staffMap: [0, 1, 2], totalStaves: 3 });

console.log("sheet-excerpts-test: all assertions passed");
