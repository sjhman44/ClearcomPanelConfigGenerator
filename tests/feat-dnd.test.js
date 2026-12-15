/* Tests for drag and drop: file drop and key swap/copy. Run: node tests/feat-dnd.test.js */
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
  const ev = (f, a) => pg.evaluate(f, a);
  await pg.goto(url); await ev("localStorage.clear()"); await pg.reload(); await pg.waitForTimeout(400);

  const center = async i => { const b = await (await pg.$$("#bp .key"))[i].boundingBox(); return [b.x + b.width / 2, b.y + b.height / 2]; };
  const idxOf = c => ev(c => [...document.querySelectorAll("#bp .key")].findIndex(g => g.__i === c), c);
  const drag = async (from, to, alt) => {
    const [x1, y1] = await center(from), [x2, y2] = await center(to);
    await pg.mouse.move(x1, y1); await pg.mouse.down(); await pg.mouse.move(x1 + 20, y1 + 5, { steps: 3 });
    await pg.mouse.move(x2, y2, { steps: 5 });
    const hl = await ev("document.querySelectorAll('#bp .dnd-t').length");
    if (alt) await pg.keyboard.down("Alt");
    await pg.mouse.up(); if (alt) await pg.keyboard.up("Alt");
    return hl;
  };

  // VPanel: set channel 1 listen/talk, channel 2 differently
  await ev(() => { const g = VP(); g.l[0] = "A"; g.k[0] = "B"; g.lx[0] = { a: 0, f: 0, d: 1, c: 0, x: {} }; g.l[1] = "C"; g.k[1] = "C"; refresh(); });
  const n0 = await ev("hist.u.length");
  let hl = await drag(0, 1);
  check("hover highlight shown", hl === 1, hl);
  let s = await ev(() => { const g = VP(); return JSON.stringify([g.l[0], g.k[0], g.l[1], g.k[1], g.lx[0], g.lx[1]]); });
  check("vpanel swap", s === JSON.stringify(["C", "C", "A", "B", null, { a: 0, f: 0, d: 1, c: 0, x: {} }].map(v => v)) || s === '["C","C","A","B",null,{"a":0,"f":0,"d":1,"c":0,"x":{}}]'.replace("null", "null"), s);
  check("swap message", /^Swapped/.test(await ev("$('#pc').textContent")));
  check("swap is one undo step", (await ev("hist.u.length")) === n0 + 1);
  check("editor not opened by drag", await ev("$('#editor').hidden"));
  await ev("undo()");
  check("undo restores", (await ev(() => VP().l[0])) === "A");

  // copy with Alt
  await drag(0, 1, true);
  s = await ev(() => { const g = VP(); return JSON.stringify([g.l[0], g.k[0], g.l[1], g.k[1]]); });
  check("vpanel copy with Alt", s === '["A","B","A","B"]', s);
  check("copy message", /^Copied/.test(await ev("$('#pc').textContent")));

  await pg.waitForTimeout(100);
  // small movement is a click
  const [cx, cy] = await center(2);
  await pg.mouse.move(cx, cy); await pg.mouse.down(); await pg.mouse.move(cx + 3, cy); await pg.mouse.up();
  check("small move still opens editor", !(await ev("$('#editor').hidden")));

  // FSE keys
  await ev(() => { switchTo("fse"); keys[0] = { t: "X", a: 1, f: 0, d: 0, c: 0, x: {} }; keys[1] = { t: "Y", a: 1, f: 0, d: 0, c: 0, x: {} }; refresh(); });
  const a = await idxOf(0), b = await idxOf(1);
  await drag(a, b);
  s = await ev(() => [keys[0] && keys[0].t, keys[1] && keys[1].t].join());
  check("fse swap", s === "Y,X", s);
  await drag(await idxOf(0), await idxOf(1), true);
  s = await ev(() => [keys[0] && keys[0].t, keys[1] && keys[1].t].join());
  check("fse copy", s === "Y,Y", s);
  await ev(() => { keys[1].t = "Z"; });
  check("copy is a deep clone", (await ev(() => keys[0].t)) === "Y");

  // file drop
  const dropFile = (name, text) => ev(([name, text]) => {
    const dt = new DataTransfer(); dt.items.add(new File([text], name));
    const fire = t => window.dispatchEvent(new DragEvent(t, { dataTransfer: dt, bubbles: true, cancelable: true }));
    fire("dragenter"); fire("dragover"); const on = document.getElementById("dropOv").classList.contains("on");
    fire("drop"); return on;
  }, [name, text]);
  check("overlay shown on dragenter", await dropFile("l.json", JSON.stringify({ targets: [{ value: "CNF.1.3", label: "Audio" }] })));
  await pg.waitForTimeout(200);
  check("json drop loads partyline list", (await ev(() => targets.some(t => t.value === "CNF.1.3"))));
  check("overlay hidden after drop", !(await ev("document.getElementById('dropOv').classList.contains('on')")));
  const xml = '<?xml version="1.0"?><ExportKeySets><keysets><keyset panel="PRT.9.9" panelType="FreeSpeakIIBeltpack" versionNo="1"><exportkey number="0" page="0" target="CNF.1.3" activation="1" tfl="0" dtl="0"/></keyset></keysets></ExportKeySets>';
  await dropFile("t.ccl", xml); await pg.waitForTimeout(300);
  check("ccl drop imports", (await ev(() => cur + ":" + (S.fsii.keys[0] || {}).t)) === "fsii:CNF.1.3", await ev("cur"));
  check("ccl drop message", /Loaded t\.ccl/.test(await ev("$('#pc').textContent")));
  check("no page errors", !errs.length, errs.join("|"));

  await browser.close(); server.close();
  console.log(failed ? `\n${failed} test(s) failed` : "\nAll tests passed"); process.exit(failed ? 1 : 0);
})();
