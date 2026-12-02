/* =====================================================================
   summit.js — the summit (letter-by-letter message + the question),
   the celebration and what unlocks afterwards: letters, bucket list, ticket.
   ===================================================================== */

const Summit = (() => {
  const CONFETTI_JS = "https://cdn.jsdelivr.net/npm/canvas-confetti@1.9.3/dist/confetti.browser.min.js";
  const HTML2CANVAS_JS = "https://cdn.jsdelivr.net/npm/html2canvas@1.4.1/dist/html2canvas.min.js";
  const PALETTE = ["#7b4bb3", "#b48be8", "#d7263d", "#1f4e9c", "#f2a65a", "#f7d08a", "#f5f0ff"];
  let typed = false;

  /* ---------- Letter-by-letter message ---------- */
  function typeMessage() {
    if (typed) return;
    typed = true;
    const el = U.$("#summit-message");
    const text = CONFIG.finalMessage || "";
    const reveal = () => {
      const q = U.$("#summit-question");
      q.hidden = false;
      requestAnimationFrame(() => q.classList.add("show"));
    };
    if (App.isYes()) { el.textContent = text; showAfter(false); return; }
    if (!U.has(text) || U.reducedMotion()) { el.textContent = text; reveal(); return; }
    el.textContent = "";
    el.classList.add("typing");
    const chars = Array.from(text);
    let i = 0;
    const tick = () => {
      i++;
      el.textContent = chars.slice(0, i).join("");
      if (i < chars.length) {
        const c = chars[i - 1];
        setTimeout(tick, /[.,!?…]/.test(c) ? 260 : 42);
      } else {
        el.classList.remove("typing");
        setTimeout(reveal, 500);
      }
    };
    // Tapping the message finishes it at once
    el.addEventListener("click", () => { i = chars.length - 1; }, { once: true });
    setTimeout(tick, 400);
  }

  /* ---------- Answers ---------- */
  function onThink() {
    const m = U.$("#think-message");
    m.textContent = CONFIG.thinkMessage || "Tómate tu tiempo 💜";
    m.hidden = false;
    m.classList.remove("pop"); void m.offsetWidth; m.classList.add("pop");
    U.$("#btn-think").textContent = "Sigo explorando 🧭";
    U.$("#btn-think").onclick = () => U.scrollTo(U.$("#trails").hidden ? "#route" : "#trails");
  }

  function onYes() {
    if (!App.isYes()) Store.set("yes", U.todayISO());
    Bus.emit("yes", true);
    celebrate();
    showAfter(true);
    if (U.has(CONFIG.yesSong)) Player.playSpecial(CONFIG.yesSong, CONFIG.yesSongStartSeconds);
    setTimeout(() => U.toast("Se desbloquearon cosas en tu mochila 🎒", "✨"), 3200);
  }

  function showAfter(animate) {
    const q = U.$("#summit-question");
    q.hidden = true;
    const after = U.$("#summit-after");
    U.$("#adventure-date").textContent = U.formatDate(App.yesDate());
    after.hidden = false;
    requestAnimationFrame(() => after.classList.add("show"));
    if (!animate) after.classList.add("instant");
    U.$("#summit").classList.add("said-yes");
    Route.showBonus();
    Backpack.refreshBadge();
    setTimeout(() => Route.layout(), 60);
  }

  /* ---------- Celebration ---------- */
  function celebrate() {
    Sfx.win();
    const reduced = U.reducedMotion();
    U.loadScript(CONFETTI_JS).then(() => {
      /* global confetti */
      if (typeof confetti !== "function") return;
      if (reduced) { confetti({ particleCount: 80, spread: 80, origin: { y: 0.6 }, colors: PALETTE, disableForReducedMotion: false }); return; }
      const end = Date.now() + 2600;
      confetti({ particleCount: 140, spread: 100, startVelocity: 45, origin: { y: 0.65 }, colors: PALETTE });
      (function frame() {
        confetti({ particleCount: 4, angle: 60, spread: 60, origin: { x: 0, y: 0.7 }, colors: PALETTE });
        confetti({ particleCount: 4, angle: 120, spread: 60, origin: { x: 1, y: 0.7 }, colors: PALETTE });
        if (Date.now() < end) requestAnimationFrame(frame);
      })();
    }).catch(() => { /* offline: the web and the stars remain */ });
    if (reduced) return;
    weaveWeb();
    shootingStars();
  }

  function weaveWeb() {
    const w = window.innerWidth, h = window.innerHeight;
    const cx = w / 2, cy = h * 0.42;
    const R = Math.hypot(w, h) * 0.6;
    const spokes = 14;
    let d = "";
    for (let k = 0; k < spokes; k++) {
      const a = (k / spokes) * Math.PI * 2;
      d += `M${cx} ${cy} L${(cx + Math.cos(a) * R).toFixed(1)} ${(cy + Math.sin(a) * R).toFixed(1)} `;
    }
    let rings = "";
    for (let r = 40; r < R; r *= 1.38) {
      let p = "";
      for (let k = 0; k <= spokes; k++) {
        const a = (k / spokes) * Math.PI * 2;
        const a0 = ((k - 0.5) / spokes) * Math.PI * 2;
        const x = cx + Math.cos(a) * r, y = cy + Math.sin(a) * r;
        const qx = cx + Math.cos(a0) * r * 0.86, qy = cy + Math.sin(a0) * r * 0.86;
        p += k === 0 ? `M${x.toFixed(1)} ${y.toFixed(1)} ` : `Q${qx.toFixed(1)} ${qy.toFixed(1)} ${x.toFixed(1)} ${y.toFixed(1)} `;
      }
      rings += `<path class="weave-ring" d="${p}" pathLength="100" style="--delay:${(0.5 + r / R).toFixed(2)}s"/>`;
    }
    const div = document.createElement("div");
    div.className = "weave";
    div.innerHTML = `<svg viewBox="0 0 ${w} ${h}" width="${w}" height="${h}"><path class="weave-spokes" d="${d}" pathLength="100"/>${rings}</svg>`;
    U.$("#web-layer").appendChild(div);
    setTimeout(() => div.classList.add("fade"), 4200);
    setTimeout(() => div.remove(), 5600);
  }

  function shootingStars() {
    const layer = U.$("#web-layer");
    for (let k = 0; k < 6; k++) {
      setTimeout(() => {
        const s = document.createElement("span");
        s.className = "shooting-star";
        s.style.left = `${10 + Math.random() * 70}%`;
        s.style.top = `${Math.random() * 35}%`;
        layer.appendChild(s);
        setTimeout(() => s.remove(), 1600);
      }, 600 + k * 520);
    }
  }

  /* ---------- Letters ---------- */
  const opened = () => Store.get("letters", []);
  function openLetters() {
    if (!App.isYes()) { U.toast("Se abre en la cumbre…", "🔒"); return; }
    const wrap = U.$("#envelopes");
    const o = new Set(opened());
    wrap.innerHTML = U.list(LETTERS).map((c, i) => `
      <button class="envelope ${o.has(i) ? "was-opened" : ""}" type="button" data-i="${i}" aria-label="${U.esc(c.openWhen)}${o.has(i) ? " (ya abierta)" : ""}">
        <span class="env-body"></span>
        <span class="env-letter" aria-hidden="true"></span>
        <span class="env-flap"></span>
        <span class="env-seal" aria-hidden="true">${i % 2 ? "🕸" : "♥"}</span>
        <span class="env-label">${U.esc(c.openWhen)}</span>
        ${o.has(i) ? '<span class="env-opened">✓ Abierta</span>' : ""}
      </button>`).join("");
    U.$$(".envelope", wrap).forEach((b) => b.addEventListener("click", () => {
      const i = Number(b.dataset.i);
      b.classList.add("opening");
      Sfx.pop();
      setTimeout(() => {
        showLetter(i);
        const list = new Set(opened()); list.add(i);
        Store.set("letters", Array.from(list));
        Bus.emit("letters");
        b.classList.remove("opening");
        b.classList.add("was-opened");
        if (!b.querySelector(".env-opened")) b.insertAdjacentHTML("beforeend", '<span class="env-opened">✓ Abierta</span>');
      }, U.reducedMotion() ? 0 : 750);
    }));
    Modal.close("ov-backpack");
    Modal.open("ov-letters");
  }

  function showLetter(i) {
    const c = LETTERS[i];
    U.$("#letter-paper").innerHTML = `
      <h3 id="letter-title" class="letter-title">${U.esc(c.openWhen)}</h3>
      <p class="letter-text">${U.esc(c.text)}</p>
      ${U.has(CONFIG.myName) ? `<p class="letter-sign">— ${U.esc(CONFIG.myName)}</p>` : ""}`;
    Modal.open("ov-letter");
  }

  /* ---------- Bucket list ---------- */
  const done = () => Store.get("bucket", []);
  function openBucket() {
    if (!App.isYes()) { U.toast("Se abre en la cumbre…", "🔒"); return; }
    const ul = U.$("#bucket");
    const d = new Set(done());
    ul.innerHTML = U.list(ADVENTURES).map((a, i) => `
      <li><label class="bucket-item">
        <input type="checkbox" data-i="${i}" ${d.has(i) ? "checked" : ""}>
        <span class="bucket-box" aria-hidden="true"></span>
        <span class="bucket-text">${U.esc(a)}</span>
      </label></li>`).join("");
    U.$$("input", ul).forEach((inp) => inp.addEventListener("change", () => {
      const set = new Set(done());
      const i = Number(inp.dataset.i);
      if (inp.checked) { set.add(i); Sfx.star(); } else set.delete(i);
      Store.set("bucket", Array.from(set));
      Bus.emit("bucket");
    }));
    Modal.close("ov-backpack");
    Modal.open("ov-bucket");
  }

  /* ---------- Ticket ---------- */
  function ticketHtml() {
    const b = TICKET || {};
    const herName = U.has(CONFIG.herName) ? CONFIG.herName : "Exploradora";
    const myName = U.has(CONFIG.myName) ? CONFIG.myName : "";
    const serial = (App.yesDate() || U.todayISO()).replace(/-/g, "");
    let bars = "";
    for (let k = 0; k < 34; k++) bars += `<i style="width:${1 + ((k * 7) % 4)}px"></i>`;
    return `
      <div class="ticket" id="ticket">
        <div class="ticket-main">
          <div class="ticket-head">
            <span class="ticket-brand">⛰ PASE DE MONTAÑA</span>
            <span class="ticket-class">Clase: aventura</span>
          </div>
          <div class="ticket-route">
            <div class="tr-end"><small>Desde</small><strong>AQUÍ</strong></div>
            <div class="tr-line" aria-hidden="true"><span></span><em>🥾</em><span></span></div>
            <div class="tr-end tr-dest"><small>Hasta</small><strong>${U.esc(b.destination)}</strong></div>
          </div>
          <div class="ticket-fields">
            <div><small>Pasajera</small><b>${U.esc(herName)}</b></div>
            ${myName ? `<div><small>Acompañante</small><b>${U.esc(myName)}</b></div>` : ""}
            <div><small>Fecha</small><b>${U.esc(b.date || "Cuando tú digas")}</b></div>
            <div><small>Puerta</small><b>La que elijas</b></div>
            ${U.has(b.includes) ? `<div class="tf-wide"><small>Incluye</small><b>${U.esc(b.includes)}</b></div>` : ""}
          </div>
        </div>
        <div class="ticket-stub">
          <small>Admite</small><strong>2</strong>
          <small>Válido</small><strong class="stub-forever">siempre</strong>
          <div class="barcode" aria-hidden="true">${bars}</div>
          <span class="stub-serial">N° ${serial}</span>
        </div>
      </div>`;
  }

  function openTicket() {
    if (!App.isYes()) { U.toast("Se abre en la cumbre…", "🔒"); return; }
    U.$("#ticket-wrap").innerHTML = ticketHtml();
    U.$("#ticket-hint").hidden = true;
    Modal.close("ov-backpack");
    Modal.open("ov-ticket");
  }

  function downloadTicket() {
    const btn = U.$("#btn-ticket-download");
    const hint = U.$("#ticket-hint");
    btn.disabled = true;
    btn.textContent = "Preparando boleto…";
    U.loadScript(HTML2CANVAS_JS).then(() => {
      /* global html2canvas */
      return html2canvas(U.$("#ticket"), { backgroundColor: "#1a1530", scale: 2, useCORS: true, logging: false });
    }).then((canvas) => {
      const url = canvas.toDataURL("image/png");
      const a = document.createElement("a");
      a.href = url; a.download = "boleto-primera-aventura.png";
      document.body.appendChild(a); a.click(); a.remove();
      hint.hidden = false;
      hint.innerHTML = `Si no se descargó solo, mantén presionada la imagen y elige “Guardar imagen”.<img src="${url}" alt="Boleto para nuestra primera aventura">`;
    }).catch(() => {
      hint.hidden = false;
      hint.textContent = "No pude generar la imagen (¿sin internet?). Puedes tomarle captura de pantalla al boleto 📸";
    }).finally(() => {
      btn.disabled = false;
      btn.textContent = "Descargar boleto 📥";
    });
  }

  /* ---------- Init ---------- */
  function init() {
    U.$("#btn-yes").addEventListener("click", onYes);
    U.$("#btn-think").onclick = onThink;
    U.$("#btn-ticket-download").addEventListener("click", downloadTicket);

    const summit = U.$("#summit");
    if ("IntersectionObserver" in window) {
      const io = new IntersectionObserver((e) => {
        if (e[0].isIntersecting) { summit.classList.add("arrived"); typeMessage(); io.disconnect(); }
      }, { threshold: 0.35 });
      io.observe(summit);
    } else typeMessage();
    if (App.isYes()) { typed = true; U.$("#summit-message").textContent = CONFIG.finalMessage || ""; showAfter(false); }
  }

  return {
    init, openLetters, openBucket, openTicket,
    lettersOpened: () => opened().filter((i) => i < LETTERS.length).length,
    bucketDone: () => done().filter((i) => i < ADVENTURES.length).length,
  };
})();
