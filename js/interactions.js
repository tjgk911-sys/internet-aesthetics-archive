/* Internet Aesthetics Archive — scroll interactions (GSAP 3.12.5 + ScrollTrigger)
   Rules: animate transform / opacity / clip-path only; every reveal ends at the
   Figma layout and is scroll-scrubbed, so scrolling back up rewinds it frame by
   frame. Reveals are triggered by each element's own Y (top first). All
   distances are in design px and multiplied by --u, recalculated on refresh. */
(function () {
  if (!window.gsap || !window.ScrollTrigger) return;
  gsap.registerPlugin(ScrollTrigger);

  var root = document.documentElement;
  function u() { return parseFloat(getComputedStyle(root).getPropertyValue("--u")) || 1; }
  // hero height in design px (window-fitted by js/scale.js, max 1158)
  function heroH() { return parseFloat(getComputedStyle(root).getPropertyValue("--hero-h")) || 1158; }
  function $(sel, ctx) { return (ctx || document).querySelector(sel); }
  function $$(sel, ctx) { return Array.prototype.slice.call((ctx || document).querySelectorAll(sel)); }
  function node(id) { return $('[data-node="' + id + '"]'); }
  function nodes(ids) { return ids.map(node).filter(Boolean); }
  function named(name) { return $('[data-name="' + name + '"]'); }
  // Figma resting state for intro tweens (plus tween options)
  function rest(opts) { return Object.assign({ x: 0, y: 0, scale: 1, opacity: 1 }, opts); }

  // era ranges inside #timeline (design px) — from docs/implementation-plan.md §1
  var RANGES = { "1995": [0, 1150], "2000": [1150, 2200], "2005": [2200, 3450], "2010": [3450, 4460], "2020": [4460, 5776] };

  // per-era nodes (Figma node ids / layer names)
  var ERA = {
    "1995": { card: "Grunge1", radar: "Grunge2", tags: ["Grunge3", "Grunge4", "Grunge5"], glow: "G-Vector",
      title: ["11:3469"], photos: ["11:3482", "11:3480", "11:3478", "11:3484"], desc: "11:3470", hl: ["11:3467", "11:3468"],
      rings: ["11:3499", "11:3512", "11:3525", "11:3538"], poly: "11:3551" },
    "2000": { card: "Y2K1", radar: "Y2K2", tags: ["Y2K3", "Y2K4", "Y2K5"], glow: "Y-Vector",
      title: ["11:3636"], photos: ["11:3640", "11:3643", "11:3642", "11:3638"], desc: "11:3631", hl: ["11:3628", "11:3629", "11:3630"],
      rings: ["11:3571", "11:3584", "11:3597", "11:3610"], poly: "11:3623" },
    "2005": { card: "Frutiger1", radar: "Frutiger2", tags: ["Frutiger3", "Frutiger4", "Frutiger5"], glow: "F-Vector",
      title: ["11:4134"], photos: ["11:4118", "11:4130", "11:4132"], desc: "11:4123", hl: ["11:4120", "11:4121", "11:4122"],
      rings: ["11:4004", "11:4017", "11:4030", "11:4043"], poly: "11:4056" },
    "2010": { card: "Vaporwave1", radar: "Vaporwave2", tags: ["Vaporwave3", "Vaporwave4", "Vaporwave5"], glow: "V-Vector",
      title: ["11:3769"], photos: ["11:3766", "11:3765", "11:3767"], desc: "11:3758", hl: ["11:3755", "11:3756", "11:3757"],
      rings: ["11:3665", "11:3678", "11:3691", "11:3704"], poly: "11:3717" },
    "2020": { card: "Webcore1", radar: "Webcore2", tags: ["Webcore3", "Webcore4", "Webcore5"], glow: "W-Vector",
      title: ["11:3896"], photos: ["11:3906", "11:3910", "11:3908", "11:3912"], desc: "11:3901", hl: ["11:3898", "11:3899", "11:3900"],
      rings: ["11:3814", "11:3827", "11:3840", "11:3853"], poly: "11:3866" }
  };

  // invisible scroll markers for each era range (no visual change)
  var timeline = $("#timeline");
  var markers = {};
  Object.keys(RANGES).forEach(function (era) {
    var m = document.createElement("div");
    m.className = "n era-range";
    m.setAttribute("aria-hidden", "true");
    m.dataset.era = era;
    m.style.cssText = "--x:0;--y:" + RANGES[era][0] + ";--w:1920;--h:" + (RANGES[era][1] - RANGES[era][0]) +
      ";visibility:hidden;pointer-events:none;";
    timeline.appendChild(m);
    markers[era] = m;
  });

  // pentagon centre of the outer radar ring -> transform-origin of the value polygon (in %)
  function polygonOrigin(ringEl, polyEl) {
    var r = ringEl.getBoundingClientRect(), p = polyEl.getBoundingClientRect();
    var cx = r.left + r.width / 2, cy = r.top + r.height * (127.25 / 230.2); // circumradius 126.7 + 0.55 bleed
    return ((cx - p.left) / p.width * 100).toFixed(3) + "% " + ((cy - p.top) / p.height * 100).toFixed(3) + "%";
  }

  var mm = gsap.matchMedia();

  mm.add("(prefers-reduced-motion: no-preference)", function () {

    /* ① Hero -> Timeline: pin + scrub. The wide sky narrows into the timeline
       strip column (x 699–775). The strip shows the same image as the sky,
       cropped (Figma CROP a=0.0521, tx=0.474) into a 76-wide box: image left at
       x 7.56, width 1458.74 (scaleX 0.75976) and 5776 tall (scaleY 5776/4526).
       The sky image is moved to exactly that mapping so the clouds continue. */
    var STRIP = { left: 699, right: 1920 - 775, imgX: 699 - 691.44, sx: 1458.74 / 1920, sy: 5776 / 4526 };
    var hero = $("#hero");
    var sky = node("11:3454"), skyImg = sky && sky.querySelector("img"), title = node("11:3455");
    var cueText = node("39:239"), cueLine = node("39:210");
    var loops = [], cleanups = [];
    if (sky && skyImg && title) {
      /* Seam bridge: the sky image has no row that continues the strip's first
         row, so near the end of the transition a vertically mirrored copy of the
         same image (mirror line = strip row 0, same column + scale as the strip)
         fades in inside the column. Hero bottom row == strip top row -> no seam.
         It is fully transparent at scroll 0 and after reversing. */
      var bridge = skyImg.cloneNode(false);
      bridge.removeAttribute("fetchpriority");
      bridge.alt = "";
      bridge.setAttribute("aria-hidden", "true");
      bridge.className = "fill sky-bridge";
      sky.appendChild(bridge);
      gsap.set(bridge, { opacity: 0, transformOrigin: "0% 0%", scaleX: STRIP.sx, scaleY: -STRIP.sy });
      // position depends on --u and the window-fitted hero height -> redo on every refresh
      var placeBridge = function () { gsap.set(bridge, { x: STRIP.imgX * u(), y: heroH() * u() }); };
      placeBridge();
      ScrollTrigger.addEventListener("refreshInit", placeBridge);
      cleanups.push(function () { ScrollTrigger.removeEventListener("refreshInit", placeBridge); });

      // the strip's Figma glow (drop shadow 0 0 70.7 rgba(161,193,227,.67), layer
      // opacity .8) around the column while it becomes the strip
      var glowCol = document.createElement("div");
      glowCol.className = "n hero-strip-glow";
      glowCol.setAttribute("aria-hidden", "true");
      glowCol.style.cssText = "--x:699;--y:0;--w:76;--h:var(--hero-h,1158);opacity:0;pointer-events:none;" +
        "box-shadow:0 0 calc(70.7*var(--u)) rgba(161,193,227,0.536);";
      hero.insertBefore(glowCol, hero.firstChild);

      var heroTl = gsap.timeline({
        defaults: { ease: "none" },
        scrollTrigger: {
          trigger: "#hero", start: "top top",
          end: function () { return "+=" + Math.round(window.innerHeight * 0.9); },
          pin: true, scrub: 0.6, invalidateOnRefresh: true, anticipatePin: 1,
          // idle loops (title float, scroll cue) run only while the hero is in play
          onUpdate: function (self) { loops.forEach(function (l) { l.paused(self.progress === 1); }); }
        }
      })
        .to([cueText, cueLine], { opacity: 0, duration: 0.2 }, 0)
        .to(title, { y: function () { return -120 * u(); }, opacity: 0, duration: 0.4 }, 0)
        .fromTo(sky, { clipPath: "inset(0px 0px 0px 0px)" },
          { clipPath: function () { return "inset(0px " + (STRIP.right * u()) + "px 0px " + (STRIP.left * u()) + "px)"; }, ease: "power2.inOut", duration: 0.75 }, 0.15)
        .to(skyImg, { x: function () { return STRIP.imgX * u(); }, scaleX: STRIP.sx, scaleY: STRIP.sy, transformOrigin: "0% 0%", ease: "power2.inOut", duration: 0.75 }, 0.15)
        .to([bridge, glowCol], { opacity: 1, duration: 0.25, ease: "power1.inOut" }, 0.65)
        .to({}, { duration: 0.1 }); // short hold on the connected column before the pin releases

      /* Title float: slow drift on yPercent / rotation, which never touch the
         scrubbed y / opacity above (GSAP composes them in one transform). */
      // centred on the Figma position: ±4.4 design px vertically, ±0.35° tilt
      loops.push(gsap.fromTo(title, { yPercent: 1.1 }, { yPercent: -1.1, duration: 2.6, ease: "sine.inOut", yoyo: true, repeat: -1 }));
      loops.push(gsap.fromTo(title, { rotation: -0.35 }, { rotation: 0.35, duration: 3.9, ease: "sine.inOut", yoyo: true, repeat: -1 }));

      /* Scroll cue: the line draws downward toward SCROLL, holds, then drains
         out the bottom — a repeating "go down" gesture. Rest state = full line. */
      if (cueLine) {
        loops.push(gsap.timeline({ repeat: -1, repeatDelay: 0.35 })
          .fromTo(cueLine, { clipPath: "inset(0% 0% 100% 0%)" }, { clipPath: "inset(0% 0% 0% 0%)", duration: 1.1, ease: "power2.inOut" })
          .to(cueLine, { clipPath: "inset(100% 0% 0% 0%)", duration: 0.8, ease: "power2.in" }, "+=0.6"));
      }
      if (cueText) {
        loops.push(gsap.fromTo(cueText, { yPercent: 0 }, { yPercent: 8, duration: 1.25, ease: "sine.inOut", yoyo: true, repeat: -1 }));
      }
    }

    /* ② Year highlight: the era whose range crosses 55% of the viewport is active */
    var years = $$(".t.rot[data-era]");
    // fresh objects every time: GSAP writes into the vars object it receives
    function look(on) { return on ? { opacity: 1, filter: "brightness(1)" } : { opacity: 0.25, filter: "brightness(0.75)" }; }
    gsap.set(years, look(false));
    var current = null;
    function activate(era) {
      if (era === current) return;
      current = era;
      years.forEach(function (y) {
        var v = look(y.dataset.era === era);
        v.duration = 0.5; v.ease = "power2.out"; v.overwrite = true;
        gsap.to(y, v);
      });
    }
    Object.keys(markers).forEach(function (era, i) {
      ScrollTrigger.create({
        trigger: markers[era], start: "top 55%", end: "bottom 55%",
        onToggle: function (self) { if (self.isActive) activate(era); },
        onLeaveBack: i === 0 ? function () { activate(null); } : undefined
      });
    });

    /* ③④⑤ Reveals. Every element is scrubbed by its OWN position: it starts when
       its top reaches 92% of the viewport and is at its Figma state when its top
       reaches 68%. So, on the way down, elements always appear top -> bottom
       in Y order, and scrolling up plays the exact same frames backwards.
       clamp() keeps the last elements (near the page end) able to finish. */
    function reveal(targets, from, to, opts) {
      opts = opts || {};
      (Array.isArray(targets) ? targets : [targets]).forEach(function (el) {
        if (!el) return;
        var v = Object.assign({}, to, {
          ease: to.ease || "power2.out",
          immediateRender: true,
          scrollTrigger: {
            trigger: opts.anchor || el,
            start: "clamp(top " + (opts.start || 92) + "%)",
            end: "clamp(top " + (opts.end || 68) + "%)",
            scrub: 0.5, invalidateOnRefresh: true
          }
        });
        gsap.fromTo(el, Object.assign({}, from), v);
      });
    }
    function upBy(n) { return function () { return n * u(); }; }

    Object.keys(ERA).forEach(function (era) {
      var e = ERA[era];
      var card = named(e.card), radar = named(e.radar), glow = named(e.glow);
      if (!card || !radar) return;
      var tags = e.tags.map(named).filter(Boolean);
      var rings = nodes(e.rings), poly = node(e.poly);
      gsap.set(poly, { transformOrigin: polygonOrigin(rings[0], poly) });

      // ⑤ glow: soft fade by its own Y (opacity) + slow parallax drift (y)
      reveal(glow, { opacity: 0 }, { opacity: 1, ease: "power1.inOut" });
      if (glow) {
        gsap.fromTo(glow, { y: upBy(40) }, {
          y: upBy(-40), ease: "none",
          scrollTrigger: { trigger: markers[era], start: "top bottom", end: "bottom top", scrub: 1.2, invalidateOnRefresh: true }
        });
      }
      // ④ card and its content (each by its own Y)
      reveal(card, { y: upBy(50), opacity: 0 }, rest({ ease: "power3.out" }));
      reveal(nodes(e.title), { y: upBy(16), opacity: 0 }, rest());
      reveal(nodes(e.photos), { y: upBy(20), opacity: 0 }, rest());
      reveal(nodes(e.hl), { scaleX: 0, transformOrigin: "0% 50%" }, { scaleX: 1, ease: "power2.inOut" });
      reveal($$(".t", node(e.desc)), { y: upBy(8), opacity: 0 }, rest());
      // ③ radar: panel -> labels / rings (by Y) -> value polygon grows from the centre
      reveal(radar, { x: upBy(30), opacity: 0 }, rest({ ease: "power3.out" }));
      reveal($$(".t", radar), { opacity: 0 }, { opacity: 1, ease: "power1.out" });
      reveal(rings, { opacity: 0 }, { opacity: 1, ease: "power1.out" });
      // (anchor = outer ring: the polygon itself starts at scale 0, so its own box is not its Y)
      reveal(poly, { scale: 0, opacity: 0 }, { scale: 1, opacity: 1, ease: "power3.out" }, { anchor: rings[0] });
      // tags
      reveal(tags, { y: upBy(-12), scale: 0.92, opacity: 0 }, rest({ ease: "back.out(1.4)" }));
    });

    /* ④ History column: photo, label bar, label, body — each by its own Y */
    $$('[data-name^="img"][data-era]').filter(function (el) { return /^img\d$/.test(el.dataset.name); }).forEach(function (photo) {
      var cap = named(photo.dataset.name + "-1");
      reveal(photo, { y: upBy(30), opacity: 0 }, rest({ ease: "power3.out" }));
      if (!cap) return;
      var bar = $("img.s", cap), label = $(".n.g .t", cap), body = $(":scope > .t", cap);
      reveal(bar, { clipPath: "inset(0% 100% 0% 0%)" }, { clipPath: "inset(0% 0% 0% 0%)", ease: "power2.inOut" });
      reveal(label, { opacity: 0 }, { opacity: 1 });
      reveal(body, { y: upBy(14), opacity: 0 }, rest());
    });

    return function () { activate(null); current = null; loops = []; cleanups.forEach(function (f) { f(); }); };
  });

  // layout depends on fonts / --u; refresh once everything is ready
  window.addEventListener("load", function () { ScrollTrigger.refresh(); });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { ScrollTrigger.refresh(); });
})();
