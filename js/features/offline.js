/* feature: offline (service worker + notices) and keyboard shortcuts on the drawing */
(function () {
  const note = (txt, btn, fn, ms) => {
    let n = document.getElementById("offNote");
    if (!n) { n = document.createElement("div"); n.id = "offNote"; n.setAttribute("role", "status");
      n.style.cssText = "position:fixed;left:12px;bottom:12px;z-index:50;background:#1a1e22;color:#e8ecee;border:1px solid #f08a24;border-radius:6px;padding:6px 10px;font:500 13px Barlow,sans-serif;box-shadow:0 2px 8px #0006"; document.body.appendChild(n); }
    n.textContent = txt + " "; n.hidden = false;
    if (btn) { const b = document.createElement("button"); b.type = "button"; b.textContent = btn; b.onclick = fn; n.appendChild(b); }
    if (ms) setTimeout(() => { n.hidden = true; }, ms);
  };
  const sw = navigator.serviceWorker;
  if (sw && (location.protocol === "https:" || location.hostname === "localhost" || location.hostname === "127.0.0.1")) {
    const had = !!sw.controller;
    sw.register("sw.js").then(reg => {
      reg.addEventListener("updatefound", () => { const w = reg.installing; if (!w) return;
        w.addEventListener("statechange", () => { if (w.state === "installed" && !sw.controller) note("Ready to use offline", "", null, 5000); }); });
      if (had && reg.active && !reg.waiting && !sessionStorage.offSeen) { sessionStorage.offSeen = 1; note("Ready to use offline", "", null, 3000); }
    }).catch(() => {});
    /* sw.js fetches fresh files whenever online, so a new version needs no reload prompt */
  }

  /* ---- keyboard shortcuts ---- */
  const help = document.createElement("div");
  help.id = "kbHelp"; help.hidden = true; help.setAttribute("role", "dialog"); help.setAttribute("aria-label", "Keyboard shortcuts");
  help.style.cssText = "position:fixed;right:12px;bottom:12px;z-index:50;background:#1a1e22;color:#e8ecee;border:1px solid #4a525a;border-radius:6px;padding:8px 12px;font:500 13px Barlow,sans-serif;line-height:1.6;box-shadow:0 2px 8px #0006";
  help.innerHTML = "<b>Keyboard shortcuts</b><br>Arrow keys: move between keys<br>Delete / Backspace: clear the selected key<br>PageUp / PageDown: VPanel page<br>?: show or hide this help";
  document.body.appendChild(help);
  document.addEventListener("keydown", e => {
    if (e.ctrlKey || e.metaKey || e.altKey || e.defaultPrevented) return;
    const t = e.target, tag = t && t.tagName;
    if (/^(INPUT|TEXTAREA|SELECT)$/.test(tag) || (t && t.isContentEditable)) return;
    const k = e.key, rot = isRot();
    if (k === "?") { help.hidden = !help.hidden; e.preventDefault(); return; }
    if (k === "Escape" && !help.hidden) { help.hidden = true; return; }
    if (/^Arrow/.test(k)) {
      const max = rot ? 11 : Math.max(N - 1, 4);
      let i = sel < 0 ? 0 : sel;
      if (sel >= 0) {
        if (rot) { const r = i < 6 ? 0 : 1, c = i % 6;
          if (k === "ArrowLeft") i = r * 6 + Math.max(0, c - 1); else if (k === "ArrowRight") i = r * 6 + Math.min(5, c + 1);
          else if (k === "ArrowUp") i = c; else if (k === "ArrowDown") i = 6 + c; }
        else if (k === "ArrowLeft" || k === "ArrowUp") i = Math.max(0, i - 1); else i = Math.min(max, i + 1);
      }
      e.preventDefault(); pick(i);
      const g = document.querySelector("#bp g.key.sel"); if (g) g.focus();
    } else if (k === "Delete" || k === "Backspace") {
      if (sel < 0) return; e.preventDefault(); document.getElementById("clr").click();
    } else if ((k === "PageUp" || k === "PageDown") && rot) {
      e.preventDefault(); const p = S.vpanel.p + (k === "PageUp" ? -1 : 1);
      if (p < 0 || p >= VP_PAGES) return;
      S.vpanel.p = p; sel = -1; document.getElementById("editor").hidden = true; refresh();
    }
  });
})();
