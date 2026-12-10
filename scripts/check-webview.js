// Renders the extension's webview HTML in headless Chromium with the bundled
// libraries and fails on any page error or missing chart/3D canvas.
// Usage: npm run compile && node scripts/check-webview.js  (needs `playwright`)
const Module = require("module");
const path = require("path");
const origLoad = Module._load;
Module._load = function (req, ...rest) {
  // The HTML builder never touches the API; TreeItem is only needed at load time.
  if (req === "vscode") return { TreeItem: class {} };
  return origLoad.call(this, req, ...rest);
};
const { getWebviewContent } = require("../out/extension.js");
const { chromium } = require("playwright");

const nm = (p) => "file://" + path.join(__dirname, "..", "node_modules", p);
const node = (tag, id, zIndex, w, h) => ({
  tag, id, classList: [], zIndex, width: w, height: h, margin: 0, padding: 0,
  marginTop: 0, marginBottom: 0, marginLeft: 0, marginRight: 0, paddingTop: 0,
  paddingBottom: 0, paddingLeft: 0, paddingRight: 0, left: 0, right: 0, top: 0, bottom: 0,
});
const html = getWebviewContent(
  [{ selector: ".modal", value: "1" }, { selector: "#switch", value: "10" }],
  [node("div", "", 1, 100, 100), node("button", "switch", 10, 10, 15)],
  {
    three: nm("three/build/three.min.js"),
    orbitControls: nm("three/examples/js/controls/OrbitControls.js"),
    chart: nm("chart.js/dist/chart.umd.js"),
  }
);
if (/cdn\.jsdelivr|cdnjs\.cloudflare/.test(html)) throw new Error("webview still loads from a CDN");

(async () => {
  const fs = require("fs"), os = require("os");
  const file = path.join(fs.mkdtempSync(path.join(os.tmpdir(), "zv-")), "webview.html");
  fs.writeFileSync(file, html.replace("<head>", "<head><script>window.acquireVsCodeApi=()=>({postMessage(){}})</script>"));
  const browser = await chromium.launch({ args: ["--use-gl=swiftshader", "--enable-unsafe-swiftshader"] });
  const page = await browser.newPage();
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("requestfailed", (r) => errors.push("failed to load " + r.url()));
  await page.goto("file://" + file);
  await page.waitForTimeout(1500);
  const state = await page.evaluate(() => ({
    three: typeof THREE !== "undefined" && THREE.REVISION,
    orbit: typeof THREE !== "undefined" && typeof THREE.OrbitControls,
    chart: typeof Chart !== "undefined" && Chart.version,
    canvases: document.querySelectorAll("canvas").length,
  }));
  await browser.close();
  console.log(state);
  if (errors.length) { console.error(errors); process.exit(1); }
  if (state.orbit !== "function" || !state.chart || state.canvases < 2) process.exit(1);
  console.log("webview OK");
})();
