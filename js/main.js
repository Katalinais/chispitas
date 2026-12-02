/* =====================================================================
   main.js — core: saved state, utilities, modals, sound effects,
   backpack menu, hero (counter + parallax) and app boot.
   ===================================================================== */

/* ---------- Saved state (localStorage with in-memory fallback) ---------- */
const Store = (() => {
  const PREFIX = "song-trail:";
  const mem = {};
  return {
    get(key, def) {
      try {
        const raw = localStorage.getItem(PREFIX + key);
        if (raw !== null) return JSON.parse(raw);
      } catch (e) { /* no localStorage: use memory */ }
      return key in mem ? mem[key] : def;
    },
    set(key, value) {
      mem[key] = value;
      try { localStorage.setItem(PREFIX + key, JSON.stringify(value)); } catch (e) { /* ok */ }
    },
    clear() {
      Object.keys(mem).forEach((k) => delete mem[k]);
      try {
        Object.keys(localStorage)
          .filter((k) => k.startsWith(PREFIX))
          .forEach((k) => localStorage.removeItem(k));
      } catch (e) { /* ok */ }
    },
  };
})();

/* ---------- Utilities ---------- */
const U = {
  $: (sel, root = document) => root.querySelector(sel),
  $$: (sel, root = document) => Array.from(root.querySelectorAll(sel)),
  esc(str) {
    return String(str == null ? "" : str)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;").replace(/'/g, "&#39;");
  },
  has(v) { return typeof v === "string" ? v.trim() !== "" : v != null; },
  list(v) { return Array.isArray(v) ? v : []; },
  clamp: (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)),
  reducedMotion: () => window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches,
  isMobile: () => window.matchMedia("(max-width: 799px)").matches,
  todayISO() {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  },
  formatDate(iso) {
    if (!iso) return "";
    const [y, m, d] = iso.split("-").map(Number);
    const date = new Date(y, m - 1, d);
    try {
      return date.toLocaleDateString("es", { day: "numeric", month: "long", year: "numeric" });
    } catch (e) { return iso; }
  },
  shortDate(iso) {
    if (!iso) return "";
    const [y, m, d] = iso.split("-");
    return `${d}.${m}.${y}`;
  },
  loadScript(src) {
    U._scripts = U._scripts || {};
    if (!U._scripts[src]) {
      U._scripts[src] = new Promise((resolve, reject) => {
        const s = document.createElement("script");
        s.src = src; s.async = true;
        s.onload = resolve;
        s.onerror = () => { delete U._scripts[src]; reject(new Error("No cargó " + src)); };
        document.head.appendChild(s);
      });
    }
    return U._scripts[src];
  },
  loadCss(href) {
    if (document.querySelector(`link[href="${href}"]`)) return;
    const l = document.createElement("link");
    l.rel = "stylesheet"; l.href = href;
    document.head.appendChild(l);
  },
  scrollTo(sel) {
    const el = typeof sel === "string" ? document.querySelector(sel) : sel;
    if (!el) return;
    el.scrollIntoView({ behavior: U.reducedMotion() ? "auto" : "smooth", block: "start" });
  },
  toast(text, icon = "") {
    const wrap = U.$("#toasts");
    if (!wrap) return;
    const t = document.createElement("div");
    t.className = "toast";
    t.innerHTML = `${icon ? `<span class="toast-icon" aria-hidden="true">${U.esc(icon)}</span>` : ""}<span>${U.esc(text)}</span>`;
    wrap.appendChild(t);
    requestAnimationFrame(() => t.classList.add("show"));
    setTimeout(() => { t.classList.remove("show"); setTimeout(() => t.remove(), 400); }, 3200);
  },
};

/* ---------- Tiny event bus ---------- */
const Bus = (() => {
  const map = {};
  return {
    on(evt, fn) { (map[evt] = map[evt] || []).push(fn); },
    emit(evt, data) { (map[evt] || []).forEach((fn) => { try { fn(data); } catch (e) { console.warn(e); } }); },
  };
})();

/* ---------- Adventure state ---------- */
const App = {
  isYes: () => !!Store.get("yes", null),
  yesDate: () => Store.get("yes", null),
  isMuted: () => !!Store.get("muted", false),
};

/* ---------- Modals (overlays) ---------- */
const Modal = (() => {
  const stack = [];
  function focusables(el) {
    return U.$$('button:not([disabled]), [href], input:not([disabled]), [tabindex]:not([tabindex="-1"]), summary', el)
      .filter((n) => n.offsetParent !== null);
  }
  function open(id) {
    const ov = document.getElementById(id);
    if (!ov || stack.includes(ov)) return;
    ov._opener = document.activeElement;
    ov.hidden = false;
    stack.push(ov);
    document.documentElement.classList.add("modal-open");
    requestAnimationFrame(() => requestAnimationFrame(() => ov.classList.add("open")));
    U.$$("#toasts .toast").forEach((t) => t.remove());
    const first = ov.querySelector(".close") || focusables(ov)[0];
    setTimeout(() => first && first.focus({ preventScroll: true }), 60);
    Bus.emit("modal:open", id);
  }
  function close(id) {
    const ov = id ? document.getElementById(id) : stack[stack.length - 1];
    if (!ov || ov.hidden) return;
    ov.classList.remove("open");
    const idx = stack.indexOf(ov);
    if (idx >= 0) stack.splice(idx, 1);
    if (!stack.length) document.documentElement.classList.remove("modal-open");
    setTimeout(() => { if (!ov.classList.contains("open")) ov.hidden = true; }, U.reducedMotion() ? 0 : 260);
    if (ov._opener && document.contains(ov._opener)) ov._opener.focus({ preventScroll: true });
    Bus.emit("modal:close", ov.id);
  }
  function init() {
    U.$$(".overlay").forEach((ov) => {
      ov.addEventListener("click", (e) => {
        if (e.target === ov || e.target.closest(".close")) close(ov.id);
      });
    });
    document.addEventListener("keydown", (e) => {
      if (!stack.length) return;
      const top = stack[stack.length - 1];
      if (e.key === "Escape") { e.preventDefault(); close(top.id); }
      if (e.key === "Tab") {
        const f = focusables(top);
        if (!f.length) return;
        const first = f[0], last = f[f.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      }
    });
  }
  function message(icon, title, text) {
    U.$("#msg-icon").textContent = icon;
    U.$("#msg-title").textContent = title;
    U.$("#msg-text").textContent = text;
    open("ov-message");
  }
  return { open, close, init, message, isOpen: () => stack.length > 0 };
})();

/* ---------- Soft sound effects (WebAudio, no files) ---------- */
const Sfx = (() => {
  let ctx = null;
  function ensure() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      try { ctx = new AC(); } catch (e) { return null; }
    }
    if (ctx.state === "suspended") ctx.resume().catch(() => {});
    return ctx;
  }
  function tone(freq, dur, type = "sine", gain = 0.08, slideTo = null, delay = 0) {
    if (App.isMuted()) return;
    const c = ensure();
    if (!c) return;
    const t0 = c.currentTime + delay;
    const o = c.createOscillator();
    const g = c.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq, t0);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(gain, t0 + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g).connect(c.destination);
    o.start(t0); o.stop(t0 + dur + 0.02);
  }
  return {
    unlock: ensure,
    stamp() { tone(140, 0.18, "triangle", 0.18, 50); tone(900, 0.05, "square", 0.02); },
    spark() { tone(1200 + Math.random() * 600, 0.25, "sine", 0.05, 2400); },
    star() { tone(880, 0.4, "sine", 0.05); tone(1320, 0.5, "sine", 0.03, null, 0.08); },
    pop() { tone(500, 0.12, "sine", 0.06, 900); },
    win() { [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.35, "triangle", 0.06, null, i * 0.11)); },
  };
})();

/* ---------- Backpack (menu) ---------- */
const Backpack = (() => {
  function items() {
    const stamps = Route.stampCount();
    const totalSpiders = Extras.spiderTotal();
    const found = Extras.spidersFound();
    const yes = App.isYes();
    const lockText = "Se abre en la cumbre…";
    return [
      { id: "summit", icon: "⛰️", label: "Ir a la cumbre", show: true, action: () => { Modal.close("ov-backpack"); U.scrollTo("#summit"); } },
      { id: "passport", icon: "🛂", label: "Pasaporte", meta: `${stamps}/${SONGS.length} sellos`, show: SONGS.length > 0, action: () => Route.openPassport() },
      { id: "radio", icon: "📻", label: "Radio", meta: Player.isPlaying() ? "sonando…" : "de medianoche", show: SONGS.length > 0, action: () => Player.openRadio() },
      { id: "map", icon: "🗺️", label: "Mapa", show: U.list(PLACES).length > 0, action: () => { Modal.close("ov-backpack"); U.scrollTo("#places"); } },
      { id: "spiders", icon: "🕷️", label: "Arañitas", meta: `${found}/${totalSpiders} encontradas`, show: totalSpiders > 0, action: () => Extras.spiderInfo() },
      { id: "trivia", icon: "🏅", label: "Trivia", show: U.list(TRIVIA).length > 0, action: () => { Modal.close("ov-backpack"); U.scrollTo("#trivia"); } },
      { id: "bonus", icon: yes ? "💿" : "🔒", label: "Pistas bonus", meta: yes ? `${BONUS.length} canciones ocultas` : lockText, locked: !yes, show: BONUS.length > 0, action: () => { if (!yes) { U.toast(lockText, "🔒"); return; } Modal.close("ov-backpack"); U.scrollTo("#bonus"); } },
      { id: "letters", icon: yes ? "✉️" : "🔒", label: "Cartas", meta: yes ? `${Summit.lettersOpened()}/${LETTERS.length} abiertas` : lockText, locked: !yes, show: U.list(LETTERS).length > 0, action: () => Summit.openLetters() },
      { id: "bucket", icon: yes ? "📝" : "🔒", label: "Aventuras", meta: yes ? `${Summit.bucketDone()}/${ADVENTURES.length} vividas` : lockText, locked: !yes, show: U.list(ADVENTURES).length > 0, action: () => Summit.openBucket() },
      { id: "ticket", icon: yes ? "🎫" : "🔒", label: "Boleto", meta: yes ? "1 pase de montaña" : lockText, locked: !yes, show: !!(TICKET && U.has(TICKET.destination)), action: () => Summit.openTicket() },
    ].filter((i) => i.show);
  }

  function render() {
    const wrap = U.$("#inventory");
    const justUnlocked = App.isYes() && !Store.get("unlockSeen", false);
    const list = items();
    wrap.innerHTML = list.map((it) => `
      <button class="inv-item ${it.locked ? "locked" : ""} ${justUnlocked && ["bonus", "letters", "bucket", "ticket"].includes(it.id) ? "just-unlocked" : ""}"
        type="button" data-item="${it.id}" aria-label="${U.esc(it.label + (it.meta ? ", " + it.meta : ""))}" ${it.locked ? 'aria-disabled="true"' : ""}>
        <span class="inv-icon" aria-hidden="true">${it.icon}</span>
        <span class="inv-label">${U.esc(it.label)}</span>
        ${it.meta ? `<span class="inv-meta">${U.esc(it.meta)}</span>` : ""}
      </button>`).join("");
    U.$("#bp-sub").textContent = App.isYes()
      ? "La mochila brilla: hay cosas nuevas adentro 💜"
      : "Todo lo que llevas en la expedición.";
    U.$$(".inv-item", wrap).forEach((btn) => {
      btn.addEventListener("click", () => {
        const it = list.find((x) => x.id === btn.dataset.item);
        if (!it) return;
        if (it.locked) {
          btn.classList.remove("shake"); void btn.offsetWidth; btn.classList.add("shake");
          U.toast("Se abre en la cumbre…", "🔒");
          return;
        }
        it.action();
      });
    });
    if (justUnlocked) Store.set("unlockSeen", true);
  }

  function refreshBadge() {
    const badge = U.$("#backpack-badge");
    const fab = U.$("#btn-backpack");
    const glow = App.isYes() && !Store.get("unlockSeen", false);
    fab.classList.toggle("glow", glow);
    badge.hidden = !glow;
    badge.textContent = glow ? "!" : "";
  }

  function open() { render(); Modal.open("ov-backpack"); refreshBadge(); }

  function init() {
    U.$("#btn-backpack").addEventListener("click", open);
    document.addEventListener("click", (e) => {
      const t = e.target.closest('[data-open="backpack"]');
      if (t) open();
    });
    ["stamps", "spiders", "yes", "player", "letters", "bucket"].forEach((evt) =>
      Bus.on(evt, () => { refreshBadge(); if (!U.$("#ov-backpack").hidden) render(); }));
    refreshBadge();
  }
  return { init, open, render, refreshBadge };
})();

/* ---------- Hero: texts, counter and parallax ---------- */
const Hero = (() => {
  function applyConfig() {
    U.$$("[data-config]").forEach((el) => {
      const val = CONFIG[el.dataset.config];
      if (U.has(val)) el.textContent = val;
      else el.hidden = true;
    });
  }

  function counter() {
    const el = U.$("#counter");
    const raw = CONFIG.metOn;
    const start = raw ? new Date(raw.length <= 10 ? raw + "T00:00:00" : raw) : null;
    if (!start || isNaN(start)) { el.hidden = true; return; }
    const plural = (n, s, p) => `${n} ${n === 1 ? s : p}`;
    function tick() {
      let diff = Math.max(0, Date.now() - start.getTime());
      const days = Math.floor(diff / 86400000); diff -= days * 86400000;
      const hours = Math.floor(diff / 3600000); diff -= hours * 3600000;
      const mins = Math.floor(diff / 60000);
      el.innerHTML = `Llevamos <strong>${plural(days, "día", "días")}</strong>, <strong>${plural(hours, "hora", "horas")}</strong> y <strong>${plural(mins, "minuto", "minutos")}</strong> desde que te conocí`;
    }
    tick();
    setInterval(tick, 15000);
  }

  function parallax() {
    const hero = U.$(".hero");
    const layers = U.$$(".hero-mountains .layer");
    let ticking = false;
    function update() {
      ticking = false;
      const h = hero.offsetHeight || 1;
      const y = window.scrollY;
      if (y > h * 1.2) return;
      const p = U.clamp(y / h);
      hero.style.setProperty("--hp", p.toFixed(3));
      if (U.reducedMotion()) return;
      layers.forEach((l) => { l.style.transform = `translate3d(0, ${(y * parseFloat(l.dataset.depth)).toFixed(1)}px, 0)`; });
    }
    window.addEventListener("scroll", () => { if (!ticking) { ticking = true; requestAnimationFrame(update); } }, { passive: true });
    update();
  }

  function startButton() {
    U.$("#btn-start").addEventListener("click", () => {
      Player.unlock();
      Sfx.unlock();
      Store.set("started", true);
      U.scrollTo("#route");
    });
    const side = U.$("#link-trails");
    const hasSide = U.list(PLACES).length > 0 || U.list(TRIVIA).length > 0;
    if (!hasSide) side.hidden = true;
  }

  return { applyConfig, init() { counter(); parallax(); startButton(); } };
})();

/* ---------- Global mute ---------- */
function initMute() {
  const btn = U.$("#btn-mute");
  function sync() {
    const m = App.isMuted();
    btn.textContent = m ? "🔇" : "🔊";
    btn.setAttribute("aria-pressed", String(m));
    btn.setAttribute("aria-label", m ? "Activar sonido" : "Silenciar todo");
    Player.setMuted(m);
  }
  btn.addEventListener("click", () => { Store.set("muted", !App.isMuted()); sync(); });
  sync();
}

/* ---------- Hidden reset: ?reset=1 ---------- */
function checkReset() {
  try {
    const params = new URLSearchParams(location.search);
    if (params.get("reset") === "1") {
      Store.clear();
      params.delete("reset");
      const q = params.toString();
      history.replaceState(null, "", location.pathname + (q ? "?" + q : "") + location.hash);
      return true;
    }
  } catch (e) { /* ok */ }
  return false;
}

/* ---------- Boot ---------- */
(function boot() {
  const wasReset = checkReset();
  document.documentElement.classList.add("js");
  if (U.reducedMotion()) document.documentElement.classList.add("reduced");

  Hero.applyConfig();
  Modal.init();
  Player.init();
  Route.init();
  Extras.init();
  Summit.init();
  Backpack.init();
  Hero.init();
  initMute();

  // Recompute the trail once fonts and images have loaded
  const relayout = () => Route.layout();
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(relayout).catch(() => {});
  window.addEventListener("load", relayout);
  let rt;
  window.addEventListener("resize", () => { clearTimeout(rt); rt = setTimeout(relayout, 150); });

  // Unlock audio on the first tap anywhere
  document.addEventListener("pointerdown", () => Sfx.unlock(), { once: true });

  if (wasReset) setTimeout(() => U.toast("Aventura reiniciada: todo limpio ✨", "🧹"), 400);
})();
