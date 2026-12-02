/* =====================================================================
   extras.js — campfire, constellation sky, spider-sense (hidden little
   spiders + webs on long press), map, trivia and the "why the 4th?" stop.
   None of this blocks the way to the summit.
   ===================================================================== */

const Extras = (() => {

  /* ======================= CAMPFIRE ======================= */
  function campfire() {
    const el = U.$("#campfire");
    if (!el) return;
    const reasons = U.list(CAMPFIRE_REASONS);
    el.innerHTML = `
      <p class="stop-kicker">Descanso a mitad del camino</p>
      <h3 class="stop-title">La fogata</h3>
      <p class="stop-sub">Cosas que me gustan de ti, en forma de chispas.</p>
      <div class="fire-wrap">
        <div class="sparks-layer" aria-hidden="true"></div>
        <button class="fire" type="button" aria-label="Tocar el fuego: sale una chispa con algo que me gusta de ti">
          <span class="fire-glow"></span>
          <span class="flame f1"></span><span class="flame f2"></span><span class="flame f3"></span><span class="flame f4"></span>
          <svg class="logs" viewBox="0 0 120 40" aria-hidden="true">
            <rect x="8" y="14" width="104" height="14" rx="7" fill="#6b3f26" transform="rotate(-10 60 21)"/>
            <rect x="8" y="14" width="104" height="14" rx="7" fill="#844d2e" transform="rotate(10 60 21)"/>
            <circle cx="14" cy="30" r="5" fill="#c98a5a"/><circle cx="106" cy="30" r="5" fill="#c98a5a"/>
          </svg>
          <span class="stones" aria-hidden="true"></span>
        </button>
      </div>
      <p class="fire-hint">Toca el fuego 🔥</p>
      <p class="fire-count" aria-live="polite"><span id="fire-n">0</span> / ${reasons.length} chispas</p>
      <ul class="fire-caught" id="fire-caught" aria-label="Chispas atrapadas"></ul>`;

    let idx = 0;
    const layer = el.querySelector(".sparks-layer");
    const caught = el.querySelector("#fire-caught");
    const seen = new Set();
    el.querySelector(".fire").addEventListener("click", () => {
      const text = reasons[idx % reasons.length];
      const k = idx % reasons.length;
      idx++;
      Sfx.spark();
      // loose little sparks
      for (let s = 0; s < 6; s++) {
        const sp = document.createElement("span");
        sp.className = "ember";
        sp.style.setProperty("--dx", `${(Math.random() - 0.5) * 120}px`);
        sp.style.setProperty("--dur", `${0.9 + Math.random() * 0.8}s`);
        layer.appendChild(sp);
        setTimeout(() => sp.remove(), 1800);
      }
      // the spark that turns into a phrase
      layer.querySelectorAll(".spark-phrase").forEach((old) => old.classList.add("leaving"));
      const ph = document.createElement("span");
      ph.className = "spark-phrase";
      ph.textContent = text;
      ph.style.setProperty("--dx", `${(Math.random() - 0.5) * 40}px`);
      layer.appendChild(ph);
      setTimeout(() => ph.remove(), 6000);
      if (!seen.has(k)) {
        seen.add(k);
        el.querySelector("#fire-n").textContent = seen.size;
        const li = document.createElement("li");
        li.textContent = text;
        caught.appendChild(li);
        if (seen.size === reasons.length) setTimeout(() => U.toast("Atrapaste todas las chispas. Y aún me quedo corto 🔥", "💜"), 1200);
      }
    });
  }

  /* ======================= CONSTELLATION ======================= */
  function heartPoints(n) {
    const pts = [];
    for (let k = 0; k < n; k++) {
      const t = (k / n) * Math.PI * 2;
      const x = 16 * Math.pow(Math.sin(t), 3);
      const y = 13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t);
      pts.push([50 + (x / 17) * 40, 12 + ((12.5 - y) / 30) * 76]);
    }
    return pts;
  }

  /* "LK + KJ": if the inner letters match, render each letter on its own so they can merge */
  function initialsHtml(raw, caption) {
    const m = String(raw).match(/^\s*(\S)(\S)\s*\+\s*(\S)(\S)\s*$/u);
    const cap = U.has(caption) ? `<p class="sky-caption">${U.esc(caption)}</p>` : "";
    if (!m || m[2].toLowerCase() !== m[3].toLowerCase()) {
      return `<p class="sky-initials" aria-hidden="true">${U.esc(raw)}</p>${cap}`;
    }
    const [, a, k1, k2, b] = m.map(U.esc);
    return `<p class="sky-initials merge" aria-label="${a}${k1}${b}">
        <span class="ini ini-a">${a}</span><span class="ini ini-k1">${k1}</span><span class="ini ini-plus">+</span><span class="ini ini-k2">${k2}</span><span class="ini ini-b">${b}</span>
      </p>${cap}`;
  }

  /* Slide each half so both shared letters meet in the middle (measured, so any font works) */
  function measureMerge(box) {
    const p = box.querySelector(".sky-initials.merge");
    if (!p) return;
    p.querySelectorAll(".ini").forEach((s) => s.style.removeProperty("--dx"));
    const cx = (sel) => { const r = p.querySelector(sel).getBoundingClientRect(); return r.left + r.width / 2; };
    const c1 = cx(".ini-k1"), c2 = cx(".ini-k2"), mid = (c1 + c2) / 2;
    ["a", "k1"].forEach((k) => p.querySelector(`.ini-${k}`).style.setProperty("--dx", `${mid - c1}px`));
    ["k2", "b"].forEach((k) => p.querySelector(`.ini-${k}`).style.setProperty("--dx", `${mid - c2}px`));
  }

  function constellation() {
    const el = U.$("#constellation");
    if (!el) return;
    const mem = U.list(CONSTELLATION);
    const pts = heartPoints(mem.length);
    let touched = new Set(Store.get("stars", []).filter((i) => i < mem.length));

    let bg = "";
    for (let k = 0; k < 40; k++) {
      bg += `<span class="bg-star" style="left:${Math.random() * 100}%;top:${Math.random() * 100}%;--d:${(Math.random() * 4).toFixed(2)}s;--s:${(1 + Math.random() * 2).toFixed(1)}px"></span>`;
    }
    const curve = heartPoints(96);
    const poly = curve.concat([curve[0]]).map((p) => p.map((v) => v.toFixed(2)).join(",")).join(" ");
    el.innerHTML = `
      <p class="stop-kicker">Antes de la cumbre</p>
      <h3 class="stop-title">Cielo de constelaciones</h3>
      <p class="stop-sub">Cada estrella guarda un recuerdo. Tócalas todas.</p>
      <div class="sky-box" id="sky-box">
        <div class="sky-bg" aria-hidden="true">${bg}</div>
        <svg class="sky-lines" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
          <polyline id="heart-line" points="${poly}" pathLength="100"/>
        </svg>
        ${pts.map((p, i) => `<button class="star ${touched.has(i) ? "lit" : ""}" type="button" style="left:${p[0]}%;top:${p[1]}%;--d:${(i * 0.37).toFixed(2)}s" data-i="${i}" aria-label="Estrella ${i + 1}: ${U.esc(mem[i].title)}"><span></span></button>`).join("")}
        ${U.has(CONFIG.initials) ? initialsHtml(CONFIG.initials, CONFIG.initialsCaption) : ""}
      </div>
      <p class="sky-count" aria-live="polite"><span id="sky-n">${touched.size}</span> / ${mem.length} recuerdos</p>
      <div class="memory-card" id="memory-card" aria-live="polite" hidden></div>
      <div class="sky-done" id="sky-done" hidden>
        <p>Mira lo que formaron todos nuestros recuerdos.</p>
        <button class="btn btn-primary" type="button" id="btn-to-summit">Seguir a la cumbre ⛰️</button>
      </div>`;

    const card = el.querySelector("#memory-card");
    function finish(animate) {
      const box = el.querySelector("#sky-box");
      measureMerge(box);
      box.classList.add("complete", animate ? "animate" : "instant");
      // Re-measure once the handwriting font is ready and on resize
      if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => measureMerge(box));
      window.addEventListener("resize", () => measureMerge(box));
      el.querySelector("#sky-done").hidden = false;
      setTimeout(() => Route.layout(), 50);
    }
    U.$$(".star", el).forEach((b) => b.addEventListener("click", () => {
      const i = Number(b.dataset.i);
      U.$$(".star", el).forEach((s) => s.classList.remove("current"));
      b.classList.add("lit", "current");
      Sfx.star();
      card.hidden = false;
      card.innerHTML = `<h4>${U.esc(mem[i].title)}</h4><p>${U.esc(mem[i].text)}</p>`;
      card.classList.remove("pop"); void card.offsetWidth; card.classList.add("pop");
      const was = touched.size;
      touched.add(i);
      Store.set("stars", Array.from(touched));
      el.querySelector("#sky-n").textContent = touched.size;
      if (touched.size === mem.length && was < mem.length) { Sfx.win(); finish(true); }
      Route.layout();
    }));
    el.querySelector("#btn-to-summit").addEventListener("click", () => U.scrollTo(U.$("#four") ? "#four" : "#summit"));
    if (touched.size === mem.length && mem.length) finish(false);
  }

  /* ======================= SPIDER-SENSE ======================= */
  const spiderMsgs = () => U.list(SPIDER_NOTES).slice(0, 5);
  const found = () => Store.get("spiders", []).filter((i) => i < spiderMsgs().length);

  function spiders() {
    const msgs = spiderMsgs();
    if (!msgs.length) return;
    const camps = U.$$("#stops .camp");
    // Hiding spots (the first ones that exist are used)
    const spots = [
      { el: U.$(".hero"), style: "top:16%;right:9%" },
      { el: camps[1] || camps[0], style: "bottom:-6px;left:14px" },
      { el: U.$("#campfire"), style: "bottom:10px;left:10px" },
      { el: camps[camps.length - 1], style: "top:38%;right:-4px" },
      { el: U.$("#trails"), style: "top:14px;right:7%" },
      { el: U.$(".route-title-wrap"), style: "top:10px;left:6%" },
      { el: U.$("#footer"), style: "top:4px;left:12%" },
    ].filter((s) => s.el && !s.el.hidden);
    const used = new Set();
    const chosen = [];
    for (const s of spots) {
      if (chosen.length >= msgs.length) break;
      if (used.has(s.el)) continue;
      used.add(s.el); chosen.push(s);
    }
    const f = new Set(found());
    chosen.forEach((s, i) => {
      s.el.classList.add("has-spider");
      const b = document.createElement("button");
      b.type = "button";
      b.className = "spider-egg" + (f.has(i) ? " found" : "");
      b.setAttribute("style", s.style);
      b.setAttribute("aria-label", f.has(i) ? "Arañita encontrada" : "Algo pequeño se mueve aquí");
      b.innerHTML = `<span class="spider-thread"></span><svg class="spider-svg" viewBox="0 0 40 40"><use href="#i-spider"/></svg><span class="spider-bubble" role="status"></span>`;
      s.el.appendChild(b);
      b.addEventListener("click", (e) => {
        e.stopPropagation();
        const bubble = b.querySelector(".spider-bubble");
        bubble.textContent = msgs[i];
        b.classList.add("dropped");
        Sfx.pop();
        clearTimeout(b._t);
        b._t = setTimeout(() => b.classList.remove("dropped"), 5200);
        const list = new Set(found());
        if (!list.has(i)) {
          list.add(i);
          Store.set("spiders", Array.from(list));
          b.classList.add("found");
          b.setAttribute("aria-label", "Arañita encontrada");
          Bus.emit("spiders", list.size);
          if (list.size === msgs.length) {
            setTimeout(() => {
              Sfx.win();
              Modal.message("🕷️", "¡Sentido arácnido activado!", CONFIG.spiderSecretMessage || "Encontraste todas las arañitas.");
            }, 1400);
          } else {
            U.toast(`Arañitas encontradas: ${list.size}/${msgs.length}`, "🕷️");
          }
        }
      });
    });
    spiderCount = chosen.length;
  }
  let spiderCount = 0;

  function spiderInfo() {
    const total = spiderCount, n = found().length;
    if (n >= total && total) Modal.message("🕷️", "Mensaje secreto", CONFIG.spiderSecretMessage || "");
    else Modal.message("🕷️", `Arañitas: ${n}/${total}`, "Hay arañitas escondidas por toda la página. Son chiquitas y les gustan las esquinas. Tip: si mantienes presionado el fondo, sale una telaraña.");
  }

  /* Spider web on long press of the background */
  function webs() {
    const layer = U.$("#web-layer");
    const NOPE = "button, a, input, label, select, textarea, summary, details, iframe, img, video, .camp, .panel, .overlay, .leaflet-container, .sky-box, .fire-wrap, .summit-content, .memory-card, .toast";
    let timer = null, x0 = 0, y0 = 0, fired = 0;
    document.addEventListener("pointerdown", (e) => {
      if (e.button !== 0 || Modal.isOpen() || e.target.closest(NOPE)) return;
      x0 = e.clientX; y0 = e.clientY;
      clearTimeout(timer);
      timer = setTimeout(() => {
        fired = Date.now();
        const s = 110 + Math.random() * 60;
        const w = document.createElement("div");
        w.className = "web-shot";
        w.style.cssText = `left:${x0 - s / 2}px;top:${y0 - s / 2}px;width:${s}px;height:${s}px;--r:${Math.round(Math.random() * 60 - 30)}deg`;
        w.innerHTML = `<svg viewBox="0 0 100 100"><use href="#i-web"/></svg>`;
        layer.appendChild(w);
        try { navigator.vibrate && navigator.vibrate(12); } catch (err) { /* ok */ }
        Sfx.pop();
        setTimeout(() => w.remove(), 2000);
      }, 480);
    });
    const cancel = (e) => {
      if (!timer) return;
      if (e.type === "pointermove" && Math.hypot(e.clientX - x0, e.clientY - y0) < 12) return;
      clearTimeout(timer); timer = null;
    };
    ["pointerup", "pointercancel", "pointermove"].forEach((t) => document.addEventListener(t, cancel, { passive: true }));
    window.addEventListener("scroll", () => { clearTimeout(timer); timer = null; }, { passive: true });
    document.addEventListener("contextmenu", (e) => { if (Date.now() - fired < 800) e.preventDefault(); });
  }

  /* ======================= MAP ======================= */
  const LEAFLET_CSS = "https://unpkg.com/leaflet@1.9.4/dist/leaflet.css";
  const LEAFLET_JS = "https://unpkg.com/leaflet@1.9.4/dist/leaflet.js";
  let mapStarted = false;

  function map() {
    const panel = U.$("#places");
    const places = U.list(PLACES).filter((l) => isFinite(l.lat) && isFinite(l.lng));
    if (!places.length) { panel.hidden = true; return; }
    const start = () => {
      if (mapStarted) return;
      mapStarted = true;
      U.loadCss(LEAFLET_CSS);
      U.loadScript(LEAFLET_JS).then(() => buildMap(places)).catch(() => mapFallback(places));
    };
    if ("IntersectionObserver" in window) {
      const io = new IntersectionObserver((e) => { if (e[0].isIntersecting) { io.disconnect(); start(); } }, { rootMargin: "400px" });
      io.observe(panel);
    } else start();
  }

  function popupHtml(l) {
    return `<div class="map-pop"><strong>${U.esc(l.name)}</strong>
      ${l.kind === "planned" ? '<span class="map-pop-tag">Pendiente contigo</span>' : ""}
      ${U.has(l.note) ? `<p>${U.esc(l.note)}</p>` : ""}
      ${U.has(l.photo) ? `<img src="${U.esc(l.photo)}" alt="${U.esc(l.name)}" loading="lazy">` : ""}</div>`;
  }

  function buildMap(places) {
    const box = U.$("#map");
    box.innerHTML = "";
    /* global L */
    const m = L.map(box, { scrollWheelZoom: false, zoomControl: true, attributionControl: true });
    // Served over http/https: OpenStreetMap tiles darkened with a CSS filter.
    // Opened from disk (file://): OSM blocks those requests, so Esri's dark
    // basemap is used instead (also built on OpenStreetMap data).
    if (/^https?:$/.test(location.protocol)) {
      box.classList.add("map-osm");
      L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
        maxZoom: 18,
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
      }).addTo(m);
    } else {
      L.tileLayer("https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Base/MapServer/tile/{z}/{y}/{x}", {
        maxZoom: 16,
        attribution: "Tiles &copy; Esri &mdash; Esri, HERE, Garmin, &copy; OpenStreetMap",
      }).addTo(m);
    }
    const icon = (tipo) => L.divIcon({
      className: "pin-wrap",
      html: `<span class="pin pin-${tipo === "planned" ? "planned" : "visited"}">${tipo === "planned" ? "⛰️" : "📍"}</span>`,
      iconSize: [40, 40], iconAnchor: [20, 36], popupAnchor: [0, -30],
    });
    const latlngs = [];
    places.forEach((l) => {
      L.marker([l.lat, l.lng], { icon: icon(l.kind), title: l.name, alt: l.name }).addTo(m).bindPopup(popupHtml(l), { maxWidth: 240 });
      latlngs.push([l.lat, l.lng]);
    });
    const visited = places.filter((l) => l.kind !== "planned");
    const planned = places.filter((l) => l.kind === "planned");
    if (planned.length) {
      const route = (visited.length ? [visited[visited.length - 1]] : []).concat(planned).map((l) => [l.lat, l.lng]);
      if (route.length > 1) L.polyline(route, { color: "#f2a65a", weight: 3, dashArray: "2 10", lineCap: "round", opacity: 0.9 }).addTo(m);
    }
    if (latlngs.length === 1) m.setView(latlngs[0], 11);
    else m.fitBounds(latlngs, { padding: [40, 40] });
    setTimeout(() => m.invalidateSize(), 300);
  }

  function mapFallback(places) {
    U.$("#map").innerHTML = `<div class="map-fallback"><p>No pude desplegar el mapa (¿sin internet?). Estos son nuestros places:</p>
      <ul>${places.map((l) => `<li>${l.kind === "planned" ? "⛰️" : "📍"} <strong>${U.esc(l.name)}</strong>${U.has(l.note) ? ` — ${U.esc(l.note)}` : ""}</li>`).join("")}</ul></div>`;
  }

  /* ======================= TRIVIA ======================= */
  const FUNNY = [
    "Casi… pero no 😅 (igual te sigo queriendo)",
    "Mmm, ¿segura? Te voy a mandar al campamento de entrenamiento 🏕️",
    "Esa respuesta merece una revancha con chocolate ☕",
    "Error de brújula 🧭. Pasa, nadie se pierde aquí.",
    "Tu sentido arácnido falló esta vez 🕷️",
  ];
  function trivia() {
    const panel = U.$("#trivia");
    const qs = U.list(TRIVIA).filter((q) => q && U.list(q.options).length);
    if (!qs.length) { panel.hidden = true; return; }
    const body = U.$("#trivia-body");
    let i = 0, score = 0;
    function show() {
      if (i >= qs.length) {
        body.innerHTML = `<div class="trivia-end">
          <div class="medal" aria-hidden="true">🏅</div>
          <p class="trivia-rank">Rango obtenido:<br><strong>Exploradora legendaria</strong></p>
          <p class="trivia-score">Acertaste ${score} de ${qs.length}${score < qs.length ? " (pero aquí siempre ganas)" : ". ¡Perfecto!"}</p>
          <button class="btn btn-ghost btn-small" type="button" id="trivia-again">Jugar otra vez</button></div>`;
        Sfx.win();
        U.$("#trivia-again").addEventListener("click", () => { i = 0; score = 0; show(); });
        return;
      }
      const q = qs[i];
      body.innerHTML = `
        <p class="trivia-progress">Pregunta ${i + 1} de ${qs.length}</p>
        <p class="trivia-q">${U.esc(q.question)}</p>
        <div class="trivia-opts">${q.options.map((o, k) => `<button class="trivia-opt" type="button" data-k="${k}">${U.esc(o)}</button>`).join("")}</div>
        <p class="trivia-feedback" aria-live="polite"></p>
        <button class="btn btn-primary btn-small trivia-next" type="button" hidden>${i === qs.length - 1 ? "Ver mi rango" : "Siguiente"} →</button>`;
      const fb = body.querySelector(".trivia-feedback");
      const next = body.querySelector(".trivia-next");
      U.$$(".trivia-opt", body).forEach((b) => b.addEventListener("click", () => {
        const k = Number(b.dataset.k);
        U.$$(".trivia-opt", body).forEach((x) => { x.disabled = true; if (Number(x.dataset.k) === q.correct) x.classList.add("right"); });
        if (k === q.correct) { score++; fb.textContent = "¡Exacto! 🎯"; Sfx.star(); }
        else { b.classList.add("wrong"); fb.textContent = FUNNY[(i + k) % FUNNY.length]; Sfx.pop(); }
        next.hidden = false;
        next.focus({ preventScroll: true });
      }));
      next.addEventListener("click", () => { i++; show(); });
    }
    show();
  }

  /* ======================= WHY THE 4TH? ======================= */
  function whyFour() {
    const el = U.$("#four");
    if (!el) return;
    const src = CONFIG.fourAnimation;
    const isGif = /\.gif$/i.test(src);
    const poster = isGif ? "" : src.replace(/\.[a-z0-9]+$/i, ".jpg");
    const reduced = U.reducedMotion();
    el.innerHTML = `
      <p class="stop-kicker">Última parada</p>
      <h3 class="stop-title">¿Por qué el 4?</h3>
      <div class="four-media">
        ${isGif
          ? `<img src="${U.esc(src)}" alt="Animación: 2 por 2 es 4, 6 menos 2 es 4, y 26 más 2 es 28, y 8 entre 2 es 4. Por eso el 4 del 12, y el 12 es mi número favorito" loading="lazy">`
          : `<video muted loop playsinline preload="metadata" ${reduced ? "controls" : ""} poster="${U.esc(poster)}"
               aria-label="Animación: 2 por 2 es 4, 6 menos 2 es 4, y 26 más 2 es 28, y 8 entre 2 es 4. Por eso el 4 del 12, y el 12 es mi número favorito"><source src="${U.esc(src)}" type="video/mp4"></video>
             <span class="four-hint" aria-hidden="true">toca para pausar</span>`}
      </div>
      ${U.has(CONFIG.fourText) ? `<p class="four-text">${U.esc(CONFIG.fourText)}</p>` : ""}
      <button class="btn btn-primary" type="button" id="btn-four-summit">Ahora sí, a la cumbre ⛰️</button>`;
    el.querySelector("#btn-four-summit").addEventListener("click", () => U.scrollTo("#summit"));

    const media = el.querySelector("video, img");
    const fail = () => { el.querySelector(".four-media").remove(); Route.layout(); };
    if (isGif) { media.addEventListener("error", fail, { once: true }); return; }
    const video = media;
    video.querySelector("source").addEventListener("error", fail, { once: true });
    video.addEventListener("loadedmetadata", () => Route.layout(), { once: true });
    if (reduced) return;
    // Autoplays while visible; tapping pauses or resumes it
    let userPaused = false;
    video.addEventListener("click", () => {
      if (video.paused) { userPaused = false; video.play().catch(() => {}); }
      else { userPaused = true; video.pause(); }
    });
    if ("IntersectionObserver" in window) {
      new IntersectionObserver((e) => {
        if (e[0].isIntersecting && !userPaused) video.play().catch(() => {});
        else if (!e[0].isIntersecting) video.pause();
      }, { threshold: 0.45 }).observe(video);
    }
  }

  function init() {
    whyFour();
    campfire();
    constellation();
    spiders();
    webs();
    map();
    trivia();
    const side = U.$("#trails");
    if (U.$("#places").hidden && U.$("#trivia").hidden) side.hidden = true;
  }

  return { init, spiderTotal: () => spiderCount, spidersFound: () => found().length, spiderInfo };
})();
