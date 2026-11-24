// Font check — open index.html?fontcheck (works from file:// too).
// 1) loading : document.fonts.check() + FontFace.status per family
// 2) applied : per text element
//    a. computed font-family starts with the intended family
//    b. the intended face is loaded
//    c. glyph coverage: the text measures the same with  "<family>", serif  and
//       "<family>", monospace  -> no character fell back to another font
//    d. layout check: each line laid out in the page (same computed font,
//       no transform) measures the same as canvas measureText in the family
(function () {
  var EXPECT = {
    "ff-anton": "Anton",
    "ff-pretendard": "Pretendard Variable",
    "ff-neodgm": "NeoDunggeunmo Pro"
  };
  var ctx = document.createElement("canvas").getContext("2d");
  function canvasW(text, font) { ctx.font = font; return ctx.measureText(text).width; }

  function domLineWidths(el, cs) {
    var probe = document.createElement("span");
    probe.style.cssText = "position:absolute;left:-99999px;top:0;visibility:hidden;white-space:pre;";
    probe.style.fontFamily = cs.fontFamily; probe.style.fontSize = cs.fontSize;
    probe.style.fontWeight = cs.fontWeight; probe.style.fontStyle = cs.fontStyle;
    probe.style.letterSpacing = cs.letterSpacing; probe.style.fontKerning = cs.fontKerning;
    document.body.appendChild(probe);
    var out = el.textContent.split("\n").map(function (line) {
      probe.textContent = line; return probe.getBoundingClientRect().width;
    });
    probe.remove();
    return out;
  }

  function faceLoaded(fam) {
    var ok = false;
    document.fonts.forEach(function (f) { if (f.family.replace(/"/g, "") === fam && f.status === "loaded") ok = true; });
    return ok;
  }

  function run() {
    var loading = Object.keys(EXPECT).map(function (k) {
      var fam = EXPECT[k], st = [];
      document.fonts.forEach(function (f) { if (f.family.replace(/"/g, "") === fam) st.push(f.status); });
      return { family: fam, check: document.fonts.check('16px "' + fam + '"'), faceStatus: st.join(",") || "no @font-face" };
    });

    var rows = [], bad = 0;
    document.querySelectorAll(".t").forEach(function (el) {
      var key = Object.keys(EXPECT).filter(function (k) { return el.classList.contains(k); })[0];
      var fam = EXPECT[key];
      var cs = getComputedStyle(el);
      var base = cs.fontWeight + " " + cs.fontSize + " ";
      var first = cs.fontFamily.split(",")[0].replace(/["']/g, "").trim();
      var lines = el.textContent.split("\n");
      var dom = domLineWidths(el, cs);
      var coverage = true, layout = true, maxDiff = 0;
      lines.forEach(function (line, i) {
        var wSerif = canvasW(line, base + '"' + fam + '", serif');
        var wMono = canvasW(line, base + '"' + fam + '", monospace');
        if (Math.abs(wSerif - wMono) > 0.05) coverage = false;
        var d = Math.abs(dom[i] - wMono); maxDiff = Math.max(maxDiff, d);
        if (d > Math.max(0.5, wMono * 0.005)) layout = false;
      });
      var ok = first === fam && faceLoaded(fam) && coverage && layout;
      if (!ok) { bad++; el.style.outline = "2px solid red"; }
      rows.push({ node: el.dataset.node, text: el.textContent.slice(0, 16).replace(/\n/g, " "), intended: fam,
        cssFirstFamily: first, loaded: faceLoaded(fam), glyphCoverage: coverage, layoutMatch: layout,
        maxLineDiffPx: +maxDiff.toFixed(2), applied: ok });
    });
    var summary = { textNodes: rows.length, applied: rows.length - bad, notApplied: bad };
    window.__fontReport = { loading: loading, summary: summary, rows: rows };
    console.table(loading); console.table(rows); console.log(summary);

    var box = document.createElement("div");
    box.style.cssText = "position:fixed;right:12px;top:12px;z-index:99999;background:#111;color:#fff;font:12px/1.6 monospace;padding:10px 12px;border-radius:6px;max-width:440px;box-shadow:0 4px 16px rgba(0,0,0,.4)";
    var per = {};
    rows.forEach(function (r) { per[r.intended] = per[r.intended] || [0, 0]; per[r.intended][r.applied ? 0 : 1]++; });
    box.innerHTML = "<b>font check</b><br>" + loading.map(function (l) {
      var p = per[l.family] || [0, 0];
      return (l.check && /loaded/.test(l.faceStatus) && !p[1] ? "✅ " : "❌ ") + l.family +
        " — check()=" + l.check + ", " + l.faceStatus + ", " + p[0] + "/" + (p[0] + p[1]) + " elements";
    }).join("<br>") + "<br>total: " + summary.applied + "/" + summary.textNodes + " applied" +
      (bad ? " — <span style='color:#f66'>" + bad + " not applied (red outline)</span>" : " ✅");
    document.body.appendChild(box);
  }

  Promise.all(Object.keys(EXPECT).map(function (k) {
    return document.fonts.load('600 16px "' + EXPECT[k] + '"', "가A1");
  })).then(function () { return document.fonts.ready; }).then(run);
})();
