/* Browser test for the "Where each target is used" feature. Run: node tests/feat-usage.test.js */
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
  await ev(`targets=[{value:"T.1",label:"Alpha"},{value:"T.2",label:"Beta"},{value:"T.3",label:"Gamma"}];
    S.vpanel.pages[2].l[4]="T.1";S.vpanel.pages[2].k[4]="T.1";S.vpanel.pages[0].l[1]="T.2";
    S.fse.keys[1]=Object.assign(blank(),{t:"T.1"});S.vpanel.pages[0].l[3]="X.9";
    slots.fse.push({S:{bin:"",keys:Array(9).fill(null)},meta:{name:"PRT.0.616",type:"FreeSpeakEdgeBeltpack"}});
    slots.fse[1].S.keys[0]=Object.assign(blank(),{t:"T.1"});
    refresh()`);
  check("section exists after #bulk", await ev(`document.querySelector("#bulk").nextElementSibling.id==="usage"`));
  await pg.click("#usage summary"); await pg.waitForSelector("#usT table");
  const txt = await pg.innerText("#usT");
  check("listen+talk location", /VPanel PRT\.0\.607 p3 ch5 \(listen\+talk\)/.test(txt), txt);
  check("FSE key location", /FSE PRT\.0\.615 key B/.test(txt));
  check("second keyset location", /FSE PRT\.0\.616 key A/.test(txt));
  check("unused marked", /Gamma\s*unused/.test(txt));
  check("not in list marked", /X\.9\s*not in list/.test(txt) || /not in list/.test(txt));
  await pg.fill("#usF", "beta");
  check("filter by label", (await pg.$$("#usT tbody tr")).length === 1);
  await pg.fill("#usF", "t.3");
  check("filter by id", (await pg.$$("#usT tbody tr")).length === 1);
  await pg.fill("#usF", "");
  // live update when open
  await ev(`S.vpanel.pages[0].l[5]="T.3";refresh()`);
  check("re-renders on refresh", !/Gamma\s*unused/.test(await pg.innerText("#usT")));
  // jump
  await pg.click('#usT button:has-text("FSE PRT.0.616 key A")');
  check("jump to other keyset", await ev(`cur==="fse"&&si.fse===1&&sel===0`), await ev("cur+si.fse+sel"));
  await pg.click('#usT button:has-text("VPanel PRT.0.607 p3 ch5")');
  check("jump to vpanel page/channel", await ev(`cur==="vpanel"&&S.vpanel.p===2&&sel===4&&!$("#editor").hidden`), await ev("cur+S.vpanel.p+sel"));
  // duplicate outlines on vpanel: select p3 ch5 (T.1); no other channel on that page shares it
  check("no dup when unique on page", (await pg.$$("#bp g.key.dup")).length === 0);
  await ev(`S.vpanel.pages[2].l[8]="T.1";refresh()`);
  check("dup outline on VPanel", await ev(`document.querySelectorAll("#bp g.key.dup").length===1`));
  // beltpack dups
  await ev(`useSlot("fse",0);switchTo("fse");S.fse.keys[6]=Object.assign(blank(),{t:"T.1"});refresh();pick(1)`);
  check("dup outline on FSE", await ev(`document.querySelectorAll("#bp g.key.dup").length===1&&document.querySelector("#bp g.key.dup").getAttribute("aria-label").startsWith("Key Top 2")`));
  check("selected key not outlined", await ev(`!document.querySelector("#bp g.key.sel").classList.contains("dup")`));
  check("no page errors", errs.length === 0, errs.join("; "));
  await browser.close(); server.close();
  console.log(failed ? failed + " FAILED" : "ALL PASSED"); process.exit(failed ? 1 : 0);
})();
