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

    // Bonus tracks: below the summit, visible only after the yes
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
    if (sec && BONUS.length && App.isYes()) sec.hidden = false;
  }

  return { init, layout, stampCount, openPassport, showBonus, progress: () => progress };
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
