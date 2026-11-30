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
   ③ Top button: smooth scroll back to the hero top. Search: opens the
      Desktop - 6 search view (js/search.js).
   ④ Image strip: hover lift (CSS), click -> enlarged picture in the centre with
      its style card and description card (Figma style frames). */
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

  /* ④ Image strip -> style detail view. Hover lift is CSS (css/outro.css).
     A click (or Enter / Space) flies the picture from its thumbnail to the
     centre and shows the whole image at its own aspect ratio (shadow: Figma
     -3, 1, blur 4.3 -> offset 0, 0). Then, following the Figma style frames
     (Grunge 73:1710, Y2K 88:81, Vaporwave 88:145, Frutiger Aero 88:226,
     Webcore 88:306): the selected thumbnail stays lifted 23 px (y only, strip order unchanged), a style card
     hangs off the picture's top-left corner and a description card off its
     right edge (dot -> leader line -> card). Esc / click outside / the close
     button reverses it; clicking another thumbnail or ← / → switches image.
     Page scrolling is held while it is open.

     Picture size: every picture gets about the same area (geometric mean of
     width and height = S = 620 design px, or 92% of the free band between the
     Search button and the strip on shorter windows), then it is fitted to at
     most 780 wide (room for both cards) and 649 tall (Figma) and to that band.
     At 1920 x 1158: a square is 620 x 620, a 3:2 picture 759 x 506, the tallest
     (0.56) 365 x 649 and the widest (2.72) 780 x 287. */
  var thumbs = $$(".outro-thumb", outro);
  var cur = null; // the open view
  // style card per aesthetic: Figma card size and contents (card-relative Figma px)
  var CARD = {
    grunge:    { name: "Grunge Web", w: 488.26, h: 139.33, parts: [  // text 73:1754 Cracked Bold 109.9 -> outlined SVG (D4 title export x 109.9/128.69)
                 { img: "assets/svg/grunge_11-3469-title.svg", b: [26.21, 30.26, 436.37, 79.42] }] },
    y2k:       { name: "Y2K Futurism", w: 488, h: 109, parts: [        // 88:139 = same image as y2k_11-3636 (imageHash)
                 { img: "assets/img/y2k_11-3636.png", b: [22, 33, 444.03, 44.16], cls: "sd-y2k-title", fit: "fill" }] },
    vaporwave: { name: "Vaporwave", w: 433, h: 109, parts: [           // 88:211 (shadow layer) + 88:216 (front, opacity .47)
                 { img: "assets/svg/style_88-211.svg", b: [42.6, 8.62, 353.686, 99.835] },
                 { img: "assets/svg/style_88-216.svg", b: [45.66, 11.68, 340.73, 86.879] }] },
    frutiger:  { name: "Frutiger Aero", w: 433, h: 109, parts: [       // 88:300 = same image as frutiger_11-4134 (imageHash), FILL
                 { img: "assets/img/frutiger_11-4134.png", b: [25, 20, 384, 69], fit: "cover" }] },
    webcore:   { name: "Webcore", w: 433, h: 109, parts: [             // text 88:363 NeoDunggeunmo Pro 104.31
                 { text: "Webcore", b: [32, 6.36, 372, 104], cls: "sd-webcore-title" }] }
  };
  function dp(n) { return "calc(" + (+n).toFixed(3) + " * var(--u))"; }
  function box(e, x, y, w, h) {
    e.style.left = dp(x); e.style.top = dp(y);
    if (w != null) e.style.width = dp(w);
    if (h != null) e.style.height = dp(h);
    return e;
  }
  function el(tag, cls, parent) {
    var e = document.createElement(tag);
    if (cls) e.setAttribute("class", cls);
    if (parent) parent.appendChild(e);
    return e;
  }
  var SVGNS = "http://www.w3.org/2000/svg";
  function shadowCss(sh) {
    return "drop-shadow(" + (sh.x * u0()) + "px " + (sh.y * u0()) + "px " + (2.15 * u0()) + "px rgba(0,0,0," + sh.a + "))";
  }
  function u0() { return parseFloat(getComputedStyle(root).getPropertyValue("--u")) || 1; }
  function place(e, r) { e.style.left = r.left + "px"; e.style.top = r.top + "px"; e.style.width = r.width + "px"; e.style.height = r.height + "px"; }
  function rectOf(e) { var r = e.getBoundingClientRect(); return { left: r.left, top: r.top, width: r.width, height: r.height }; }

  /* layout in design px of the window (x 0–1920, y 0–window height / u) */
  function geom(v) {
    var U = u0(), Vh = window.innerHeight / U;
    var top = 146, bot = Math.max(top + 300, Vh - 336), band = bot - top; // Search bottom 126 + 20 / strip top (lifted) - 43
    // target size follows the band too, so on short windows tall pictures (capped
    // by the band) do not end up much smaller than the rest
    var S = Math.min(620, band * 0.92);
    var r = v.nw / v.nh, w = S * Math.sqrt(r), h = S / Math.sqrt(r);
    var k = Math.min(1, 780 / w, Math.min(649, band) / h);
    w *= k; h *= k;
    var L = 960 - w / 2, T = top + (band - h) / 2;
    // style card: Figma dot -> card offsets (dot centre to card right / top: -102.3 / +14.5, line bend -50.8 / +28.9)
    var c = CARD[v.style], td = { x: L + 36, y: T + 34 };
    var cR = Math.max(48 + c.w, Math.min(td.x - 102.3, L - 30));
    // description card: dot -> box left / top +137.15 / +30.35, line bend +62 / +40
    var bw = v.desc.offsetWidth / U, bh = v.desc.offsetHeight / U;
    var dd = { x: L + w - 22, y: T + h * 0.6 };
    dd.y = Math.max(T + 24, Math.min(dd.y, bot + 40 - 30.35 - bh));
    var bl = Math.min(dd.x + 137.15, 1872 - bw);
    return { img: { left: L * U, top: T * U, width: w * U, height: h * U },
             td: td, cL: cR - c.w, cT: td.y + 14.5, c: c,
             dd: dd, bl: bl, bt: dd.y + 30.35, bw: bw, bh: bh };
  }
  function layout(v) {
    var g = geom(v), c = g.c;
    // title group: bbox = card left .. dot right, dot top .. card bottom
    var x0 = g.cL, y0 = g.td.y - 7.5, W = g.td.x + 7.5 - x0, H = g.cT + c.h - y0;
    box(v.tg, x0, y0, W, H);
    box(v.tDot, g.td.x - 7.5 - x0, 0, 15, 15);
    box(v.tSvg, 0, 0, W, H);
    v.tSvg.setAttribute("viewBox", "0 0 " + W.toFixed(3) + " " + H.toFixed(3));
    var tx = g.td.x - x0, ty = 7.5, by = ty + 28.9;
    v.tPath.setAttribute("d", "M" + tx + " " + ty + "L" + (tx - 50.8) + " " + by + "L" + (g.cL + c.w - x0 - 1) + " " + by);
    box(v.card, 0, g.cT - y0, c.w, c.h);
    // description group: bbox = dot left .. box right, dot top .. box bottom
    var r = 5.486, X0 = g.dd.x - r, Y0 = g.dd.y - r, W2 = g.bl + g.bw - X0, H2 = Math.max(g.bt + g.bh, g.dd.y + r) - Y0;
    box(v.dg, X0, Y0, W2, H2);
    box(v.dDot, 0, 0, 2 * r, 2 * r);
    box(v.dSvg, 0, 0, W2, H2);
    v.dSvg.setAttribute("viewBox", "0 0 " + W2.toFixed(3) + " " + H2.toFixed(3));
    var bend = r + 40;
    v.dPath.setAttribute("d", "M" + r + " " + r + "L" + (r + 62) + " " + bend + "L" + (g.bl - X0 + 1) + " " + bend);
    box(v.desc, g.bl - X0, g.bt - Y0);
    return g;
  }

  function buildView(thumb, full) {
    var style = thumb.dataset.style, c = CARD[style];
    var name = thumb.getAttribute("aria-label").replace(/ 크게 보기$/, "");
    var v = { thumb: thumb, style: style, nw: full.naturalWidth, nh: full.naturalHeight,
              sh: { x: -3, y: 1, a: thumb.dataset.shadow } };
    var b = v.box = el("div", "outro-lightbox");
    b.dataset.style = style;
    b.setAttribute("role", "dialog");
    b.setAttribute("aria-modal", "true");
    b.setAttribute("aria-label", name + " · " + c.name);
    v.veil = el("div", "outro-lightbox-veil", b);
    var img = v.img = el("img", "outro-lightbox-img", b);
    img.src = full.src;
    img.alt = name;
    // style card
    v.tg = el("div", "sd-group sd-title", b);
    v.tg.setAttribute("aria-hidden", "true");
    v.tSvg = document.createElementNS(SVGNS, "svg");
    v.tSvg.setAttribute("class", "sd-line");
    v.tPath = document.createElementNS(SVGNS, "path");
    v.tPath.setAttribute("stroke-width", "4");
    v.tSvg.appendChild(v.tPath);
    v.tg.appendChild(v.tSvg);           // Figma order (bottom -> top): line, card + title, dot
    v.card = el("div", "sd-card", v.tg);
    v.tDot = el("div", "sd-dot", v.tg);
    c.parts.forEach(function (p) {
      var e;
      if (p.img) { e = el("img", p.cls || "", v.card); e.src = p.img; e.alt = ""; e.decoding = "async"; if (p.fit) e.style.objectFit = p.fit; }
      else { e = el("span", p.cls || "", v.card); e.textContent = p.text; }
      box(e, p.b[0], p.b[1], p.b[2], p.b[3]);
    });
    // description card
    v.dg = el("div", "sd-group sd-desc", b);
    v.dSvg = document.createElementNS(SVGNS, "svg");
    v.dSvg.setAttribute("class", "sd-line");
    v.dSvg.setAttribute("aria-hidden", "true");
    v.dPath = document.createElementNS(SVGNS, "path");
    v.dPath.setAttribute("stroke-width", "2.93");
    v.dSvg.appendChild(v.dPath);
    v.dg.appendChild(v.dSvg);
    v.desc = el("p", "sd-box", v.dg);
    v.desc.id = "sd-desc-" + thumb.dataset.node.replace(":", "-");
    thumb.dataset.desc.split("|").forEach(function (line) { el("span", "", v.desc).textContent = line; });
    v.dDot = el("div", "sd-dot", v.dg);
    v.dDot.setAttribute("aria-hidden", "true");
    b.setAttribute("aria-describedby", v.desc.id);
    var close = v.close = el("button", "outro-lightbox-close", b);
    close.type = "button";
    close.textContent = "닫기";
    return v;
  }

  // dash helpers: the leader lines draw from the dot towards the card
  function dash(path) { var n = path.getTotalLength(); path.style.strokeDasharray = n + " " + n; return n; }

  function revealIn(v) {
    var cardKids = Array.prototype.slice.call(v.card.children), lines = Array.prototype.slice.call(v.desc.children);
    if (reduce.matches || !window.gsap) return;
    // built right away (fromTo renders its start state at once) and delayed, so
    // the cards are hidden from the first frame — no flash before they unfold
    var tl = gsap.timeline({ delay: 0.3 });
    var lt = dash(v.tPath), ld = dash(v.dPath);
    var px = function (n) { return function () { return n * u0(); }; };
    tl.fromTo(v.tDot, { scale: 0 }, { scale: 1, duration: 0.3, ease: "back.out(2.2)" }, 0)
      .fromTo(v.tPath, { strokeDashoffset: lt }, { strokeDashoffset: 0, duration: 0.34, ease: "power2.inOut" }, 0.12)
      .fromTo(v.card, { clipPath: "inset(0% 0% 0% 100%)" }, { clipPath: "inset(0% 0% 0% 0%)", duration: 0.5, ease: "power3.out" }, 0.4)
      .fromTo(cardKids, { x: px(18), opacity: 0 }, { x: 0, opacity: 1, duration: 0.5, ease: "power2.out", stagger: 0.04 }, 0.52)
      .fromTo(v.dDot, { scale: 0 }, { scale: 1, duration: 0.28, ease: "back.out(2.2)" }, 0.22)
      .fromTo(v.dPath, { strokeDashoffset: ld }, { strokeDashoffset: 0, duration: 0.36, ease: "power2.inOut" }, 0.34)
      .fromTo(v.desc, { clipPath: "inset(0% 100% 0% 0%)" }, { clipPath: "inset(0% 0% 0% 0%)", duration: 0.5, ease: "power3.out" }, 0.64)
      .fromTo(lines, { y: px(10), opacity: 0 }, { y: 0, opacity: 1, duration: 0.42, ease: "power2.out", stagger: 0.07 }, 0.76);
    v.tl = tl;
  }
  function revealOut(v) {
    if (v.tl) v.tl.kill();
    if (reduce.matches || !window.gsap) return 0;
    var lt = dash(v.tPath), ld = dash(v.dPath);
    var o = { duration: 0.26, ease: "power2.in", overwrite: true };
    gsap.to(Array.prototype.slice.call(v.desc.children).reverse(), Object.assign({ opacity: 0, stagger: 0.03 }, o, { duration: 0.16 }));
    gsap.to(v.card.children, Object.assign({ opacity: 0 }, o, { duration: 0.16 }));
    gsap.to(v.desc, Object.assign({ clipPath: "inset(0% 100% 0% 0%)", delay: 0.06 }, o));
    gsap.to(v.card, Object.assign({ clipPath: "inset(0% 0% 0% 100%)", delay: 0.06 }, o));
    gsap.to(v.dPath, Object.assign({ strokeDashoffset: ld, delay: 0.2 }, o, { duration: 0.2 }));
    gsap.to(v.tPath, Object.assign({ strokeDashoffset: lt, delay: 0.2 }, o, { duration: 0.2 }));
    gsap.to([v.dDot, v.tDot], Object.assign({ scale: 0, delay: 0.34 }, o, { duration: 0.18 }));
    return 0.2; // the picture starts flying back while the cards fold away
  }

  function fly(v, from, to, shTo, delay, done) {
    var img = v.img, sh = v.sh;
    if (reduce.matches || !window.gsap) {
      place(img, to); sh.x = shTo.x; sh.y = shTo.y; img.style.filter = shadowCss(sh);
      if (done) done();
      return;
    }
    var p = { left: from.left, top: from.top, width: from.width, height: from.height, x: sh.x, y: sh.y };
    v.tween = gsap.to(p, {
      left: to.left, top: to.top, width: to.width, height: to.height, x: shTo.x, y: shTo.y,
      duration: 0.55, ease: "power3.inOut", delay: delay || 0,
      onUpdate: function () { place(img, p); sh.x = p.x; sh.y = p.y; img.style.filter = shadowCss(sh); },
      onComplete: done
    });
  }

  function thumbAt(x, y) {
    var els = document.elementsFromPoint(x, y);
    for (var i = 0; i < els.length; i++) {
      var t = els[i].closest && els[i].closest(".outro-thumb");
      if (t) return t;
    }
    return null;
  }
  var peekEl = null;
  function peek(t) {
    if (peekEl === t) return;
    if (peekEl) peekEl.classList.remove("is-peek");
    peekEl = t;
    if (t) t.classList.add("is-peek");
    if (cur) cur.box.classList.toggle("is-peeking", !!t);
  }

  function holdScroll(e) {
    if (!cur) return;
    if (e.type === "keydown") {
      if (e.key === "Escape" || e.key === "Enter" || e.key === " ") { e.preventDefault(); closeView(); return; }
      if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
        e.preventDefault();
        var i = thumbs.indexOf(cur.thumb), n = thumbs.length;
        closeView(thumbs[(i + (e.key === "ArrowRight" ? 1 : n - 1)) % n]);
        return;
      }
      if (e.key === "Tab") { e.preventDefault(); if (cur.close) cur.close.focus(); return; } // focus stays in the dialog
      if (["ArrowUp", "ArrowDown", "PageUp", "PageDown", "Home", "End", " "].indexOf(e.key) < 0) return;
    }
    e.preventDefault();
  }
  ["wheel", "touchmove", "keydown"].forEach(function (ev) { window.addEventListener(ev, holdScroll, { passive: false }); });

  function openView(thumb) {
    if (cur || parseFloat(getComputedStyle(thumb).opacity) < 0.99) return; // not before its entrance has finished
    var full = new Image();
    full.src = thumb.dataset.full;
    var token = {};
    cur = { pending: token, thumb: thumb };
    var go = function () {
      if (!cur || cur.pending !== token) return;
      var v = buildView(thumb, full);
      document.body.appendChild(v.box);
      var from = rectOf($(".fx", thumb)); // thumbnail as shown (lifted while hovered)
      cur = v;
      thumb.classList.add("is-active");
      var g = layout(v);
      place(v.img, from);
      v.img.style.filter = shadowCss(v.sh);
      v.box.addEventListener("click", function (e) {
        var t = thumbAt(e.clientX, e.clientY);
        closeView(t && t !== v.thumb ? t : null);
      });
      var raf = 0;
      v.box.addEventListener("mousemove", function (e) {
        var x = e.clientX, y = e.clientY;
        if (raf) return;
        raf = requestAnimationFrame(function () { raf = 0; if (cur === v) peek(thumbAt(x, y)); });
      });
      v.close.focus({ preventScroll: true });
      // cards start 0.3 s in, while the picture is still landing
      revealIn(v);
      fly(v, from, g.img, { x: 0, y: 0 }, 0);
    };
    if (full.complete && full.naturalWidth) go();
    else { full.onload = go; full.onerror = function () { if (cur && cur.pending === token) cur = null; }; }
  }
  function closeView(next) {
    var v = cur;
    if (!v || v.closing) return;
    if (v.pending) { cur = null; if (next) openView(next); return; } // still loading
    v.closing = true;
    cur = null;
    peek(null);
    if (v.tween) v.tween.kill();
    var delay = revealOut(v);
    var to = rectOf($(".fx", v.thumb)); // its slot (still lifted: it drops once the picture is back)
    v.box.style.pointerEvents = "none";
    fly(v, rectOf(v.img), to, { x: -3, y: 1 }, delay, function () {
      v.thumb.classList.remove("is-active");
      v.box.remove();
      if (!cur && !next) v.thumb.focus({ preventScroll: true });
    });
    if (next) openView(next);
  }
  window.addEventListener("resize", function () {
    if (!cur || !cur.box) return;
    if (cur.tween) cur.tween.kill();
    var g = layout(cur);
    place(cur.img, g.img);
    cur.sh.x = 0; cur.sh.y = 0;
    cur.img.style.filter = shadowCss(cur.sh);
  });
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
