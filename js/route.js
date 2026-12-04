/* =====================================================================
   route.js — the main route: camps, an SVG trail that draws itself on
   scroll, the altimeter, changing weather (fog, stars, snow) and the
   stamp passport.
   ===================================================================== */

const Route = (() => {
  const COVER_COLORS = [
    ["#f2a65a", "#7b4bb3"], ["#b48be8", "#1f4e9c"], ["#d7263d", "#2d2250"],
    ["#f7d08a", "#d7263d"], ["#1f4e9c", "#b48be8"], ["#7b4bb3", "#f2a65a"],
  ];
  let pathLen = 0;
  let progress = 0;

  const stamps = () => Store.get("stamps", {});
  const stampCount = () => Object.keys(stamps()).filter((k) => SONGS[k]).length;

  /* ---------- Generic cover when there is no image ---------- */
  function coverArt(i) {
    const [a, b] = COVER_COLORS[i % COVER_COLORS.length];
    return `<div class="cover-art" style="--ca:${a};--cb:${b}" aria-hidden="true">
      <svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="38" fill="#1a1530" opacity=".85"/>
      <circle cx="50" cy="50" r="30" fill="none" stroke="#f5f0ff" stroke-opacity=".12"/>
      <circle cx="50" cy="50" r="22" fill="none" stroke="#f5f0ff" stroke-opacity=".12"/>
      <circle cx="50" cy="50" r="11" fill="${a}"/><circle cx="50" cy="50" r="2.5" fill="#1a1530"/>
      <path d="M12 92 L34 64 L44 74 L60 52 L88 92Z" fill="#1a1530" opacity=".5"/></svg></div>`;
  }

  /* ---------- Render camps and rest stops ---------- */
  function campHtml(c, i, n, bonus) {
    const st = !bonus && stamps()[i];
    const cover = U.has(c.cover)
      ? `<img class="cover-img" src="${U.esc(c.cover)}" alt="Portada de ${U.esc(c.title)}" loading="lazy" width="88" height="88">`
      : coverArt(i);
    return `
      <article class="${bonus ? "bonus-camp" : `stop ${i % 2 ? "side-right" : "side-left"}`} camp ${st ? "stamped" : ""}" id="${bonus ? `bonus-${bonus}` : `camp-${i + 1}`}" data-index="${i}" aria-label="${bonus ? `Pista bonus ${bonus}` : `Campamento ${i + 1}`}: ${U.esc(c.title)}">
        <header class="camp-head">
          <span class="camp-num">${bonus ? `Pista bonus ${bonus}` : `Campamento ${i + 1}`}<span class="camp-of">/${n}</span></span>
          ${U.has(c.altitude) ? `<span class="camp-alt">▲ ${U.esc(c.altitude)}</span>` : bonus ? `<span class="camp-alt">más allá de la cumbre</span>` : ""}
        </header>
        ${bonus ? "" : `<div class="stamp-slot" aria-hidden="true">
          <div class="stamp"><span class="stamp-emoji">${U.esc(c.stamp || "⛺")}</span><span class="stamp-text">SELLADO</span></div>
        </div>`}
        ${U.has(c.moment) ? `<p class="camp-moment">${U.esc(c.moment)}</p>` : ""}
        <div class="camp-song">
          <div class="cover">${cover}</div>
          <div class="song-info">
            <h3 class="song-title">${U.esc(c.title)}</h3>
            ${U.has(c.artist) ? `<p class="song-artist">${U.esc(c.artist)}</p>` : ""}
          </div>
        </div>
        <div class="camp-player" hidden></div>
        ${Deezer.url(c.deezer) ? `<a class="music-link" href="${Deezer.url(c.deezer)}" target="_blank" rel="noopener">Escucharla completa en Deezer ↗</a>` : ""}
        ${Quote.html(c, i)}
        ${U.has(c.why) ? `
        <details class="why">
          <summary>Por qué me recuerda a ti</summary>
          <p>${U.esc(c.why)}</p>
        </details>` : ""}
        ${U.has(c.photo) ? `
        <figure class="polaroid-hang">
          <span class="web-thread" aria-hidden="true"></span>
          <div class="polaroid">
            <img src="${U.esc(c.photo)}" alt="Foto del recuerdo de ${U.esc(c.title)}" loading="lazy">
          </div>
        </figure>` : ""}
      </article>`;
  }

  function render() {
    const stops = U.$("#stops");
    const n = SONGS.length;
    const html = [];
    const mid = n >= 2 ? Math.ceil(n / 2) : n;
    SONGS.forEach((c, i) => {
      html.push(campHtml(c, i, n));
      if (i === mid - 1 && U.list(CAMPFIRE_REASONS).length) html.push(`<section class="stop rest-stop campfire" id="campfire" aria-label="La fogata"></section>`);
    });
    if (!n && U.list(CAMPFIRE_REASONS).length) html.push(`<section class="stop rest-stop campfire" id="campfire" aria-label="La fogata"></section>`);
    if (U.list(CONSTELLATION).length) html.push(`<section class="stop rest-stop constellation" id="constellation" aria-label="Cielo de constelaciones"></section>`);
    if (U.has(CONFIG.fourAnimation)) html.push(`<section class="stop rest-stop four" id="four" aria-label="¿Por qué el 4?"></section>`);
    stops.innerHTML = html.join("");

    if (!stops.children.length) U.$(".route-title-wrap").hidden = true;

    // Bonus tracks: below the summit, visible only once the summit is reached
    const bonusWrap = U.$("#bonus-stops");
    if (bonusWrap && BONUS.length) {
      bonusWrap.innerHTML = BONUS.map((c, k) => campHtml(c, n + k, BONUS.length, k + 1)).join("");
    }

    Quote.attach(document);
    U.$$(".camp").forEach((el) => {
      const i = Number(el.dataset.index);
      Player.mountMini(el.querySelector(".camp-player"), i);
      el.querySelectorAll("img").forEach((img) => img.addEventListener("error", () => {
        if (img.classList.contains("cover-img")) img.outerHTML = coverArt(i);
        else { const f = img.closest(".polaroid-hang"); if (f) f.remove(); }
        layout();
      }, { once: true }));
      el.querySelectorAll("details").forEach((d) => d.addEventListener("toggle", () => setTimeout(layout, 30)));
    });

    // Decorative pines at the start of the trail (low zone)
    const pines = U.$(".pines-decor");
    let p = "";
    for (let k = 0; k < 12; k++) {
      const left = k % 2 === 0;
      const x = (left ? 0 : 92) + Math.random() * 7;
      const y = 4 + k * 2.2 + Math.random() * 2;
      const h = 50 + Math.random() * 70;
      p += `<svg class="pine" style="left:${x}%;top:${y}%;height:${h}px;opacity:${(0.25 + Math.random() * 0.35).toFixed(2)}"><use href="#i-pine"/></svg>`;
    }
    pines.innerHTML = p;
  }

  /* ---------- Zigzag trail ---------- */
  function layout() {
    const trail = U.$("#trail");
    const svg = U.$("#trail-svg");
    const stops = U.$$("#stops > .stop");
    if (!trail || !stops.length) return;
    const w = trail.clientWidth, h = trail.scrollHeight;
    svg.setAttribute("width", w);
    svg.setAttribute("height", h);
    svg.setAttribute("viewBox", `0 0 ${w} ${h}`);
    const mobile = U.isMobile();
    const xs = mobile ? [0.1, 0.9] : [0.3, 0.7];
    const pts = [[w / 2, 0]];
    stops.forEach((s, i) => {
      const prevBottom = i === 0 ? 0 : stops[i - 1].offsetTop + stops[i - 1].offsetHeight;
      const y = (prevBottom + s.offsetTop) / 2 || s.offsetTop / 2;
      pts.push([w * xs[i % 2], Math.max(8, y)]);
    });
    const last = stops[stops.length - 1];
    pts.push([w * xs[stops.length % 2], last.offsetTop + last.offsetHeight + 24]);
    pts.push([w / 2, h]);
    let d = `M ${pts[0][0].toFixed(1)} ${pts[0][1].toFixed(1)}`;
    for (let i = 1; i < pts.length; i++) {
      const [x0, y0] = pts[i - 1], [x1, y1] = pts[i];
      const dy = (y1 - y0) / 2;
      d += ` C ${x0.toFixed(1)} ${(y0 + dy).toFixed(1)}, ${x1.toFixed(1)} ${(y1 - dy).toFixed(1)}, ${x1.toFixed(1)} ${y1.toFixed(1)}`;
    }
    const base = U.$("#trail-base"), drawn = U.$("#trail-drawn");
    base.setAttribute("d", d);
    drawn.setAttribute("d", d);
    pathLen = drawn.getTotalLength();
    drawn.style.strokeDasharray = `${pathLen}`;
    Decor.draw({ w, stops, pts, mobile, drawn, pathLen });
    onScroll();
  }

  /* ---------- Scroll: draw trail, altimeter, weather ---------- */
  function onScroll() {
    const trail = U.$("#trail");
    if (!trail) return;
    const vh = window.innerHeight;
    const r = trail.getBoundingClientRect();
    progress = U.clamp((vh * 0.6 - r.top) / (r.height || 1));
    const p = U.reducedMotion() ? 1 : progress;
    const drawn = U.$("#trail-drawn");
    if (pathLen) {
      drawn.style.strokeDashoffset = `${pathLen * (1 - p)}`;
      Decor.reveal(pathLen * (1 - p));
      const hiker = U.$("#trail-hiker");
      if (progress > 0.002 && progress < 0.998) {
        const pt = drawn.getPointAtLength(pathLen * progress);
        hiker.setAttribute("cx", pt.x.toFixed(1));
        hiker.setAttribute("cy", pt.y.toFixed(1));
        hiker.style.opacity = 1;
      } else hiker.style.opacity = 0;
    }
    altimeter(r, vh);
    weather(r, vh);
  }

  function altimeter(r, vh) {
    const el = U.$("#altimeter");
    const summit = U.$("#summit").getBoundingClientRect();
    const visible = r.top < vh * 0.7 && summit.bottom > vh * 0.3 && SONGS.length > 0;
    el.classList.toggle("visible", visible);
    if (!visible) return;
    const atSummit = summit.top < vh * 0.55;
    const fill = atSummit ? 1 : progress * 0.94;
    U.$("#alt-fill").style.height = `${fill * 100}%`;
    U.$("#alt-marker").style.bottom = `${fill * 100}%`;
    U.$("#alt-marker").textContent = atSummit ? "🚩" : "⛺";
    let label = "";
    if (atSummit) label = CONFIG.summitAltitude || "Cumbre";
    else {
      const mid = vh * 0.55;
      U.$$("#stops .camp").forEach((c) => {
        if (c.getBoundingClientRect().top < mid) {
          const a = SONGS[Number(c.dataset.index)].altitude;
          if (U.has(a)) label = a;
        }
      });
      if (!label) label = "Inicio";
    }
    const lbl = U.$("#alt-label");
    if (lbl.textContent !== label) lbl.textContent = label;
  }

  /* Weather: pines/sun at the bottom, fog in the middle, stars and snow at the top */
  function weather(r, vh) {
    const atmo = U.$("#atmo");
    const summit = U.$("#summit").getBoundingClientRect();
    const inRoute = r.top < vh && r.bottom > 0;
    const inSummit = summit.top < vh * 0.9 && summit.bottom > 0;
    const p = progress;
    const fog = inRoute ? Math.max(0, 1 - Math.abs(p - 0.5) / 0.22) : 0;
    const stars = inSummit ? 1 : inRoute ? U.clamp((p - 0.62) / 0.25) : 0;
    const snow = inSummit ? 1 : inRoute ? U.clamp((p - 0.68) / 0.25) : 0;
    atmo.style.setProperty("--fog", fog.toFixed(3));
    atmo.style.setProperty("--stars", stars.toFixed(3));
    Snow.setIntensity(snow);
  }

  /* ---------- Passport stamps ---------- */
  function stamp(i) {
    const s = stamps();
    if (s[i]) return;
    s[i] = U.todayISO();
    Store.set("stamps", s);
    const el = U.$(`#camp-${i + 1}`);
    if (el) {
      el.classList.add("stamped", "stamping");
      setTimeout(() => el.classList.remove("stamping"), 900);
    }
    Sfx.stamp();
    const n = stampCount();
    U.toast(`Sello conseguido · ${n}/${SONGS.length}`, SONGS[i].stamp || "🛂");
    Bus.emit("stamps", n);
    if (n === SONGS.length) setTimeout(() => U.toast("¡Pasaporte completo! Revisa la última página 🛂", "✨"), 1800);
  }

  function observeCamps() {
    if (!("IntersectionObserver" in window)) return;
    const io = new IntersectionObserver((entries) => {
      entries.forEach((e) => {
        if (e.isIntersecting) {
          e.target.classList.add("in-view");
          stamp(Number(e.target.dataset.index));
        }
      });
    }, { rootMargin: "-40% 0px -40% 0px" });
    U.$$("#stops .camp").forEach((c) => io.observe(c));

    const appear = new IntersectionObserver((entries) => {
      entries.forEach((e) => { if (e.isIntersecting) { e.target.classList.add("shown"); appear.unobserve(e.target); } });
    }, { rootMargin: "0px 0px -10% 0px" });
    U.$$("#stops > .stop").forEach((s) => appear.observe(s));
  }

  /* ---------- Passport ---------- */
  let page = 0;
  function passportPages() {
    const s = stamps();
    const pages = [];
    const holder = U.has(CONFIG.herName) ? CONFIG.herName : "";
    pages.push(`
      <div class="pp-page pp-cover">
        <p class="pp-country">República de las Cumbres</p>
        <svg class="pp-emblem" viewBox="0 0 100 100" aria-hidden="true">
          <circle cx="50" cy="50" r="44" fill="none" stroke="currentColor" stroke-width="2.5"/>
          <circle cx="50" cy="50" r="36" fill="none" stroke="currentColor" stroke-width="1" stroke-dasharray="3 3"/>
          <path d="M22 66 L40 40 L50 52 L62 32 L80 66Z" fill="currentColor"/>
          <path d="M50 12 l3 7 h-6z M50 88 l3 -7 h-6z M12 50 l7 3 v-6z M88 50 l-7 3 v-6z" fill="currentColor"/>
        </svg>
        <h3 class="pp-title">Pasaporte de aventurera</h3>
        <dl class="pp-data">
          <dt>Titular</dt><dd>${U.esc(holder)}</dd>
          ${U.has(CONFIG.herNickname) ? `<dt>Alias</dt><dd>${U.esc(CONFIG.herNickname)}</dd>` : ""}
          <dt>Expedición</dt><dd>La ruta de nuestras canciones</dd>
          <dt>Sellos</dt><dd>${stampCount()} de ${SONGS.length}</dd>
        </dl>
      </div>`);
    for (let k = 0; k < SONGS.length; k += 4) {
      const slots = SONGS.slice(k, k + 4).map((c, j) => {
        const i = k + j, date = s[i];
        return date
          ? `<div class="pp-slot stamped" style="--rot:${((i * 37) % 17) - 8}deg">
              <div class="pp-stamp"><span class="pp-stamp-emoji">${U.esc(c.stamp || "⛺")}</span>
              <span class="pp-stamp-num">CAMP. ${i + 1}</span><span class="pp-stamp-date">${U.shortDate(date)}</span></div>
              <p class="pp-slot-name">${U.esc(c.title)}</p></div>`
          : `<div class="pp-slot"><div class="pp-empty">Por sellar<br><small>Camp. ${i + 1}</small></div><p class="pp-slot-name">???</p></div>`;
      }).join("");
      pages.push(`<div class="pp-page"><p class="pp-page-head">Visados · ${Math.floor(k / 4) + 1}</p><div class="pp-grid">${slots}</div></div>`);
    }
    const done = stampCount() === SONGS.length;
    pages.push(`
      <div class="pp-page pp-final ${done ? "done" : ""}">
        ${done ? `
          <p class="pp-page-head">Última página</p>
          <div class="pp-final-stamp">⛰️</div>
          <h3 class="pp-title">Destino final:<br>la cumbre</h3>
          <p class="pp-note">Todos los campamentos sellados. Te espero arriba.</p>
          <button class="btn btn-primary" type="button" data-go-summit>Ir a la cumbre ⛰️</button>` : `
          <p class="pp-page-head">Última página</p>
          <div class="pp-final-stamp locked">?</div>
          <h3 class="pp-title">Destino final: ???</h3>
          <p class="pp-note">Te faltan ${SONGS.length - stampCount()} sellos para descubrirlo. Sigue el sendero.</p>
          <button class="btn btn-ghost btn-small" type="button" data-go-summit>O ve directo a la cumbre →</button>`}
      </div>`);
    return pages;
  }

  function renderPassport(dir = 0) {
    const pages = passportPages();
    page = U.clamp(page, 0, pages.length - 1);
    const root = U.$("#passport");
    root.innerHTML = `
      <div class="pp-book ${dir > 0 ? "flip-next" : dir < 0 ? "flip-prev" : ""}">${pages[page]}</div>
      <nav class="pp-nav" aria-label="Páginas del pasaporte">
        <button class="pp-btn" type="button" data-pp="-1" aria-label="Página anterior" ${page === 0 ? "disabled" : ""}>‹</button>
        <span class="pp-count">${page + 1} / ${pages.length}</span>
        <button class="pp-btn" type="button" data-pp="1" aria-label="Página siguiente" ${page === pages.length - 1 ? "disabled" : ""}>›</button>
      </nav>`;
    U.$$("[data-pp]", root).forEach((b) => b.addEventListener("click", () => { page += Number(b.dataset.pp); renderPassport(Number(b.dataset.pp)); }));
    U.$$("[data-go-summit]", root).forEach((b) => b.addEventListener("click", () => {
      Modal.close("ov-passport"); Modal.close("ov-backpack");
      setTimeout(() => U.scrollTo("#summit"), 120);
    }));
  }

  function openPassport() {
    page = 0;
    renderPassport();
    Modal.open("ov-passport");
  }

  function initSwipe() {
    const root = U.$("#passport");
    let x0 = null;
    root.addEventListener("pointerdown", (e) => { x0 = e.clientX; });
    root.addEventListener("pointerup", (e) => {
      if (x0 === null) return;
      const dx = e.clientX - x0; x0 = null;
      if (Math.abs(dx) < 50) return;
      const btn = root.querySelector(`[data-pp="${dx < 0 ? 1 : -1}"]`);
      if (btn && !btn.disabled) btn.click();
    });
  }

  function init() {
    if (!SONGS.length && !U.list(CAMPFIRE_REASONS).length && !U.list(CONSTELLATION).length) {
      U.$("#route").classList.add("empty");
    }
    render();
    observeCamps();
    initSwipe();
    let ticking = false;
    window.addEventListener("scroll", () => {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(() => { ticking = false; onScroll(); });
    }, { passive: true });
    Snow.init();
    layout();
  }

  function showBonus() {
    const sec = U.$("#bonus");
    if (sec && BONUS.length && App.unlocked()) sec.hidden = false;
  }

  return { init, layout, stampCount, openPassport, showBonus, progress: () => progress };
})();

/* ---------- Trail decorations ----------
   Little things along the climb, themed by altitude:
   low  → flowers, mushrooms, butterflies     mid → ferns, lanterns, a tent, fireflies
   high → snowy rocks, cairns, prayer flags, twinkling stars
   Plus a signpost before every stop, a tree with the initials carved in it, and two sets of
   footprints walking side by side that appear as the trail draws itself.
   Seeded randomness: re-layouts (resize, opening a <details>) keep the same scenery. */
const Decor = (() => {
  const SIZES = {
    flower: [14, 28], tulip: [11, 28], mushroom: [22, 22], grass: [26, 17], fern: [24, 32], rock: [36, 20],
    snowrock: [38, 25], cairn: [24, 32], lantern: [14, 30], tent: [46, 33], flags: [120, 41], heartstone: [18, 15],
  };
  const ZONES = {
    low: { side: ["flower", "tulip", "flower", "mushroom", "grass", "flower", "heartstone", "tulip"], gap: ["flower", "tulip", "grass", "mushroom", "flower"], ground: "#2c2350" },
    mid: { side: ["fern", "rock", "lantern", "fern", "grass", "mushroom", "tent", "heartstone"], gap: ["fern", "rock", "grass", "lantern"], ground: "#251d45" },
    high: { side: ["snowrock", "cairn", "snowrock", "rock", "heartstone", "cairn"], gap: ["snowrock", "cairn", "rock"], ground: "#1e1839" },
  };
  const BLOOMS = ["#b48be8", "#f2a65a", "#d7263d", "#f7d08a", "#f5f0ff", "#e98bb5"];
  const seen = new Set(); // keys already revealed, so a re-layout doesn't replay the pop-in
  let io = null;

  function rng(seed) { // mulberry32
    return () => {
      seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
      let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  const pick = (r, list) => list[Math.floor(r() * list.length)];
  const zoneOf = (t) => (t < 0.34 ? "low" : t < 0.67 ? "mid" : "high");

  // One drawing standing on the ground at (x, groundY)
  function item(name, x, groundY, scale, key, r) {
    const [w, h] = SIZES[name];
    const W = w * scale, H = h * scale;
    const color = name === "grass" || name === "fern" ? "#3f6a4a" : pick(r, BLOOMS);
    const sway = name === "flower" || name === "tulip" || name === "grass" || name === "fern";
    return `<svg class="deco${sway ? " sway" : ""}" data-k="${key}" style="left:${(x - W / 2).toFixed(1)}px;top:${(groundY - H).toFixed(1)}px;width:${W.toFixed(1)}px;height:${H.toFixed(1)}px;color:${color};--d:${(r() * 3).toFixed(2)}s"><use href="#d-${name}"/></svg>`;
  }

  // Items spread along a strip [x0, x1] without overlapping much
  function cluster(names, x0, x1, groundY, keyBase, r, big = 1) {
    const slots = names.length;
    const step = (x1 - x0) / slots;
    return names.map((n, k) => item(n, x0 + step * (k + 0.2 + r() * 0.6), groundY + r() * 4, (0.85 + r() * 0.45) * big, `${keyBase}-${k}`, r)).join("");
  }

  function floaters(zone, x0, x1, y0, y1, count, keyBase, r) {
    let out = "";
    for (let k = 0; k < count; k++) {
      const x = x0 + r() * (x1 - x0), y = y0 + r() * (y1 - y0);
      const style = `left:${x.toFixed(1)}px;top:${y.toFixed(1)}px;--d:${(r() * 6).toFixed(2)}s;--t:${(5 + r() * 5).toFixed(2)}s`;
      if (zone === "low") {
        if (k > 1) break;
        out += `<svg class="deco fly butterfly" data-k="${keyBase}-f${k}" style="${style};color:${pick(r, BLOOMS)}"><use href="#d-butterfly"/></svg>`;
      } else if (zone === "mid") {
        out += `<i class="deco fly firefly" data-k="${keyBase}-f${k}" style="${style}"></i>`;
      } else {
        out += `<i class="deco fly twinkle" data-k="${keyBase}-f${k}" style="${style}">✦</i>`;
      }
    }
    return out;
  }

  function tree(x, groundY, height, key) {
    const raw = (typeof CONFIG !== "undefined" && U.has(CONFIG.initials) ? CONFIG.initials : "").replace(/\s+/g, "");
    const W = height * 0.72;
    return `<svg class="deco carved-tree" data-k="${key}" viewBox="0 0 90 125" style="left:${(x - W / 2).toFixed(1)}px;top:${(groundY - height).toFixed(1)}px;width:${W.toFixed(1)}px;height:${height}px">
      <path d="M36 125 Q38 90 36 62 H54 Q52 90 56 125Z" fill="#5a3d33"/>
      <path d="M40 72 Q38 95 40 118 M50 70 Q52 92 50 116" stroke="#47302a" stroke-width="1.4" fill="none"/>
      <g fill="#33295a"><circle cx="45" cy="30" r="28"/><circle cx="22" cy="48" r="20"/><circle cx="68" cy="48" r="20"/><circle cx="45" cy="58" r="18"/></g>
      <g fill="#3f3370"><circle cx="38" cy="22" r="14"/><circle cx="64" cy="38" r="11"/><circle cx="20" cy="42" r="9"/></g>
      <path d="M45 104 Q33 96 33 88 Q33 81 39 81 Q43 81 45 85 Q47 81 51 81 Q57 81 57 88 Q57 96 45 104Z" fill="none" stroke="#f7d08a" stroke-width="1.6" stroke-linecap="round" opacity=".9"/>
      ${raw ? `<text x="45" y="93.5" text-anchor="middle" font-family="Caveat, cursive" font-weight="700" font-size="${raw.length > 5 ? 7 : 8.5}" fill="#f7d08a">${U.esc(raw)}</text>` : ""}
    </svg>`;
  }

  function signLabel(s) {
    if (s.classList.contains("camp")) {
      const i = Number(s.dataset.index);
      const alt = SONGS[i] && U.has(SONGS[i].altitude) ? SONGS[i].altitude : "";
      return `Camp. ${i + 1}${alt ? `<small>${U.esc(alt)}</small>` : ""}`;
    }
    if (s.id === "campfire") return `Fogata<small>descanso</small>`;
    if (s.id === "constellation") return `Mirador<small>de estrellas</small>`;
    if (s.id === "four") return `El 4<small>parada secreta</small>`;
    return "→";
  }

  /* Footprints: two walkers side by side, revealed by a mask that follows the drawn trail */
  function feet(drawn, pathLen, rects, w, h) {
    const svg = U.$("#trail-svg");
    let mask = U.$("#feet-mask");
    if (!mask) {
      const defs = document.createElementNS("http://www.w3.org/2000/svg", "defs");
      defs.innerHTML = `<mask id="feet-mask" maskUnits="userSpaceOnUse"><path id="feet-reveal" fill="none" stroke="#fff" stroke-width="70" stroke-linecap="round"/></mask>`;
      svg.prepend(defs);
      mask = U.$("#feet-mask");
    }
    mask.setAttribute("x", 0); mask.setAttribute("y", 0); mask.setAttribute("width", w); mask.setAttribute("height", h);
    const reveal = U.$("#feet-reveal");
    reveal.setAttribute("d", drawn.getAttribute("d"));
    reveal.style.strokeDasharray = `${pathLen}`;

    const inside = (x, y) => rects.some((q) => x > q.x - 6 && x < q.x + q.w + 6 && y > q.y - 6 && y < q.y + q.h + 6);
    const STEP = 30;
    let out = "";
    for (let L = 40, k = 0; L < pathLen - 20; L += STEP, k++) {
      const a = drawn.getPointAtLength(L), b = drawn.getPointAtLength(Math.min(pathLen, L + 1));
      let tx = b.x - a.x, ty = b.y - a.y;
      const len = Math.hypot(tx, ty) || 1; tx /= len; ty /= len;
      const nx = -ty, ny = tx;
      const rot = (Math.atan2(tx, -ty) * 180) / Math.PI;
      // walker A steps on even k, walker B on odd k; each alternates left/right foot
      const off = k % 2 ? 13 : -13;
      const foot = Math.floor(k / 2) % 2 ? 3.2 : -3.2;
      const x = a.x + nx * (off + foot), y = a.y + ny * (off + foot);
      if (inside(x, y)) continue;
      out += `<use href="#d-foot" class="${k % 2 ? "foot-b" : "foot-a"}" x="-4.5" y="-7" width="9" height="14" transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${rot.toFixed(0)})"/>`;
    }
    const g = U.$("#trail-feet");
    g.setAttribute("mask", "url(#feet-mask)");
    g.innerHTML = out;
  }

  function draw({ w, stops, pts, mobile, drawn, pathLen }) {
    const host = U.$("#trail-decor");
    if (!host) return;
    const trail = U.$("#trail");
    const n = stops.length;
    const rects = stops.map((s) => ({ x: s.offsetLeft, y: s.offsetTop, w: s.offsetWidth, h: s.offsetHeight }));
    const treeAt = Math.max(1, Math.round(n * 0.45));
    // desktop: the tree lives on the island of the first camp from there on
    const treeCamp = stops.findIndex((s, k) => k >= treeAt && s.classList.contains("camp"));
    let html = "";

    stops.forEach((s, i) => {
      const r = rng(1009 * (i + 1) + (mobile ? 7 : 0));
      const zone = ZONES[zoneOf(n > 1 ? i / (n - 1) : 0)];
      const zname = zoneOf(n > 1 ? i / (n - 1) : 0);
      const q = rects[i];

      // 1) The gap above this stop: signpost by the trail + a few things on the verge
      if (i > 0) {
        const prev = rects[i - 1];
        const gapTop = prev.y + prev.h, gapBot = q.y;
        // everything stands just above the next card, so the tall signpost never reaches the card above
        const ground = gapBot - 6;
        const px = pts[i + 1][0];
        const dir = mobile ? (px < w / 2 ? 1 : -1) : (px < w / 2 ? -1 : 1);
        const signX = px + dir * (mobile ? 46 : 62);
        html += `<div class="deco signpost" data-k="s${i}" style="left:${signX.toFixed(1)}px;top:${ground.toFixed(1)}px">
          <span class="sign-board" style="--tilt:${((r() - 0.5) * 8).toFixed(1)}deg">${signLabel(s)}</span></div>`;

        if (mobile && i === treeAt) {
          html += tree(px < w / 2 ? w * 0.74 : w * 0.26, gapBot - 2, Math.min(88, gapBot - gapTop - 6), "tree");
        }
        // verge items on the other side of the trail (avoid the sign and the tree)
        const count = mobile ? 3 : 4;
        const far = mobile ? [px < w / 2 ? w * 0.42 : w * 0.08, px < w / 2 ? w * 0.96 : w * 0.6]
                           : [px < w / 2 ? px + 40 : px - 280, px < w / 2 ? px + 280 : px - 40];
        const names = Array.from({ length: count }, () => pick(r, zone.gap));
        if (i !== treeAt || !mobile) html += cluster(names, far[0], far[1], ground, `g${i}`, r);
        html += floaters(zname, Math.max(0, Math.min(far[0], far[1])), Math.min(w - 20, Math.max(far[0], far[1])), gapTop + 10, Math.max(gapTop + 12, ground - 44), mobile ? 3 : 4, `g${i}`, r);
      }

      // 2) Desktop: a small floating island with a scene in the empty half beside each camp
      if (!mobile && s.classList.contains("camp")) {
        const right = s.classList.contains("side-left");
        const iw = Math.min(250, w * 0.26);
        const cx = right ? w - iw / 2 - 6 : iw / 2 + 6;
        const ground = q.y + q.h * (0.38 + r() * 0.3);
        html += `<svg class="deco island" data-k="i${i}" viewBox="0 0 100 30" preserveAspectRatio="none" style="left:${(cx - iw / 2).toFixed(1)}px;top:${(ground - 3).toFixed(1)}px;width:${iw.toFixed(1)}px;height:${Math.round(iw * 0.16)}px">
          <path d="M2 4 Q50 -2 98 4 Q92 16 70 22 Q55 30 46 26 Q28 22 12 14 Q3 9 2 4Z" fill="${zone.ground}"/>
          <path d="M2 4 Q50 -2 98 4" stroke="${zname === "high" ? "#f5f0ff" : "#4f7a4a"}" stroke-width="2.2" fill="none" opacity=".8"/></svg>`;
        const withTree = i === treeCamp;
        const names = Array.from({ length: withTree ? 3 : 4 + Math.floor(r() * 2) }, () => pick(r, zone.side));
        if (withTree) html += tree(cx, ground + 2, 150, "tree");
        if (zname === "high" && r() < 0.5) {
          html += item("flags", cx, ground + 1, (iw * 0.86) / 120, `i${i}-flags`, r);
        }
        if (withTree) { // keep the carved heart in sight: things go beside the trunk
          html += cluster(names.slice(0, 2), cx - iw / 2 + 14, cx - 38, ground + 1, `i${i}`, r, 1.3);
          html += cluster(names.slice(2), cx + 38, cx + iw / 2 - 14, ground + 1, `i${i}b`, r, 1.3);
        } else html += cluster(names, cx - iw / 2 + 14, cx + iw / 2 - 14, ground + 1, `i${i}`, r, 1.45);
        html += floaters(zname, cx - iw / 2, cx + iw / 2, ground - 120, ground - 30, 3, `i${i}`, r);
      }
    });

    // A flock of birds crossing the middle of the climb, and a shooting star near the top
    const birdsAt = rects[Math.max(0, Math.round(n * 0.55))];
    if (birdsAt) html += `<div class="deco flock" data-k="birds" style="top:${(birdsAt.y - 40).toFixed(1)}px"><svg><use href="#d-bird"/></svg><svg><use href="#d-bird"/></svg><svg><use href="#d-bird"/></svg></div>`;
    const starAt = rects[Math.max(0, Math.round(n * 0.85))];
    if (starAt) html += `<i class="deco shooting-star" data-k="shoot" style="top:${(starAt.y - 30).toFixed(1)}px"></i>`;

    host.style.height = `${trail.scrollHeight}px`;
    host.innerHTML = html;
    feet(drawn, pathLen, rects, w, trail.scrollHeight);

    // Pop in as they scroll into view (only the first time)
    if (io) io.disconnect();
    const els = U.$$(".deco", host);
    if (!("IntersectionObserver" in window) || U.reducedMotion()) { els.forEach((e) => e.classList.add("on")); return; }
    io = new IntersectionObserver((entries) => entries.forEach((e) => {
      if (!e.isIntersecting) return;
      e.target.classList.add("on"); seen.add(e.target.dataset.k); io.unobserve(e.target);
    }), { rootMargin: "0px 0px -8% 0px" });
    els.forEach((e) => (seen.has(e.dataset.k) ? e.classList.add("on") : io.observe(e)));
  }

  function reveal(offset) {
    const p = document.getElementById("feet-reveal");
    if (p) p.style.strokeDashoffset = `${offset}`;
  }

  return { draw, reveal };
})();

/* ---------- Snow (fixed canvas; turns on near the top and at the summit) ---------- */
const Snow = (() => {
  let canvas, ctx, flakes = [], intensity = 0, running = false, w = 0, h = 0, dpr = 1;
  function resize() {
    dpr = Math.min(2, window.devicePixelRatio || 1);
    w = window.innerWidth; h = window.innerHeight;
    canvas.width = w * dpr; canvas.height = h * dpr;
    canvas.style.width = w + "px"; canvas.style.height = h + "px";
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  function make() {
    return { x: Math.random() * w, y: Math.random() * h, r: 0.8 + Math.random() * 2.2, s: 0.3 + Math.random() * 0.9, d: Math.random() * Math.PI * 2 };
  }
  function frame() {
    if (intensity < 0.01) { running = false; ctx.clearRect(0, 0, w, h); return; }
    ctx.clearRect(0, 0, w, h);
    const count = Math.floor(flakes.length * intensity);
    ctx.fillStyle = "rgba(245,240,255,.85)";
    for (let i = 0; i < count; i++) {
      const f = flakes[i];
      f.y += f.s; f.d += 0.01; f.x += Math.sin(f.d) * 0.4 + 0.15;
      if (f.y > h + 5) { f.y = -5; f.x = Math.random() * w; }
      if (f.x > w + 5) f.x = -5;
      ctx.globalAlpha = 0.35 + f.r / 4;
      ctx.beginPath(); ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalAlpha = 1;
    requestAnimationFrame(frame);
  }
  return {
    init() {
      canvas = document.getElementById("snow");
      if (!canvas) return;
      ctx = canvas.getContext("2d");
      resize();
      const n = window.innerWidth < 600 ? 55 : 90;
      for (let i = 0; i < n; i++) flakes.push(make());
      window.addEventListener("resize", resize);
    },
    setIntensity(v) {
      if (!ctx || U.reducedMotion()) return;
      intensity = v;
      if (v > 0.01 && !running) { running = true; requestAnimationFrame(frame); }
    },
  };
})();
