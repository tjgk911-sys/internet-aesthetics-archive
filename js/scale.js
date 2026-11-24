// Sets --u (1 Figma px) from the layout width, excluding the vertical scrollbar.
// No upper limit: the 1920 artboard always fills the window width, scaling
// down on smaller screens and up on wider ones (e.g. iMac 27" = 2560px).
(function () {
  var root = document.documentElement;
  function setUnit() {
    var w = root.clientWidth;
    root.style.setProperty("--u", (w / 1920) + "px");
    // First screen = the Figma hero. The 1920x1158 frame is taller than most
    // browser windows (16:10 / 16:9), so the hero takes the window height
    // (design px, 820..1158) and only the free space between the title and the
    // scroll cue shrinks: same sizes, same gaps ratio (307 : 95), cue kept at
    // its distance from the bottom. At 1158 it is exactly the Figma frame.
    var hh = Math.max(820, Math.min(1158, root.clientHeight * 1920 / w));
    root.style.setProperty("--hero-h", hh.toFixed(2));
    root.style.setProperty("--hero-dy", (hh - 1158).toFixed(2));
    root.style.setProperty("--title-y", ((hh - 756) * 307 / 402).toFixed(2));
    // SVG filter blur is in CSS px -> keep the Figma inner shadow (10.2 / 2) in scale
    var blur = document.querySelector("#ishadow feGaussianBlur");
    if (blur) blur.setAttribute("stdDeviation", (5.1 * w / 1920).toFixed(3));
  }
  setUnit();
  document.addEventListener("DOMContentLoaded", setUnit); // #ishadow is parsed after this script
  window.addEventListener("resize", setUnit);
  window.__setUnit = setUnit;

  // index.html?fontcheck -> load the font verification overlay
  if (/[?&]fontcheck\b/.test(location.search)) {
    document.addEventListener("DOMContentLoaded", function () {
      var s = document.createElement("script");
      s.src = "js/font-check.js";
      document.body.appendChild(s);
    });
  }
})();
