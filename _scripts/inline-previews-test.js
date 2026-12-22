#!/usr/bin/env node
const assert = require("node:assert/strict");
const path = require("node:path");

const root = path.resolve(__dirname, "..");
const P = require(path.join(root, "assets/js/inline-previews.js"));

let passed = 0;
function test(name, fn) {
  fn();
  passed++;
}

test("resolveFlavorNote switches cleanly between light and dark notes", () => {
  const dual = {
    getAttribute(k) {
      if (k === "data-flavor") return "Daylight wink.";
      if (k === "data-flavor-dark") return "Night-mode wink.";
      return null;
    },
  };
  const single = {
    getAttribute(k) {
      return k === "data-flavor" ? "Hence the remark." : null;
    },
  };
  assert.equal(P.resolveFlavorNote(dual, false), "Daylight wink.");
  assert.equal(P.resolveFlavorNote(dual, true), "Night-mode wink.");
  assert.equal(P.resolveFlavorNote(single, false), "Hence the remark.");
  assert.equal(P.resolveFlavorNote(single, true), "Hence the remark.");
});

test("isMusicPath skips homepage and /music/ pages", () => {
  assert.equal(P.isMusicPath("/"), true);
  assert.equal(P.isMusicPath("/music/"), true);
  assert.equal(P.isMusicPath("/music/sheet/senorita/"), true);
  assert.equal(P.isMusicPath("/blog/2026/how-human-is-art/"), false);
});

test("3D bayan geometry projects finite bounded items across full rotation and breath cycle", () => {
  const width = 344;
  const height = 176;
  for (let deg = 0; deg < 360; deg += 30) {
    const yaw = (deg * Math.PI) / 180;
    const breath = Math.sin(yaw * 2);
    const items = P.projectBayanFrame({ yaw, pitch: 0.24, width, height, bellowsBreath: breath, phraseIdx: deg % 4 });
    assert.ok(items.length > 40, `expected >40 visible primitives at ${deg} deg, got ${items.length}`);
    for (let i = 1; i < items.length; i++) {
      assert.ok(items[i].z >= items[i - 1].z, "painter's depth sort must be non-decreasing");
    }
    for (const it of items) {
      assert.ok(Number.isFinite(it.z) && Number.isFinite(it.shade));
      if (it.kind === "poly") {
        for (const [x, y] of it.pts) {
          assert.ok(Number.isFinite(x) && Number.isFinite(y));
          assert.ok(x >= -80 && x <= width + 80, `poly x out of range: ${x}`);
          assert.ok(y >= -80 && y <= height + 80, `poly y out of range: ${y}`);
        }
      } else {
        assert.ok(Number.isFinite(it.x) && Number.isFinite(it.y) && it.rx > 0 && it.ry > 0);
      }
    }
  }
});

test("annotateFirstBayan skips headings and links and annotates only the first prose mention", () => {
  // Minimal DOM stub sufficient to exercise TreeWalker + replaceChild
  function makeEl(tag, children = [], attrs = {}) {
    const el = {
      nodeType: 1,
      tagName: tag.toUpperCase(),
      children,
      attrs: { ...attrs },
      className: "",
      classList: {
        _set: new Set(),
        contains(c) {
          return this._set.has(c) || el.className.split(/\s+/).includes(c);
        },
        add(c) {
          this._set.add(c);
        },
      },
      parentElement: null,
      parentNode: null,
      hasAttribute(k) {
        return k in this.attrs;
      },
      setAttribute(k, v) {
        this.attrs[k] = String(v);
      },
      querySelector() {
        return null;
      },
      appendChild(child) {
        if (child.nodeType === 11) {
          for (const c of child.children) this.appendChild(c);
          return child;
        }
        child.parentElement = this;
        child.parentNode = this;
        this.children.push(child);
        return child;
      },
      replaceChild(newChild, oldChild) {
        const idx = this.children.indexOf(oldChild);
        assert.notEqual(idx, -1);
        const list = newChild.nodeType === 11 ? newChild.children : [newChild];
        list.forEach((c) => {
          c.parentElement = this;
          c.parentNode = this;
        });
        this.children.splice(idx, 1, ...list);
      },
    };
    children.forEach((c) => {
      c.parentElement = el;
      c.parentNode = el;
    });
    return el;
  }

  function makeText(val) {
    return { nodeType: 3, nodeValue: val, parentElement: null, parentNode: null };
  }

  const h2Text = makeText("My Bayan heading");
  const linkText = makeText("bayan link");
  const p1Text = makeText("I play bayan and enjoy photography, and my bayan is fun.");
  const p2Text = makeText("Second paragraph bayan.");

  const h2 = makeEl("h2", [h2Text]);
  const a = makeEl("a", [linkText]);
  const p1 = makeEl("p", [p1Text]);
  const p2 = makeEl("p", [p2Text]);
  const md = makeEl("div", [h2, a, p1, p2]);

  const textNodes = [h2Text, linkText, p1Text, p2Text];
  const doc = {
    getElementById(id) {
      return id === "markdown-content" ? md : null;
    },
    querySelectorAll() {
      return [];
    },
    createElement(tag) {
      return makeEl(tag);
    },
    createTextNode(v) {
      return makeText(v);
    },
    createDocumentFragment() {
      return {
        nodeType: 11,
        children: [],
        appendChild(c) {
          this.children.push(c);
          return c;
        },
      };
    },
    createTreeWalker() {
      let idx = 0;
      return {
        nextNode() {
          return idx < textNodes.length ? textNodes[idx++] : null;
        },
      };
    },
  };

  const triggers = P.annotateFirstBayan(doc, { pathname: "/blog/2026/how-human-is-art/" });
  assert.equal(triggers.length, 1);
  assert.equal(h2.children.length, 1, "heading untouched");
  assert.equal(a.children.length, 1, "link untouched");
  assert.equal(p2.children.length, 1, "second paragraph untouched");
  assert.equal(p1.children.length, 3, "split into before + wrapped bayan(i) + after");
  assert.equal(p1.children[0].nodeValue, "I play ");
  assert.equal(p1.children[1].className, "bayan-term");
  assert.equal(p1.children[1].children[0].nodeValue, "bayan");
  assert.equal(p1.children[1].children[1].className, "bayan-info-btn");
  assert.equal(p1.children[2].nodeValue, " and enjoy photography, and my bayan is fun.");

  // Skipped on /music/ paths
  const musicTriggers = P.annotateFirstBayan(doc, { pathname: "/music/" });
  assert.equal(musicTriggers.length, 0);
});

console.log(`inline-previews-test: ${passed} tests passed`);
