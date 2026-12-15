/* Tests for js/feat-csv.js: run with `node tests/feat-csv.test.js` */
const http = require("http"), fs = require("fs"), path = require("path");
const { chromium } = require("playwright");
const root = path.join(__dirname, "..");
const types = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".json": "application/json" };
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
  const ctx = await browser.newContext({ viewport: { width: 1300, height: 1000 }, acceptDownloads: true });
  const pg = await ctx.newPage();
  const errs = []; pg.on("pageerror", e => errs.push(String(e))); pg.on("dialog", d => d.accept());
  const ev = js => pg.evaluate(js);
  const csvIn = text => pg.setInputFiles("#csvIn", { name: "k.csv", mimeType: "text/csv", buffer: Buffer.from(text) }).then(() => pg.waitForTimeout(250));
  const readDl = async d => fs.readFileSync(await d.path());
  await pg.goto(url); await ev("localStorage.clear()"); await pg.reload(); await pg.waitForTimeout(400);
  await ev("targets=[1,2,3,4].map(i=>({value:'CNF.0.'+i,label:'Ch '+i+', \"quoted\"'}));listChanged();refresh()");
  await pg.click("summary:has-text('Advanced')");
  check("Spreadsheet heading in Advanced", await pg.locator("details h3:text-is('Spreadsheet')").count() === 1);
  check("each-keyset disabled with one keyset per type", await ev("allItems().length") > 1 || await pg.isDisabled("#csvEach"));

  // set up data: VPanel page 2 ch 3, FSE key A + Top 2, then export
  await ev("VP().l[0]=VP().k[0]='CNF.0.1';S.vpanel.pages[1].l[2]='CNF.0.2';S.vpanel.pages[1].k[2]='CNF.0.3';slots.vpanel[0].S=S.vpanel;refresh()");
  await ev("switchTo('fse');keys[0]={...blank(),t:'CNF.0.4'};keys[6]={...blank(),t:'CNF.0.1',a:2,f:0,d:0};refresh()");
  let [dl] = await Promise.all([pg.waitForEvent("download"), pg.click("#csvExp")]);
  let buf = await readDl(dl), txt = buf.toString("utf8");
  check("CSV has UTF-8 BOM", buf[0] === 0xEF && buf[1] === 0xBB && buf[2] === 0xBF);
  check("CSV header", txt.slice(1).startsWith("Panel type,Panel ID,Page,Key,Listen target,Talk target,Target label,Behaviour\r\n"));
  check("VPanel row with page, talk target", /VPanel,PRT\.0\.607,2,Ch 3,CNF\.0\.2,CNF\.0\.3,/.test(txt));
  check("beltpack key via kn() and blank page", /FSE,PRT\.0\.615,,A,CNF\.0\.4,,/.test(txt) && /,Top 2,CNF\.0\.1,,/.test(txt));
  check("labels quoted properly", txt.includes('"Ch 1, ""quoted"""'));
  check("behaviour name exported", txt.includes(",Listen only") && txt.includes("Talk / listen (mutable)"));

  // round trip: export, wipe, import gives identical state
  const snap = await ev("snapStr(true)");
  await ev("resetPanel('vpanel');stash('vpanel');resetPanel('fse');stash('fse');switchTo('fse')");
  await csvIn(txt);
  check("round trip restores the config", snap === await ev("snapStr(true)"), (await pg.innerText("#pc")));

  // import semantics
  const u0 = await ev("hist.u.length");
  const body = [
    "panel type,PANEL ID,page,key,listen target,talk target,behaviour",
    "FSII,NEW.1,,B,CNF.0.2,,",            // new keyset
    "FSE,PRT.0.615,,A,,,",                // blank clears
    "VPanel,PRT.0.607,3,ch 5,CNF.0.1,,",   // listen only
    "VPanel,PRT.0.607,12,Ch 1,CNF.0.1,,",  // bad page
    "VPanel,PRT.0.607,1,Ch 13,CNF.0.1,,",  // unknown key
    "FSE,PRT.0.615,,Bogus,CNF.0.1,,",      // unknown key
    "FSE,PRT.0.615,,C,ZZZ.9,,Talk only",   // not in list, applied
  ].join("\n");
  await csvIn(body);
  const m = await pg.innerText("#pc");
  check("new keyset created for unknown Panel ID", await ev("slots.fsii.some(x=>x.meta.name==='NEW.1'&&x.S.keys[1]&&x.S.keys[1].t==='CNF.0.2')"));
  check("blank target clears key", await ev("slots.fse[0].S.keys[0]===null"));
  check("VPanel page/channel and listen-only", await ev("slots.vpanel[0].S.pages[2].l[4]==='CNF.0.1'&&slots.vpanel[0].S.pages[2].k[4]===''"));
  check("behaviour applied", await ev("JSON.stringify(slots.fse[0].S.keys[2])").then(s => /"t":"ZZZ.9","a":1,"f":0,"d":0/.test(s)));
  check("report counts and bad rows", /3 key/.test(m) && /1 cleared/.test(m) && /3 rows could not be used/.test(m) && /row 5/.test(m) && /bad page/.test(m) && /unknown key/.test(m), m);
  check("unknown targets listed", /Not in your partyline list: ZZZ\.9/.test(m), m);
  check("whole import is one undo step", (await ev("hist.u.length")) === u0 + 1);
  await pg.click("#undoBtn");
  check("undo reverts import", await ev("!slots.fsii.some(x=>x.meta.name==='NEW.1')&&slots.fse[0].S.keys[0]&&slots.fse[0].S.keys[0].t==='CNF.0.4'"));
  await csvIn("a,b\n1,2");
  check("missing header columns reported", /header row is missing/.test(await pg.innerText("#pc")));

  // per-keyset files
  await ev("switchTo('fse')");
  await pg.click("#addKs"); await pg.waitForTimeout(100);
  check("each-keyset enabled with several keysets", await pg.isEnabled("#csvEach"));
  const names = [], bufs = [];
  pg.on("download", async d => { names.push(d.suggestedFilename()); bufs.push(await readDl(d)); });
  await ev("keys[0]={...blank(),t:'CNF.0.1'};refresh()");
  const n = await ev("allItems().length");
  await pg.click("#csvEach"); await pg.waitForTimeout(800);
  check("one file per keyset", names.length === n, names.join(","));
  check("files named by Panel ID, .ccl", names.some(x => /^PRT\.0\.607_.*\.ccl$/.test(x)) && names.some(x => /^PRT\.0\.616_.*\.ccl$/.test(x)), names.join(","));
  check("files are UTF-16 with one keyset", bufs.every(b => b[0] === 0xFF && b[1] === 0xFE && (b.toString("utf16le").match(/<keyset /g) || []).length === 1));
  check("current panel and keyset unchanged after download", await ev("cur==='fse'&&meta.fse.name==='PRT.0.616'&&keys===S.fse.keys"));
  check("no page errors", errs.length === 0, errs.join("; "));
  await browser.close(); server.close();
  console.log(failed ? `\n${failed} test(s) failed` : "\nAll tests passed"); process.exit(failed ? 1 : 0);
})();
