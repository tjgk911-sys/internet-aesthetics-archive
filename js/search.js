/* Internet Aesthetics Archive — Search view (Figma Desktop - 6, 54:46).
   Opened by the Desktop - 7 Search button, closed by the back button / Esc /
   browser back (history entry "#search").

   The "+" on the monitor (or a click / drop on the screen) takes an image. It is
   composited into the CRT glass (power-on effect), sent to Google Gemini, and
   while Gemini thinks the tube shows a scan band + "ANALYZING", the radar
   polygon breathes and the result box shows animated dots. Gemini returns five
   0–100 scores (the timeline's radar axes) and the closest of the five site
   aesthetics; the polygon then settles on the scores and the box names the
   style with a one-line reason.

   Reference values = the site's own radar charts (Figma Desktop - 4 polygons
   11:3551 / 11:3623 / 11:4056 / 11:3717 / 11:3866): every vertex sits on one of
   the 4 rings (radius .324 / .556 / .772 / 1 of the outer ring), i.e. levels
   1–4 -> 25 / 50 / 75 / 100. Gemini gets them as context; they are also the
   fallback when its style answer is missing.

   API key: window.GEMINI_API_KEY from js/gemini-config.js (not committed). */
(function () {
  var root = document.documentElement;
  var view = document.getElementById("search-view");
  if (!view) return;
  function $(s, c) { return (c || view).querySelector(s); }
  var stage = $(".s6-stage"), screen = $(".s6-screen"), tube = $(".s6-tube"), shot = $(".s6-shot");
  var plus = $(".s6-plus"), file = $("#s6-file"), msg = $(".s6-msg"), poly = $(".s6-poly"), back = $(".s6-back");
  var resultBox = $(".s6-result"), radar = $(".s6-radar");
  var openBtn = document.querySelector(".outro-search");
  var reduce = window.matchMedia ? window.matchMedia("(prefers-reduced-motion: reduce)") : { matches: false };
  var G = window.gsap;
  function U() { return parseFloat(getComputedStyle(root).getPropertyValue("--u")) || 1; }
  function anim() { return G && !reduce.matches; }

  /* ---- data ------------------------------------------------------------- */
  var AXES = ["gloss", "irregular", "nostalgia", "nature", "depth"]; // clockwise from the top (Figma label order)
  var AXIS_KO = { gloss: "광택·질감 효과", depth: "입체감", irregular: "불규칙성", nostalgia: "노스텔지어 요소", nature: "자연 이미지" };
  var STYLES = {
    grunge:    { name: "Grunge Web",    color: "#261506", ref: { gloss: 100, depth: 50,  irregular: 100, nostalgia: 75,  nature: 0 },
                 about: "1990년대 후반, 거친 흑백 콜라주·스캔/복사 질감·깨진 타이포그래피·DIY 편집" },
    y2k:       { name: "Y2K Futurism",  color: "#5d6270", ref: { gloss: 100, depth: 100, irregular: 50,  nostalgia: 50,  nature: 50 },
                 about: "2000년 전후, 크롬·은색 금속·유선형·하이테크 기기와 미래적 인터페이스" },
    frutiger:  { name: "Frutiger Aero", color: "#169adf", ref: { gloss: 100, depth: 75,  irregular: 25,  nostalgia: 25,  nature: 100 },
                 about: "2000년대 중반, 맑은 파랑·초록, 물방울·유리 광택, 자연과 기술의 낙관적 조화" },
    vaporwave: { name: "Vaporwave",     color: "#e04fc0", ref: { gloss: 75,  depth: 75,  irregular: 75,  nostalgia: 100, nature: 0 },
                 about: "2010년대, 핑크·청록 네온, 고전 조각상·야자수·격자 바닥, 레트로 디지털 향수" },
    webcore:   { name: "Webcore",       color: "#050895", ref: { gloss: 75,  depth: 25,  irregular: 100, nostalgia: 100, nature: 0 },
                 about: "초기 개인 홈페이지, 픽셀 아이콘·팝업 창·버튼이 빽빽한 직접 꾸민 웹 화면" }
  };
  // raced in this order (see analyze): first valid answer wins
  var MODELS = ["gemini-3.8-flash", "gemini-3.5-flash-lite", "gemini-flash-lite-latest", "gemini-3.1-flash-lite"];

  /* ---- radar ------------------------------------------------------------ */
  // Figma 102:21: outer ring vertices (1592.25,199.35) … -> centre / radius
  var C = { x: 1592.25, y: 350.34 }, R = 150.99;
  var ANG = { gloss: -90, irregular: -18, nostalgia: 54, nature: 126, depth: 198 };
  var LEVEL_R = [0, 0.3241, 0.5555, 0.7716, 1]; // ring radii of 102:66 / 53 / 40 / 27
  function radius(v) { // 0–100 -> ring scale (piecewise, so 25/50/75/100 land on the rings)
    v = Math.max(0, Math.min(100, v)) / 25;
    var i = Math.min(3, Math.floor(v));
    return LEVEL_R[i] + (LEVEL_R[i + 1] - LEVEL_R[i]) * (v - i);
  }
  var cur = { gloss: 0, irregular: 0, nostalgia: 0, nature: 0, depth: 0 };
  function draw() {
    poly.setAttribute("points", AXES.map(function (k) {
      var a = ANG[k] * Math.PI / 180, r = radius(cur[k]) * R;
      return (C.x + r * Math.cos(a)).toFixed(2) + "," + (C.y + r * Math.sin(a)).toFixed(2);
    }).join(" "));
  }
  draw();
  var breath = null, breathTimer = 0;
  function breathe() { // loading: the polygon drifts through random shapes
    if (!anim() || !view.classList.contains("is-busy")) return;
    var t = {};
    AXES.forEach(function (k) { t[k] = 18 + Math.random() * 62; });
    breath = G.to(cur, Object.assign({ duration: 0.75, ease: "sine.inOut", onUpdate: draw, onComplete: breathe }, t));
    G.to(poly, { opacity: 0.55, duration: 0.4, overwrite: "auto" });
  }
  function settle(scores) {
    clearTimeout(breathTimer);
    if (breath) { breath.kill(); breath = null; }
    if (!anim()) { AXES.forEach(function (k) { cur[k] = scores[k]; }); draw(); poly.style.opacity = 1; return; }
    G.to(cur, Object.assign({ duration: 1.1, ease: "power3.out", onUpdate: draw }, scores));
    G.to(poly, { opacity: 1, duration: 0.5, overwrite: "auto" });
  }
  function collapse() {
    clearTimeout(breathTimer);
    if (breath) { breath.kill(); breath = null; }
    var z = { gloss: 0, irregular: 0, nostalgia: 0, nature: 0, depth: 0 };
    if (!anim()) { Object.assign(cur, z); draw(); poly.style.opacity = 0; return; }
    G.to(cur, Object.assign({ duration: 0.5, ease: "power2.inOut", onUpdate: draw }, z));
    G.to(poly, { opacity: 0, duration: 0.5, overwrite: "auto" });
  }

  /* ---- result box ------------------------------------------------------- */
  function say(html, label) {
    var set = function () { msg.innerHTML = html; };
    if (label) radar.setAttribute("aria-label", label);
    if (!anim()) { set(); return; }
    G.to(msg, { opacity: 0, y: -6 * U(), duration: 0.18, ease: "power1.in", overwrite: true, onComplete: function () {
      set();
      G.fromTo(msg, { opacity: 0, y: 8 * U() }, { opacity: 1, y: 0, duration: 0.42, ease: "power2.out" });
    } });
  }
  var INTRO = msg.innerHTML;
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }

  /* ---- open / close ----------------------------------------------------- */
  function fit() {
    var u = U(), H = 1158 * u, s = Math.min(1, window.innerHeight / H);
    var ty = Math.max(0, (window.innerHeight - H) / 2);
    stage.style.transform = "translateY(" + ty + "px) scale(" + s + ")";
  }
  window.addEventListener("resize", function () { if (!view.hidden) fit(); });

  var isOpen = false, lastFocus = null, tl = null;
  function parts() { return { comp: $(".s6-computer"), boxes: view.querySelectorAll(".s6-box, .s6-radar"), side: [back] }; }
  function doOpen(push) {
    if (isOpen) return;
    isOpen = true;
    lastFocus = document.activeElement;
    view.hidden = false;
    fit();
    if (push) history.pushState({ s6: 1 }, "", "#search");
    if (tl) tl.kill();
    if (anim()) {
      var p = parts(), u = U();
      tl = G.timeline()
        .fromTo(view, { opacity: 0 }, { opacity: 1, duration: 0.45, ease: "power1.out" }, 0)
        .fromTo(p.comp, { y: 70 * u, opacity: 0 }, { y: 0, opacity: 1, duration: 0.8, ease: "power3.out" }, 0.08)
        .fromTo(resultBox, { x: -36 * u, opacity: 0 }, { x: 0, opacity: 1, duration: 0.6, ease: "power3.out" }, 0.3)
        .fromTo([view.querySelector('[data-node="102:81"]'), radar], { x: 36 * u, opacity: 0 }, { x: 0, opacity: 1, duration: 0.6, ease: "power3.out" }, 0.34)
        .fromTo(back, { x: -14 * u, opacity: 0 }, { x: 0, opacity: 1, duration: 0.45, ease: "power2.out" }, 0.4)
        .fromTo(plus, { scale: 0 }, { scale: 1, duration: 0.5, ease: "back.out(2)", clearProps: "transform" }, 0.62);
    }
    back.focus({ preventScroll: true });
  }
  function doClose() {
    if (!isOpen) return;
    isOpen = false;
    if (tl) tl.kill();
    var done = function () {
      view.hidden = true;
      view.style.opacity = "";
      var f = lastFocus && document.contains(lastFocus) ? lastFocus : openBtn;
      if (f) f.focus({ preventScroll: true });
    };
    if (!anim()) { done(); return; }
    var p = parts(), u = U();
    tl = G.timeline({ onComplete: done })
      .to([resultBox, view.querySelector('[data-node="102:81"]'), radar, back], { opacity: 0, duration: 0.25, ease: "power1.in" }, 0)
      .to(p.comp, { y: 50 * u, opacity: 0, duration: 0.4, ease: "power2.in" }, 0.05)
      .to(view, { opacity: 0, duration: 0.35, ease: "power1.inOut" }, 0.2);
  }
  function goBack() {
    if (history.state && history.state.s6) history.back(); // popstate closes it
    else doClose();
  }
  window.addEventListener("popstate", function (e) {
    var want = !!(e.state && e.state.s6);
    if (want && !isOpen) doOpen(false);
    else if (!want && isOpen) doClose();
  });
  if (location.hash === "#search") history.replaceState(null, "", location.pathname + location.search);
  if (openBtn) openBtn.addEventListener("click", function () { doOpen(true); });
  back.addEventListener("click", goBack);

  // page scroll is held while the view is open; Esc = back; Tab stays inside
  function hold(e) {
    if (!isOpen) return;
    if (e.type === "keydown") {
      if (e.key === "Escape") { e.preventDefault(); goBack(); return; }
      if (e.key === "Tab") {
        var f = [back, plus], i = f.indexOf(document.activeElement);
        e.preventDefault();
        f[(i + (e.shiftKey ? f.length - 1 : 1)) % f.length].focus();
        return;
      }
      if (["ArrowUp", "ArrowDown", "PageUp", "PageDown", "Home", "End", " "].indexOf(e.key) < 0) return;
      if (e.key === " " && (e.target === plus || e.target === back)) return; // Space activates the buttons
    }
    e.preventDefault();
  }
  ["wheel", "touchmove", "keydown"].forEach(function (ev) { window.addEventListener(ev, hold, { passive: false }); });

  /* ---- image in ---------------------------------------------------------- */
  var busy = false, shotURL = null, runId = 0;
  function pick() { if (!busy) { file.value = ""; file.click(); } }
  plus.addEventListener("click", pick);
  screen.addEventListener("click", pick);
  file.addEventListener("change", function () { if (file.files && file.files[0]) handle(file.files[0]); });
  ["dragenter", "dragover"].forEach(function (ev) {
    screen.addEventListener(ev, function (e) { e.preventDefault(); if (!busy) screen.classList.add("is-drop"); });
  });
  ["dragleave", "drop"].forEach(function (ev) {
    screen.addEventListener(ev, function (e) { e.preventDefault(); screen.classList.remove("is-drop"); });
  });
  screen.addEventListener("drop", function (e) {
    var f = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0];
    if (f) handle(f);
  });
  // also accept a drop anywhere on the view (not just the screen)
  view.addEventListener("dragover", function (e) { e.preventDefault(); });
  view.addEventListener("drop", function (e) { e.preventDefault(); var f = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0]; if (f && e.target !== screen && !screen.contains(e.target)) handle(f); });

  function loadImage(f) {
    return new Promise(function (res, rej) {
      var url = URL.createObjectURL(f), im = new Image();
      im.onload = function () { res({ img: im, url: url }); };
      im.onerror = function () { URL.revokeObjectURL(url); rej(new Error("decode")); };
      im.src = url;
    });
  }
  // smaller JPEG for the request (max 1024 px side)
  function encode(im) {
    var s = Math.min(1, 1024 / Math.max(im.naturalWidth, im.naturalHeight));
    var c = document.createElement("canvas");
    c.width = Math.max(1, Math.round(im.naturalWidth * s));
    c.height = Math.max(1, Math.round(im.naturalHeight * s));
    var x = c.getContext("2d");
    x.fillStyle = "#ffffff"; x.fillRect(0, 0, c.width, c.height); // transparent PNGs -> white
    x.drawImage(im, 0, 0, c.width, c.height);
    return c.toDataURL("image/jpeg", 0.88).split(",")[1];
  }
  function powerOn() { // CRT: a bright line opens into the picture
    view.classList.add("has-image");
    if (!anim()) { tube.style.opacity = 1; return; }
    G.timeline()
      .set(tube, { opacity: 1, scaleX: 0.7, scaleY: 0.012, filter: "brightness(3.2)" })
      .to(tube, { scaleX: 1, duration: 0.18, ease: "power2.out" })
      .to(tube, { scaleY: 1, duration: 0.42, ease: "power3.out" }, 0.1)
      .to(tube, { filter: "brightness(1)", duration: 0.5, ease: "power2.out", clearProps: "filter" }, 0.18);
  }
  function powerOff() {
    if (!anim() || !view.classList.contains("has-image")) return Promise.resolve();
    return new Promise(function (res) {
      G.timeline({ onComplete: res })
        .to(tube, { scaleY: 0.012, filter: "brightness(2.6)", duration: 0.2, ease: "power2.in" })
        .to(tube, { scaleX: 0, opacity: 0, duration: 0.14, ease: "power1.in" });
    });
  }

  async function handle(f) {
    if (busy) return;
    if (!/^image\//.test(f.type || "")) { say("이미지 파일(JPG, PNG, GIF, WebP)만 올릴 수 있어요."); return; }
    busy = true;
    var id = ++runId, loaded;
    try { loaded = await loadImage(f); }
    catch (e) { busy = false; say("이미지를 열 수 없어요. 다른 파일로 시도해 주세요."); return; }
    await powerOff();
    if (shotURL) URL.revokeObjectURL(shotURL);
    shotURL = loaded.url;
    shot.src = loaded.url;
    shot.alt = "올린 이미지: " + (f.name || "");
    powerOn();
    view.classList.add("is-busy");
    say('이미지를 분석하고 있어요<span class="s6-dots"><i>.</i><i>.</i><i>.</i></span>');
    collapse();
    breathTimer = setTimeout(breathe, 350);
    var data = encode(loaded.img);
    try {
      var r = await analyze(data);
      if (id !== runId) return;
      var st = STYLES[r.style];
      settle(r.scores);
      say('해당 이미지는 “<b style="color:' + st.color + '">' + esc(st.name) + '</b> 스타일”에 가까워요.' +
          (r.reason ? '<span class="s6-reason">' + esc(r.reason) + "</span>" : ""),
          "방사형 그래프: " + AXES.map(function (k) { return AXIS_KO[k] + " " + r.scores[k]; }).join(", "));
    } catch (err) {
      if (id !== runId) return;
      collapse();
      say(err && err.code === "nokey" ? "Gemini API 키가 설정되지 않았어요. (js/gemini-config.js)"
        : err && err.code === "auth" ? "Gemini API 키를 확인해 주세요. (요청이 거부되었어요)"
        : "지금은 분석이 어려워요. 잠시 후 다시 시도해 주세요.");
      if (window.console) console.warn("[search] Gemini:", err);
    } finally {
      if (id === runId) { view.classList.remove("is-busy"); busy = false; }
    }
  }

  /* ---- Gemini ------------------------------------------------------------ */
  function prompt() {
    return [
      "당신은 인터넷 미학(Internet Aesthetics) 아카이브의 큐레이터입니다. 첨부한 이미지를 보고 아래 5개 축을 0–100 정수로 평가하세요.",
      "- gloss (광택·질감 효과): 크롬·유리·광택 반사, 또는 종이·노이즈·스크래치 같은 표면 질감 효과가 두드러지는 정도",
      "- depth (입체감): 3D 렌더링, 음영, 원근으로 생기는 입체감",
      "- irregular (불규칙성): 콜라주, 겹침, 비정형·과밀한 배치처럼 규칙에서 벗어난 정도",
      "- nostalgia (노스텔지어 요소): 옛 컴퓨터·초기 웹·레트로 매체 등 과거를 떠올리게 하는 요소",
      "- nature (자연 이미지): 물·하늘·식물·동물 등 자연 요소",
      "그리고 다음 5개 미학 중 가장 가까운 하나를 고르세요. 괄호는 이 사이트의 기준값(gloss/depth/irregular/nostalgia/nature)입니다.",
      Object.keys(STYLES).map(function (k) {
        var s = STYLES[k], r = s.ref;
        return k + " = " + s.name + ": " + s.about + " (" + [r.gloss, r.depth, r.irregular, r.nostalgia, r.nature].join("/") + ")";
      }).join("\n"),
      "reason에는 왜 그 스타일에 가까운지 이미지에서 보이는 구체적인 특징을 들어 한국어 한 문장(45자 이내, 마침표로 끝)으로 쓰세요."
    ].join("\n");
  }
  var SCHEMA = {
    type: "OBJECT",
    properties: {
      scores: { type: "OBJECT", properties: { gloss: { type: "INTEGER" }, depth: { type: "INTEGER" }, irregular: { type: "INTEGER" }, nostalgia: { type: "INTEGER" }, nature: { type: "INTEGER" } },
                required: ["gloss", "depth", "irregular", "nostalgia", "nature"] },
      style: { type: "STRING", enum: Object.keys(STYLES) },
      reason: { type: "STRING" }
    },
    required: ["scores", "style", "reason"]
  };
  function nearest(sc) {
    var best = null, bd = Infinity;
    Object.keys(STYLES).forEach(function (k) {
      var d = 0, r = STYLES[k].ref;
      AXES.forEach(function (a) { d += Math.pow(sc[a] - r[a], 2); });
      if (d < bd) { bd = d; best = k; }
    });
    return best;
  }
  function clean(o) {
    var sc = {};
    AXES.forEach(function (k) { var v = Math.round(Number(o && o.scores && o.scores[k])); sc[k] = isFinite(v) ? Math.max(0, Math.min(100, v)) : 0; });
    var style = o && STYLES[o.style] ? o.style : nearest(sc);
    var reason = o && typeof o.reason === "string" ? o.reason.trim().slice(0, 160) : "";
    return { scores: sc, style: style, reason: reason };
  }
  /* Gemini is often overloaded (503) or a request just hangs, so the models
     race: the first starts at once; when it fails, or has not answered after
     STAGGER ms, the next one starts as well. First valid answer wins, the
     others are aborted. Each request has a hard timeout. */
  var STAGGER = 6000, HARD = 30000;
  function call(model, key, body, ctl) {
    return fetch("https://generativelanguage.googleapis.com/v1beta/models/" + model + ":generateContent", {
      method: "POST", headers: { "Content-Type": "application/json", "x-goog-api-key": key }, body: body, signal: ctl.signal
    }).then(function (r) {
      if (r.ok) return r.json().then(function (j) {
        var c = j && j.candidates && j.candidates[0], ps = c && c.content && c.content.parts;
        var txt = ps ? ps.map(function (p) { return p.text || ""; }).join("") : "";
        if (!txt) throw { code: "empty", model: model };
        return clean(JSON.parse(txt));
      });
      if (r.status === 401 || r.status === 403) throw { code: "auth" };
      return r.text().then(function (t) {
        if (r.status === 400 && /API key|API_KEY/i.test(t)) throw { code: "auth" };
        throw { code: r.status, model: model };
      });
    });
  }
  function analyze(b64) {
    return new Promise(function (resolve, reject) {
      var key = window.GEMINI_API_KEY;
      if (!key) { reject({ code: "nokey" }); return; }
      var body = JSON.stringify({
        contents: [{ role: "user", parts: [{ inline_data: { mime_type: "image/jpeg", data: b64 } }, { text: prompt() }] }],
        generationConfig: { temperature: 0.2, responseMimeType: "application/json", responseSchema: SCHEMA }
      });
      var idx = 0, live = 0, done = false, last = null, ctls = [], stagger = null;
      function finish(ok, v) {
        if (done) return;
        done = true;
        clearTimeout(stagger);
        ctls.forEach(function (c) { c.abort(); });
        if (ok) resolve(v); else reject(v);
      }
      function next() {
        if (done) return;
        clearTimeout(stagger);
        if (idx >= MODELS.length) { if (!live) finish(false, last || { code: "busy" }); return; }
        var model = MODELS[idx++], ctl = new AbortController(), hard = setTimeout(function () { ctl.abort(); }, HARD);
        ctls.push(ctl);
        live++;
        stagger = setTimeout(next, STAGGER);
        call(model, key, body, ctl).then(function (v) { clearTimeout(hard); finish(true, v); }, function (err) {
          clearTimeout(hard);
          live--;
          if (done) return;
          if (err && err.code === "auth") { finish(false, err); return; }
          last = err && err.name === "AbortError" ? { code: "timeout", model: model } : err;
          next();
        });
      }
      next();
    });
  }
})();
