/* Browser test for label length checks. Run: node tests/feat-labels.test.js */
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
  await ev(`targets=[{value:"CNF.0.1",label:"Short"},{value:"CNF.0.2",label:"Stage Manager Loop"},{value:"CNF.0.3",label:"Director Talk"}];refresh()`);
  await ev("document.querySelectorAll('main details').forEach(d=>{if(d.querySelector('#lbSet'))d.open=true})");await pg.click("#lbSet summary");
  check("defaults are 10", await ev(`["vpanel","fsii","fse"].every(k=>$("#lb_"+k).value==="10")`));
  check("note about adjustable limits", /vary by device and firmware/.test(await pg.innerText("#lbSet")));
  await pg.click("#teBtn");
  check("long label flagged, short not", await ev(`(r=>r[0].classList.contains("lbwarn")===false&&r[1].classList.contains("lbwarn"))([...document.querySelectorAll("#teTable input.nm")])`));
  const tip = await ev(`document.querySelectorAll("#teTable input.nm")[1].title`);
  check("tooltip names panels and cut text", /VPanel/.test(tip) && /FSII/.test(tip) && /FSE/.test(tip) && tip.includes('"Stage Mana"'), tip);
  await pg.fill("#lb_fsii", "20");
  check("tooltip drops panel with big limit", !/FSII/.test(await ev(`document.querySelectorAll("#teTable input.nm")[1].title`)));
  await pg.fill("#lb_fsii", "6");
  check("limits saved", await ev(`JSON.parse(localStorage.ccLabelLimits).fsii===6`));
  await pg.reload(); await pg.waitForTimeout(400);await ev("document.querySelectorAll('main details').forEach(d=>{if(d.querySelector('#lbSet'))d.open=true})");await pg.click("#lbSet summary");
  check("limits restored after reload", await ev(`$("#lb_fsii").value==="6"`));
  await ev(`document.querySelector("#lbSet").open=true`);
  // key editor note (FSE, limit 10)
  await ev(`targets=[{value:"CNF.0.1",label:"Short"},{value:"CNF.0.2",label:"Stage Manager Loop"}];switchTo("fse");keys[1]=Object.assign(blank(),{t:"CNF.0.2"});refresh();pick(1)`);
  check("editor note shown", (await pg.innerText("#lbNote")) === 'Shows on this panel as "Stage Mana".', await pg.innerText("#lbNote"));
  await ev(`keys[1].t="CNF.0.1";syncEd();refresh()`);
  check("editor note hidden for short label", await ev(`$("#lbNote").hidden`));
  // toggle + export unchanged
  await ev(`keys[1].t="CNF.0.2";refresh()`);
  const before = await ev("build()"), drawn0 = await ev(`document.querySelectorAll("#bp > text")[1].textContent`);
  await pg.fill("#lb_fse", "5"); await pg.check("#lbAsCb");
  const drawn1 = await ev(`document.querySelectorAll("#bp > text")[1].textContent`);
  check("drawing truncated to limit when on", drawn1 === "Stage", drawn0 + " -> " + drawn1);
  await pg.fill("#lb_fse", "12");
  check("drawing can show more than app default", await ev(`document.querySelectorAll("#bp > text")[1].textContent`) === "Stage Manage");
  check("build() unchanged with toggle on", (await ev("build()")) === before);
  await pg.uncheck("#lbAsCb");
  check("toggle off restores app drawing", await ev(`document.querySelectorAll("#bp > text")[1].textContent`) === drawn0);
  // FSII prefix and VPanel
  await pg.check("#lbAsCb"); await pg.fill("#lb_fsii", "4");
  await ev(`switchTo("fsii");keys[0]=Object.assign(blank(),{t:"CNF.0.2"});refresh()`);
  check("FSII keeps key letter prefix", await ev(`[...document.querySelectorAll("#bp text")].some(t=>t.textContent==="A Stag")`));
  await pg.fill("#lb_vpanel", "3"); await ev(`switchTo("vpanel");VP().l[0]="CNF.0.2";VP().k[0]="CNF.0.2";refresh()`);
  check("VPanel truncated", await ev(`document.querySelector('#bp g.key[data-i="0"] text').textContent==="Sta"`));
  check("no page errors", errs.length === 0, errs.join("; "));
  await browser.close(); server.close();
  console.log(failed ? failed + " FAILED" : "ALL PASSED"); process.exit(failed ? 1 : 0);
})();
