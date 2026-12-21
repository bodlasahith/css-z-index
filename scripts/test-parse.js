// Unit tests for src/parse.ts (no VS Code needed).
// Usage: npm run test:parse
const test = require("node:test");
const assert = require("node:assert");
const fs = require("fs");
const path = require("path");
const { parseZIndexRules, buildHtmlStructure, selectorFor } = require("../out/parse.js");

const root = path.join(__dirname, "..");
const css = fs.readFileSync(path.join(root, "test.css"), "utf-8");
const html = fs.readFileSync(path.join(root, "test.html"), "utf-8");

test("parses z-index and box properties per rule", () => {
  const rules = parseZIndexRules(css);
  assert.deepStrictEqual(rules.map((r) => [r.selector, r.value]), [
    ["body", "0"], ["#switch", "10"], ["#next", "10"], ["#prev", "10"], [".modal", "1"],
  ]);
  const modal = rules.find((r) => r.selector === ".modal");
  assert.strictEqual(modal.width, "10%");
  assert.strictEqual(modal.top, "50");
  assert.strictEqual(modal.marginTop, "0");
});

test("matches elements by #id and .class", () => {
  const nodes = buildHtmlStructure(html, parseZIndexRules(css));
  const sw = nodes.find((n) => n.id === "switch");
  assert.strictEqual(sw.zIndex, 10);
  assert.strictEqual(sw.width, 10);
  assert.strictEqual(sw.height, 15);
  const modal = nodes.find((n) => n.classList.includes("modal"));
  assert.strictEqual(modal.zIndex, 1);
});

test("matches class-less elements by tag name", () => {
  // Regression: "".split(/\s+/) is [""], so the selector used to be "." and
  // tag rules like `nav { z-index: 5 }` never matched anything.
  assert.strictEqual(selectorFor("nav", "", []), "nav");
  const nodes = buildHtmlStructure(
    "<html><body><nav></nav></body></html>",
    parseZIndexRules("nav { z-index: 5; width: 30px; }")
  );
  const nav = nodes.find((n) => n.tag === "nav");
  assert.deepStrictEqual(nav.classList, []);
  assert.strictEqual(nav.zIndex, 5);
  assert.strictEqual(nav.width, 30);
});

test("unmatched elements get zeros", () => {
  const nodes = buildHtmlStructure("<html><body><p class='x'></p></body></html>", []);
  const p = nodes.find((n) => n.tag === "p");
  assert.strictEqual(p.zIndex, 0);
  assert.strictEqual(p.width, 0);
});
