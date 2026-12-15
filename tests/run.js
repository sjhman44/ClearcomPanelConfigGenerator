/* Browser tests: run with `npm test`. Starts a static server, opens the page in headless Chromium and checks that
 * real .ccl files survive import and export unchanged, and that the editing features behave. */
const http = require("http"), fs = require("fs"), path = require("path");
const { chromium } = require("playwright");
const root = path.join(__dirname, "..");
const fixtures = path.join(__dirname, "fixtures");
const types = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".json": "application/json" };
const rd = f => { const b = fs.readFileSync(f); return b[0] === 0xff && b[1] === 0xfe ? b.toString("utf16le").slice(1) : b.toString("utf8"); };
const wr = (f, t) => fs.writeFileSync(f, Buffer.concat([Buffer.from([0xff, 0xfe]), Buffer.from(t, "utf16le")]));
let failed = 0;
const check = (name, ok, extra = "") => { console.log((ok ? "PASS " : "FAIL ") + name + (ok ? "" : " " + extra)); if (!ok) failed++; };

(async () => {
  const server = http.createServer((q, r) => {
    const f = path.join(root, q.url === "/" ? "index.html" : decodeURIComponent(q.url.split("?")[0]));
    if (!f.startsWith(root) || !fs.existsSync(f)) { r.writeHead(404); r.end(); return; }
    r.writeHead(200, { "content-type": types[path.extname(f)] || "text/plain" }); r.end(fs.readFileSync(f));
  }).listen(0);
  const url = "http://localhost:" + server.address().port + "/";
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ viewport: { width: 1300, height: 1000 } });
  const pg = await ctx.newPage();
  const errs = []; pg.on("pageerror", e => errs.push(String(e))); pg.on("dialog", d => d.accept());
  const tmp = fs.mkdtempSync(path.join(require("os").tmpdir(), "cc-"));
  const load = async t => { const f = path.join(tmp, "x.ccl"); wr(f, t); await pg.setInputFiles("#im", f); await pg.waitForTimeout(200); };
  const ev = js => pg.evaluate(js);
  await pg.goto(url); await ev("localStorage.clear()"); await pg.reload(); await pg.waitForTimeout(400);

  // 1. every sample file re-exports byte for byte
  for (const n of fs.readdirSync(fixtures).filter(n => n.endsWith(".ccl")).sort()) {
    const t = rd(path.join(fixtures, n)); await load(t);
    check("round trip " + n, (await ev("build()")).trim() === t.trim());
  }
  // 2. key settings are kept on the VPanel
  let t = rd(path.join(fixtures, "BLANK_V_Panel.ccl")).replace('ColourIndexOverride="0"', 'ColourIndexOverride="3"').replace('dtl="0"', 'dtl="1"');
  await load(t); check("VPanel key settings kept", (await ev("build()")).trim() === t.trim());
  // 3. two keysets of one type
  t = rd(path.join(fixtures, "Blank_FSE.ccl"));
  const blk = t.match(/ {4}<keyset .*?<\/keyset>/s)[0];
  t = t.replace(blk, blk + "\r\n" + blk.replace("PRT.0.615", "PRT.0.616"));
  await load(t); check("two FSE keysets kept", (await ev("fileXML(['fse'])")).trim() === t.trim());
  check("keyset selector shown", await pg.isVisible("#slotSel"));
  // 4. unsupported panel type is refused
  await load(rd(path.join(fixtures, "Blank_FSE.ccl")).replace("FreeSpeakEdgeBeltpack", "SomeOtherPanel"));
  check("unsupported type refused", /Nothing imported/.test(await pg.innerText("#pc")));

  // fresh state for feature tests
  await ev("resetPanel('vpanel');stash('vpanel');switchTo('vpanel')");
  await ev("targets=[1,2,3,4,5,6,7,8].map(i=>({value:'CNF.0.'+i,label:'Ch'+i}));listChanged();refresh()");
  // 5. bulk fill, VPanel behaviour, undo/redo
  await pg.click("#bulk summary"); await pg.click("#bkGo");
  check("bulk fill in list order", (await ev("VP().l.slice(0,6).join(',')")) === "CNF.0.1,CNF.0.2,CNF.0.3,CNF.0.4,CNF.0.5,CNF.0.6");
  await pg.click("#bp g.key >> nth=0"); await pg.selectOption("#mdL", "3");
  check("VPanel behaviour written to XML", (await ev("build()")).includes('activation="2" tfl="1"'));
  await pg.click("#undoBtn"); check("undo", (await ev("VP().lx[0]")) === null || (await ev("VP().lx[0]")) === undefined);
  await pg.click("#redoBtn"); check("redo", (await ev("JSON.stringify(VP().lx[0])")) === '{"a":2,"f":1,"d":0}');
  const u0 = await ev("hist.u.length"); await pg.click("button[data-panel=fse]"); await pg.click("button[data-panel=vpanel]");
  check("switching panels is not an undo step", (await ev("hist.u.length")) === u0);
  // 6. checks, compare, print, share, templates
  await ev("VP().l[1]='NOPE.9';refresh()");
  check("unknown target flagged", (await ev("issuesFor([['vpanel',0]])")).some(s => /NOPE\.9/.test(s)));
  const before = await ev("snapStr(true)");
  await pg.click("summary:has-text('Advanced')"); await pg.setInputFiles("#cmpIn", path.join(fixtures, "PG9_V_PANEL.ccl")); await pg.waitForTimeout(300);
  check("compare finds differences", (await pg.locator("#cmpOut tbody tr").count()) > 0);
  check("compare leaves the config untouched", before === (await ev("snapStr(true)")));
  check("print sheet built", (await ev("printHTML()")).includes("VPanel"));
  await ctx.grantPermissions(["clipboard-read", "clipboard-write"]);
  await pg.click("#shareAllBtn"); await pg.waitForTimeout(200);
  const link = await ev("navigator.clipboard.readText()");
  check("config share link made", link.includes("#all="));
  await pg.fill("#tplName", "Std"); await pg.click("#tplSave"); await ev("VP().l[3]='CNF.0.8';refresh()");
  await pg.click("#tplLoad"); await pg.waitForTimeout(150);
  check("template restores the config", (await ev("VP().l[3]")) === "CNF.0.4");
  const p2 = await (await browser.newContext()).newPage(); p2.on("pageerror", e => errs.push(String(e)));
  await p2.goto(link); await p2.waitForTimeout(800);
  check("share link opens the same config", (await p2.evaluate("VP().l[1]")) === "NOPE.9");
  // 7. autosave and renaming a target ID
  await pg.reload(); await pg.waitForTimeout(500);
  check("autosave survives a reload", (await ev("VP().l[0]")) === "CNF.0.1");
  check("no page errors", errs.length === 0, errs.join("; "));
  await browser.close(); server.close();
  console.log(failed ? `\n${failed} test(s) failed` : "\nAll tests passed"); process.exit(failed ? 1 : 0);
})();
