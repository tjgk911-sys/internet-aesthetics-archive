/* Internet Aesthetics Archive — Outro (Figma Desktop - 7) interactions.
   A separate block from js/interactions.js (which is not changed): it reads
   --u from js/scale.js and adds its own ScrollTrigger, created after the hero
   and timeline triggers so it is laid out after their pin spacers.

   ① Timeline strip -> full sky (the hero transition played in reverse):
      the outro sky starts as the 76-wide strip column (same image mapping as the
      timeline strip, opacity .8, glow), then widens to the full window while the
      image returns to its Figma mapping, opacity .8 -> .3 and the glow fades.
      Seam: the strip ends on the LAST image row, the outro sky starts on the
      FIRST row, so a vertically mirrored copy (mirror line = strip bottom row)
      covers the column on entry and fades out once the outro is pinned (the
      seam is then above the window). Same "bridge" idea as the hero.
   ② Then Search -> image strip (left to right) -> Top button appear.
   Everything is scrubbed: scrolling up rewinds the exact same frames.
   ③ Top button: smooth scroll back to the hero top. Search: no action yet.
   ④ Image strip: hover lift (CSS), click -> enlarged view in the centre. */
(function () {
  var root = document.documentElement;
  var outro = document.getElementById("outro");
  if (!outro) return;

  /* height fit (see css/outro.css): window height in design px, at least 820,
     no upper cap (it is pinned at the page end, so it must fill the window) */
  var blur = document.querySelector("#ishadow-s feGaussianBlur");
  function setOutroUnit() {
    var w = root.clientWidth;
    var hh = Math.max(820, root.clientHeight * 1920 / w);
    root.style.setProperty("--outro-h", hh.toFixed(2));
    root.style.setProperty("--outro-dy", (hh - 1158).toFixed(2));
    // Figma inner shadow 3.7 on the 48px "Search" text: σ 1.2 matched the Figma
    // render best (sweep 0.6–2.5 at 1920: error 7.5 vs 9.0/255 with r/2 = 1.85)
    if (blur) blur.setAttribute("stdDeviation", (1.2 * w / 1920).toFixed(3));
  }
  setOutroUnit();
  window.addEventListener("resize", setOutroUnit);

  function $(sel, ctx) { return (ctx || document).querySelector(sel); }
  function $$(sel, ctx) { return Array.prototype.slice.call((ctx || document).querySelectorAll(sel)); }
  function node(id) { return $('[data-node="' + id + '"]', outro); }

  var topBtn = node("53:7");
  var reduce = window.matchMedia ? window.matchMedia("(prefers-reduced-motion: reduce)") : { matches: false };

  /* ③ Top button -> hero top. Own tween (no ScrollToPlugin in js/vendor);
     a wheel / touch / key from the user cancels it. */
  var toTop = null;
  function stopToTop() { if (toTop) { toTop.kill(); toTop = null; } }
  if (topBtn) {
    topBtn.addEventListener("click", function () {
      var from = window.pageYOffset || root.scrollTop;
      if (reduce.matches || !window.gsap) { window.scrollTo(0, 0); return; }
      stopToTop();
      var s = { y: from };
      toTop = gsap.to(s, {
        y: 0, duration: Math.min(2.4, 1 + from / 12000), ease: "power3.inOut",
        onUpdate: function () { window.scrollTo(0, s.y); },
        onComplete: function () { toTop = null; }
      });
    });
    ["wheel", "touchstart", "keydown"].forEach(function (ev) {
      window.addEventListener(ev, function (e) {
        if (ev === "keydown" && e.target === topBtn) return; // the activating key itself
        stopToTop();
      }, { passive: true });
    });
  }

  /* ④ Image strip -> enlarged view. Hover lift is CSS (css/outro.css). A click
     (or Enter / Space) flies the picture from its thumbnail to the centre of the
     window and shows the whole image at its own aspect ratio. Its Figma drop
     shadow (-3, 1, blur 4.3, the item's alpha) keeps blur and colour, with the
     offset going to (0, 0). Esc, a click anywhere or the close button flies it
     back. Page scrolling is held while it is open. */
  var thumbs = $$(".outro-thumb", outro);
  var lb = null; // { thumb, box, img, veil, close, sh }
  function shadowCss(sh) {
    return "drop-shadow(" + (sh.x * u0()) + "px " + (sh.y * u0()) + "px " + (2.15 * u0()) + "px rgba(0,0,0," + sh.a + "))";
  }
  function u0() { return parseFloat(getComputedStyle(root).getPropertyValue("--u")) || 1; }
  function targetRect(nw, nh) {
    var vw = root.clientWidth, vh = window.innerHeight;
    var s = Math.min(vw * 0.72 / nw, vh * 0.74 / nh, 2); // fit the window, at most 2x the file's pixels
    var w = nw * s, h = nh * s;
    return { left: (vw - w) / 2, top: (vh - h) / 2, width: w, height: h };
  }
  function place(el, r) { el.style.left = r.left + "px"; el.style.top = r.top + "px"; el.style.width = r.width + "px"; el.style.height = r.height + "px"; }
  function rectOf(el) { var r = el.getBoundingClientRect(); return { left: r.left, top: r.top, width: r.width, height: r.height }; }
  function animate(img, from, to, shFrom, shTo, veil, veilTo, done) {
    var sh = lb.sh;
    if (reduce.matches || !window.gsap) {
      place(img, to); sh.x = shTo.x; sh.y = shTo.y; img.style.filter = shadowCss(sh); veil.style.opacity = veilTo;
      if (done) done();
      return;
    }
    var p = { left: from.left, top: from.top, width: from.width, height: from.height, x: shFrom.x, y: shFrom.y };
    gsap.killTweensOf(p);
    lb.tween = gsap.to(p, {
      left: to.left, top: to.top, width: to.width, height: to.height, x: shTo.x, y: shTo.y,
      duration: 0.55, ease: "power3.inOut",
      onUpdate: function () { place(img, p); sh.x = p.x; sh.y = p.y; img.style.filter = shadowCss(sh); },
      onComplete: done
    });
    gsap.to(veil, { opacity: veilTo, duration: 0.45, ease: "power1.inOut", overwrite: true });
  }
  function holdScroll(e) {
    if (!lb) return;
    if (e.type === "keydown") {
      if (e.key === "Escape" || e.key === "Enter" || e.key === " ") { e.preventDefault(); closeView(); return; }
      if (e.key === "Tab") { e.preventDefault(); lb.close.focus(); return; } // focus stays in the dialog
      if (["ArrowUp", "ArrowDown", "PageUp", "PageDown", "Home", "End", " "].indexOf(e.key) < 0) return;
    }
    e.preventDefault();
  }
  ["wheel", "touchmove", "keydown"].forEach(function (ev) { window.addEventListener(ev, holdScroll, { passive: false }); });

  function openView(thumb) {
    if (lb || parseFloat(getComputedStyle(thumb).opacity) < 0.99) return; // not before its entrance has finished
    var full = new Image();
    full.src = thumb.dataset.full;
    var go = function () {
      if (lb) return;
      var box = document.createElement("div");
      box.className = "outro-lightbox";
      box.setAttribute("role", "dialog");
      box.setAttribute("aria-modal", "true");
      box.setAttribute("aria-label", thumb.getAttribute("aria-label").replace(/ 크게 보기$/, ""));
      var veil = document.createElement("div");
      veil.className = "outro-lightbox-veil";
      veil.style.opacity = 0;
      var img = document.createElement("img");
      img.className = "outro-lightbox-img";
      img.src = full.src;
      img.alt = box.getAttribute("aria-label");
      var close = document.createElement("button");
      close.type = "button";
      close.className = "outro-lightbox-close";
      close.textContent = "닫기";
      box.appendChild(veil); box.appendChild(img); box.appendChild(close);
      document.body.appendChild(box);

      var from = rectOf($(".fx", thumb)); // thumbnail as shown (lifted while hovered)
      lb = { thumb: thumb, box: box, img: img, veil: veil, close: close, nw: full.naturalWidth, nh: full.naturalHeight,
             sh: { x: -3, y: 1, a: thumb.dataset.shadow } };
      place(img, from);
      img.style.filter = shadowCss(lb.sh);
      thumb.classList.add("is-open");
      box.addEventListener("click", closeView);
      close.focus({ preventScroll: true });
      animate(img, from, targetRect(lb.nw, lb.nh), { x: -3, y: 1 }, { x: 0, y: 0 }, veil, 1);
    };
    if (full.complete && full.naturalWidth) go();
    else { full.onload = go; }
  }
  function closeView() {
    if (!lb || lb.closing) return;
    lb.closing = true;
    if (lb.tween) lb.tween.kill();
    var cur = lb, thumb = cur.thumb;
    var to = rectOf($(".fx", thumb)); // its slot now (no longer lifted: the dialog covers it)
    animate(cur.img, rectOf(cur.img), to, { x: cur.sh.x, y: cur.sh.y }, { x: -3, y: 1 }, cur.veil, 0, function () {
      thumb.classList.remove("is-open");
      cur.box.remove();
      lb = null;
      thumb.focus({ preventScroll: true });
    });
  }
  window.addEventListener("resize", function () { if (lb && !lb.closing) { if (lb.tween) lb.tween.kill(); place(lb.img, targetRect(lb.nw, lb.nh)); lb.img.style.filter = shadowCss(lb.sh); } });
  thumbs.forEach(function (t) {
    t.addEventListener("click", function () { openView(t); });
    t.addEventListener("keydown", function (e) {
      // stopPropagation: the same key must not reach the window handler that closes the view
      if (e.key === "Enter" || e.key === " ") { e.preventDefault(); e.stopPropagation(); openView(t); }
    });
  });

  if (!window.gsap || !window.ScrollTrigger) return;
  gsap.registerPlugin(ScrollTrigger);

  function u() { return parseFloat(getComputedStyle(root).getPropertyValue("--u")) || 1; }
  function outroH() { return parseFloat(getComputedStyle(root).getPropertyValue("--outro-h")) || 1158; }

  // the timeline strip (39:240): x 699–775, image left 7.56, width 1458.74, 5776 tall
  var STRIP = { left: 699, right: 1920 - 775, imgX: 699 - 691.44, sx: 1458.74 / 1920, sy: 5776 / 4526 };
  var SKY_H = 4526; // sky image box (same mapping as the hero sky / Figma CROP d 0.256)
  var OVERLAP = 4;  // design px the outro overlaps the timeline end (css/outro.css)

  var sky = node("53:3"), skyImg = sky && $("img", sky);
  var search = node("53:4"), strip = $$(".outro-strip > .n", outro);
  if (!sky || !skyImg) return;

  var mm = gsap.matchMedia();
  mm.add("(prefers-reduced-motion: no-preference)", function () {
    /* bridge: mirrored copy in the strip mapping. Mirror line = the strip row at
       outro y 0, i.e. timeline y 5776 - OVERLAP (css/outro.css margin-top),
       which is opaque image (the PNG's last row is transparent). */
    var bridge = skyImg.cloneNode(false);
    bridge.alt = "";
    bridge.setAttribute("aria-hidden", "true");
    bridge.className = "fill outro-bridge";
    sky.appendChild(bridge);
    gsap.set(bridge, { transformOrigin: "0% 0%", scaleX: STRIP.sx, scaleY: -STRIP.sy });
    var placeBridge = function () { gsap.set(bridge, { x: STRIP.imgX * u(), y: (SKY_H * STRIP.sy - OVERLAP) * u() }); };
    placeBridge();
    ScrollTrigger.addEventListener("refreshInit", placeBridge);

    /* strip glow (Figma 39:240 drop shadow 0 0 70.7 rgba(161,193,227,.67) x layer
       opacity .8) continuing the timeline strip's glow below its end */
    var glow = document.createElement("div");
    glow.className = "n outro-glow";
    glow.setAttribute("aria-hidden", "true");
    glow.style.cssText = "--x:699;--y:0;--w:76;--h:calc(var(--outro-h,1158) + 200);" +
      "box-shadow:0 0 calc(70.7*var(--u)) rgba(161,193,227,0.536);";
    outro.insertBefore(glow, outro.firstChild);

    function column() { return "inset(0px " + (STRIP.right * u()) + "px 0px " + (STRIP.left * u()) + "px)"; }
    function up(n) { return function () { return n * u(); }; }

    var tl = gsap.timeline({
      defaults: { ease: "none" },
      scrollTrigger: {
        trigger: outro, start: "top top",
        end: function () { return "+=" + Math.round(window.innerHeight * 1.3); },
        pin: true, scrub: 0.6, invalidateOnRefresh: true, anticipatePin: 1
      }
    })
      // ① strip column -> full sky
      .fromTo(bridge, { opacity: 1 }, { opacity: 0, duration: 0.15, ease: "power1.inOut", immediateRender: true }, 0)
      .fromTo(sky, { clipPath: column, opacity: 0.8 },
        { clipPath: "inset(0px 0px 0px 0px)", opacity: 0.3, ease: "power2.inOut", duration: 0.7, immediateRender: true }, 0.1)
      .fromTo(skyImg, { transformOrigin: "0% 0%", x: up(STRIP.imgX), scaleX: STRIP.sx, scaleY: STRIP.sy },
        { transformOrigin: "0% 0%", x: 0, scaleX: 1, scaleY: 1, ease: "power2.inOut", duration: 0.7, immediateRender: true }, 0.1)
      .fromTo(glow, { opacity: 1 }, { opacity: 0, duration: 0.35, ease: "power1.inOut", immediateRender: true }, 0.1)
      // ② Search -> image strip (left to right) -> Top
      .fromTo(search, { y: up(-18), opacity: 0 }, { y: 0, opacity: 1, duration: 0.12, ease: "power2.out", immediateRender: true }, 0.8)
      .fromTo(strip, { y: up(28), opacity: 0 },
        { y: 0, opacity: 1, duration: 0.1, ease: "power2.out", stagger: { amount: 0.22 }, immediateRender: true }, 0.86)
      .fromTo(topBtn, { y: up(16), opacity: 0 }, { y: 0, opacity: 1, duration: 0.1, ease: "power2.out", immediateRender: true }, 1.1)
      .to({}, { duration: 0.08 }); // short hold on the finished Figma frame

    return function () {
      ScrollTrigger.removeEventListener("refreshInit", placeBridge);
      bridge.remove(); glow.remove();
    };
  });
})();
