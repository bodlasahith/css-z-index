// Renders the extension's webview HTML in headless Chromium with the bundled
// libraries and fails on any page error or missing chart/3D canvas.
// Uses the real parser on test.css + test.html, so it renders what the
// extension would show for those files.
// Usage: npm run compile && node scripts/check-webview.js [--screenshots <dir>]  (needs `playwright`)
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
const { parseZIndexRules, buildHtmlStructure } = require("../out/parse.js");
const fsSync = require("fs");
const root = path.join(__dirname, "..");
const rules = parseZIndexRules(fsSync.readFileSync(path.join(root, "test.css"), "utf-8"));
const html = getWebviewContent(
  rules,
  buildHtmlStructure(fsSync.readFileSync(path.join(root, "test.html"), "utf-8"), rules),
  {
    three: nm("three/build/three.min.js"),
    orbitControls: nm("three/examples/js/controls/OrbitControls.js"),
    chart: nm("chart.js/dist/chart.umd.js"),
  }
);
const shotDir = process.argv.includes("--screenshots")
  ? process.argv[process.argv.indexOf("--screenshots") + 1]
  : null;
if (/cdn\.jsdelivr|cdnjs\.cloudflare/.test(html)) throw new Error("webview still loads from a CDN");

(async () => {
  const fs = require("fs"), os = require("os");
  const file = path.join(fs.mkdtempSync(path.join(os.tmpdir(), "zv-")), "webview.html");
  fs.writeFileSync(file, html.replace("<head>", "<head><script>window.acquireVsCodeApi=()=>({postMessage(){}})</script>"));
  const browser = await chromium.launch({ args: ["--use-gl=swiftshader", "--enable-unsafe-swiftshader"] });
  const page = await browser.newPage({ viewport: { width: 900, height: 800 }, deviceScaleFactor: 2 });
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
  if (shotDir) {
    fs.mkdirSync(shotDir, { recursive: true });
    await page.screenshot({ path: path.join(shotDir, "overview.png"), fullPage: true });
    const shot = async (sel, name) => {
      const el = await page.$(sel);
      if (el) await el.screenshot({ path: path.join(shotDir, name) });
    };
    await shot("#zIndexChart", "chart.png");
    await shot("table", "table.png");
    await shot("#three-container", "3d.png");
    console.log("screenshots saved to " + shotDir);
  }
  await browser.close();
  console.log(state);
  if (errors.length) { console.error(errors); process.exit(1); }
  if (state.orbit !== "function" || !state.chart || state.canvases < 2) process.exit(1);
  console.log("webview OK");
})();
