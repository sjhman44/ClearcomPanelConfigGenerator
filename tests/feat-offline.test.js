/* Offline (service worker) and keyboard shortcut tests: node tests/feat-offline.test.js */
const http = require("http"), fs = require("fs"), path = require("path");
const { chromium } = require("playwright");
const root = path.join(__dirname, "..");
const types = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".webmanifest": "application/manifest+json", ".png": "image/png" };
let failed = 0;
const check = (n, ok, x = "") => { console.log((ok ? "PASS " : "FAIL ") + n + (ok ? "" : " " + x)); if (!ok) failed++; };
(async () => {
  const server = http.createServer((q, r) => {
    const f = path.join(root, q.url === "/" ? "index.html" : decodeURIComponent(q.url.split("?")[0]));
    if (!f.startsWith(root) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); r.end(); return; }
    r.writeHead(200, { "content-type": types[path.extname(f)] || "text/plain" }); r.end(fs.readFileSync(f));
  }).listen(0);
  const url = "http://localhost:" + server.address().port + "/";
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ viewport: { width: 1300, height: 1000 }, serviceWorkers: "allow" });
  const pg = await ctx.newPage(), errs = [];
  pg.on("pageerror", e => errs.push(String(e))); pg.on("dialog", d => d.accept());
  const ev = js => pg.evaluate(js);
  await pg.goto(url);
  await pg.evaluate(() => navigator.serviceWorker.ready);
  await pg.reload();
  await pg.waitForFunction(() => navigator.serviceWorker.controller, null, { timeout: 10000 });
  check("service worker controls the page", true);
  check("QR library served locally", await ev("typeof QRious==='function'"));
  await ctx.setOffline(true);
  await pg.reload(); await pg.waitForTimeout(500);
  check("panel renders offline", (await pg.locator("#bp g.key").count()) > 0);
  await ev("resetPanel('vpanel');stash('vpanel');switchTo('vpanel')");
  check(".ccl export builds offline", /<\?xml|<keyset/.test(await ev("build()")));
  await ctx.setOffline(false);

  // keyboard shortcuts
  await ev("targets=[1,2,3].map(i=>({value:'CNF.0.'+i,label:'Ch'+i}));listChanged();refresh()");
  await pg.click("body", { position: { x: 5, y: 5 } });
  const key = k => pg.keyboard.press(k);
  await key("ArrowRight"); check("arrow selects first key", (await ev("sel")) === 0);
  await key("ArrowRight"); await key("ArrowDown");
  check("VPanel arrows move in the grid", (await ev("sel")) === 7);
  await key("ArrowLeft"); await key("ArrowUp"); check("arrow up/left", (await ev("sel")) === 0);
  await ev("sel=2;VP().l[2]='CNF.0.1';refresh();pick(2)"); await pg.locator("#bp g.key.sel").focus();
  await key("Delete"); check("Delete clears key", (await ev("VP().l[2]")) === "");
  await key("PageDown"); check("PageDown changes page", (await ev("S.vpanel.p")) === 1 && (await ev("sel")) === -1 && await pg.locator("#editor").isHidden());
  await key("PageUp"); check("PageUp changes page", (await ev("S.vpanel.p")) === 0);
  await key("?"); check("? shows help", await pg.locator("#kbHelp").isVisible());
  await key("?"); check("? hides help", await pg.locator("#kbHelp").isHidden());
  await pg.click("button[data-panel=fse]"); await pg.click("body", { position: { x: 5, y: 5 } });
  await key("ArrowRight"); await key("ArrowRight"); check("beltpack next key", (await ev("sel")) === 1);
  check("no page errors", errs.length === 0, errs.join("; "));
  await browser.close(); server.close(); process.exit(failed ? 1 : 0);
})();
