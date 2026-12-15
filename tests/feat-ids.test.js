/* Browser test for the "Where each target is used" feature. Run: node tests/feat-ids.test.js */
const http = require("http"), fs = require("fs"), path = require("path");
const { chromium } = require("playwright");
const root = path.join(__dirname, "..");
const types = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".json": "application/json" };
let failed = 0;
const check = (n, ok, x = "") => { console.log((ok ? "PASS " : "FAIL ") + n + (ok ? "" : " " + x)); if (!ok) failed++; };
(async () => {
  const server = http.createServer((q, r) => {
    const f = path.join(root, q.url === "/" ? "index.html" : decodeURIComponent(q.url.split("?")[0]));
    if (!f.startsWith(root) || !fs.existsSync(f)) { r.writeHead(404); r.end(); return; }
    r.writeHead(200, { "content-type": types[path.extname(f)] || "text/plain" }); r.end(fs.readFileSync(f));
  }).listen(0);
  const url = "http://localhost:" + server.address().port + "/";
  const browser = await chromium.launch();
  const pg = await (await browser.newContext({ viewport: { width: 1300, height: 1000 } })).newPage();
  const errs = []; pg.on("pageerror", e => errs.push(String(e))); pg.on("dialog", d => d.accept());
  const ev = js => pg.evaluate(js);
  await pg.goto(url); await ev("localStorage.clear()"); await pg.reload(); await pg.waitForTimeout(400);
  await ev(`slots.fse.push({S:{bin:"",keys:Array(9).fill(null)},meta:{name:"PRT.0.616",type:"FreeSpeakEdgeBeltpack"}});
    slots.fsii.push({S:{bin:"",keys:Array(5).fill(null)},meta:{name:"PRT.0.601",type:"FreeSpeakIIBeltpack"}});refresh()`);
  check("section before actions", await ev(`document.querySelector("#ids").nextElementSibling.matches("section.actions")`));
  await pg.click("#ids summary"); await pg.waitForSelector("#idTb table");
  check("lists all keysets", (await pg.$$("#idTb tbody tr")).length === 5);
  // edit live keyset (vpanel) updates #nm
  await pg.fill("#idTb tbody tr:nth-child(1) input", "PRT.0.700");
  check("edit updates meta and #nm", await ev(`slots.vpanel[0].meta.name==="PRT.0.700"&&$("#nm").value==="PRT.0.700"`));
  await pg.fill("#idTb tbody tr:nth-child(5) input", "PRT.0.700");
  check("duplicate highlighted", (await pg.$$("#idTb input.dup")).length === 2 && /Duplicate/.test(await pg.innerText("#idDn")));
  await pg.fill("#idTb tbody tr:nth-child(5) input", "PRT.0.616");
  check("duplicate cleared", (await pg.$$("#idTb input.dup")).length === 0);
  // renumber all, one undo step
  const u0 = await ev("hist.u.length");
  await pg.fill("#idS", "PRT.0.615"); await pg.fill("#idP", "2"); await pg.click("#idGo");
  check("renumber all in table order", await ev(`[...document.querySelectorAll("#idTb input")].map(e=>e.value).join()==="PRT.0.615,PRT.0.617,PRT.0.619,PRT.0.621,PRT.0.623"&&$("#nm").value==="PRT.0.615"`), await ev(`[...document.querySelectorAll("#idTb input")].map(e=>e.value).join()`));
  check("one undo step", await ev("hist.u.length")===u0+1);
  await pg.click("#undoBtn"); await pg.waitForTimeout(100);
  check("undo restores all", await ev(`slots.vpanel[0].meta.name==="PRT.0.700"&&slots.fse[1].meta.name==="PRT.0.616"`) && (await pg.inputValue("#idTb tbody tr:nth-child(5) input"))==="PRT.0.616");
  // type filter
  await pg.selectOption("#idT", "fse"); await pg.fill("#idS", "PRT.0.800"); await pg.fill("#idP", "1"); await pg.click("#idGo");
  check("renumber one type only", await ev(`slots.fse.map(x=>x.meta.name).join()==="PRT.0.800,PRT.0.801"&&slots.fsii[0].meta.name==="PRT.0.600"`));
  await pg.fill("#idS", "bad"); await pg.click("#idGo");
  check("invalid start rejected", /must end in a number/.test(await pg.innerText("#pc")));
  // sync on add keyset
  await pg.click("#addKs");
  check("table syncs on add", (await pg.$$("#idTb tbody tr")).length === 6);
  check("no page errors", errs.length === 0, errs.join("; "));
  await browser.close(); server.close();
  console.log(failed ? failed + " FAILED" : "ALL PASSED"); process.exit(failed ? 1 : 0);
})();
