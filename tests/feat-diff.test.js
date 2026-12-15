/* Browser test for the side-by-side comparison. Run: node tests/feat-diff.test.js */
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
  // current config: FSE key B and a VPanel page-1 channel set so they differ from the files
  await ev(`S.fse.keys[1]=Object.assign(blank(),{t:"ZZ.1"});S.vpanel.pages[0].l[2]="ZZ.2";refresh();switchTo("fse")`);
  await pg.click("summary:has-text('Advanced')");
  check("no side-by-side before comparing", (await pg.$$("#cmpSbs")).length === 0);
  const before = await ev("snapStr(true)"), hu = await ev("hist.u.length"), hr = await ev("hist.r.length");
  await pg.setInputFiles("#cmpIn", path.join(__dirname, "fixtures", "Populated_FSE.ccl")); await pg.waitForSelector("#cmpOut tbody tr");
  check("button appears under table", await ev(`document.querySelector("#cmpOut table.cmp").nextElementSibling?.id==="cmpSbs"||!!document.querySelector("#cmpOut #cmpSbs button")`));
  await pg.click("#cmpSbs > button");
  await pg.waitForSelector("#cmpSbs svg");
  check("two drawings", (await pg.$$("#cmpSbs .col svg")).length === 2);
  check("selector lists panels from either config", await ev(`[...document.querySelectorAll("#cmpSbs select option")].some(o=>/FSE beltpack/.test(o.textContent))&&document.querySelectorAll("#cmpSbs select option").length>=3`));
  const sel = await ev(`document.querySelector("#cmpSbs select").selectedOptions[0].textContent`);
  check("defaults to a panel with differences", /difference/.test(sel), sel);
  await pg.selectOption("#cmpSbs select", { label: await ev(`[...document.querySelectorAll("#cmpSbs select option")].find(o=>/FSE beltpack/.test(o.textContent)).textContent`) });
  const hl = await ev(`[...document.querySelectorAll("#cmpSbs .col")].map(c=>c.querySelectorAll("g.key.dif").length)`);
  check("same differing keys highlighted both sides", hl[0] > 0 && hl[0] === hl[1], JSON.stringify(hl));
  check("key B highlighted on current side", await ev(`document.querySelector("#cmpSbs .col svg g.key.dif[data-i='1']")!==null`));
  check("view only (no handlers, no pointer events)", await ev(`(()=>{const s=document.querySelector("#cmpSbs svg");return getComputedStyle(s).pointerEvents==="none"&&!s.querySelector("[tabindex]")&&!s.id})()`));
  const n0 = await ev("sel"); await pg.locator("#cmpSbs g.key").first().click({ force: true }).catch(() => {});
  check("clicking drawing does nothing", await ev(`sel`) === n0 && await ev(`$("#editor").hidden`));
  // VPanel: compare with VPanel fixture
  await pg.setInputFiles("#cmpIn", path.join(__dirname, "fixtures", "PG9_V_PANEL.ccl")); await pg.waitForTimeout(400);
  await pg.click("#cmpSbs > button");
  await pg.selectOption("#cmpSbs select", { index: await ev(`[...document.querySelectorAll("#cmpSbs select option")].findIndex(o=>/VPanel/.test(o.textContent))`) });
  check("9 page buttons", (await pg.$$("#cmpSbs .pg button")).length === 9);
  check("page buttons marked with diff counts", await ev(`[...document.querySelectorAll("#cmpSbs .pg button small")].length>=1&&document.querySelector("#cmpSbs .pg button small").textContent>0`));
  const firstPg = await ev(`+document.querySelector("#cmpSbs .pg button[aria-pressed=true]").dataset.page`);
  const c1 = await ev(`[...document.querySelectorAll("#cmpSbs .col")].map(c=>c.querySelectorAll("g.key.dif").length)`);
  check("vpanel highlights on both sides", c1[0] > 0 && c1[0] === c1[1], JSON.stringify(c1));
  await pg.click("#cmpSbs .pg button[data-page='0']"); // page 1 holds our ZZ.2 on channel 3
  check("page switch marks pressed", await ev(`document.querySelector("#cmpSbs .pg button[data-page='0']").getAttribute("aria-pressed")==="true"`));
  check("channel 3 differs on page 1", await ev(`document.querySelector("#cmpSbs .col svg g.key.dif[data-i='2']")!==null`));
  const other = await ev(`(()=>{const b=[...document.querySelectorAll("#cmpSbs .pg button")].find(b=>!b.querySelector("small"));return b?+b.dataset.page:-1})()`);
  if (other >= 0) { await pg.click(`#cmpSbs .pg button[data-page='${other}']`); check("page with no diffs has no highlight", (await pg.$$("#cmpSbs g.key.dif")).length === 0); }
  // live state untouched
  check("live config unchanged (snapStr)", await ev("snapStr(true)") === before);
  check("no undo entry added", await ev("hist.u.length") === hu && await ev("hist.r.length") === hr);
  check("live drawing intact and interactive", await ev(`$("#bp")&&$("#bp").querySelectorAll("g.key").length>0&&!!$("#bp g.key").onclick&&document.querySelectorAll("#bp").length===1`));
  check("live panel and page unchanged", await ev(`cur==="fse"&&S.vpanel.p===0`));
  // narrow screen stacks
  await pg.setViewportSize({ width: 600, height: 900 });
  const gc = await ev(`getComputedStyle(document.querySelector("#cmpSbs .cols")).gridTemplateColumns.split(" ").length`);
  check("stacks on narrow screens", gc === 1, gc);
  await pg.setViewportSize({ width: 1300, height: 1000 });
  check("comparison drawings stacked full width", await ev(`getComputedStyle(document.querySelector("#cmpSbs .cols")).gridTemplateColumns.split(" ").length`) === 1);   // drawings stack full width so the VPanel stays readable
  check("no page errors", errs.length === 0, errs.join("; "));
  await browser.close(); server.close();
  console.log(failed ? failed + " FAILED" : "ALL PASSED"); process.exit(failed ? 1 : 0);
})();
