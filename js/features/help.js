/* feature: help - a subtle "Help" link at the right of the page header, opening help.html in the same tab */
(function () {
  var header = document.querySelector("header");
  if (!header || document.getElementById("helpLink")) return;
  var st = document.createElement("style");
  st.textContent = "#helpBar{text-align:right;margin:0 0 4px}" +
    "#helpLink{font-size:14px;color:var(--mute);text-decoration:none}" +
    "#helpLink:hover{color:var(--ink);text-decoration:underline}";
  document.head.appendChild(st);
  var bar = document.createElement("div");
  bar.id = "helpBar";
  var a = document.createElement("a");
  a.id = "helpLink";
  a.href = "help.html";
  a.textContent = "Help";
  bar.appendChild(a);
  header.insertBefore(bar, header.firstChild);
})();
