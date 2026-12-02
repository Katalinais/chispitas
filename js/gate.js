/* =====================================================================
   gate.js — entry gate. Before seeing anything, she types our date
   (CONFIG.gateCode, DDMM) on a little padlock. Once opened, her browser
   remembers it (Store "unlocked"); ?reset=1 asks again.
   The <head> script adds html.gated before first paint so nothing flashes.
   ===================================================================== */
(() => {
  const root = document.documentElement;
  const code = String(CONFIG.gateCode || "").replace(/\D/g, "");
  if (!code) { root.classList.remove("gated"); return; }   // gate disabled
  if (!root.classList.contains("gated")) return;            // already open, or local editor mode

  const n = code.length;
  const boxes = Array.from({ length: n }, (_, k) =>
    `${k === 2 && n === 4 ? '<span class="gate-slash" aria-hidden="true">/</span>' : ""}<input class="gate-digit" type="text" inputmode="numeric" autocomplete="off" maxlength="1" aria-label="Dígito ${k + 1} de ${n}">`).join("");

  const gate = document.createElement("div");
  gate.className = "gate";
  gate.setAttribute("role", "dialog");
  gate.setAttribute("aria-modal", "true");
  gate.setAttribute("aria-labelledby", "gate-title");
  gate.innerHTML = `
    <div class="gate-card">
      <svg class="gate-lock" viewBox="0 0 64 72" aria-hidden="true">
        <path class="gate-shackle" d="M18 32 V22 a14 14 0 0 1 28 0 V32" fill="none" stroke="currentColor" stroke-width="6" stroke-linecap="round"/>
        <rect x="8" y="30" width="48" height="38" rx="9" fill="currentColor"/>
        <circle cx="32" cy="46" r="5" fill="#1a1530"/><rect x="30" y="48" width="4" height="10" rx="2" fill="#1a1530"/>
      </svg>
      <p class="gate-kicker">Esta ruta tiene candado</p>
      <h1 class="gate-title" id="gate-title">Escribe nuestra fecha</h1>
      <form class="gate-form" novalidate>
        <div class="gate-digits">${boxes}</div>
        <p class="gate-msg" aria-live="polite"></p>
        ${U.has(CONFIG.gateHint) ? `<p class="gate-hint">${U.esc(CONFIG.gateHint)}</p>` : ""}
      </form>
    </div>`;
  document.body.appendChild(gate);

  const inputs = Array.from(gate.querySelectorAll(".gate-digit"));
  const msg = gate.querySelector(".gate-msg");
  const value = () => inputs.map((i) => i.value).join("");
  setTimeout(() => inputs[0].focus(), 300);

  function fill(from, digits) {
    digits.split("").forEach((d, k) => { if (inputs[from + k]) inputs[from + k].value = d; });
    const next = inputs.find((i) => !i.value) || inputs[n - 1];
    next.focus();
    if (value().length === n) check();
  }

  inputs.forEach((inp, k) => {
    inp.addEventListener("input", () => {
      const digits = inp.value.replace(/\D/g, "");
      inp.value = "";
      gate.classList.remove("wrong");
      msg.textContent = "";
      if (digits) fill(k, digits);
    });
    inp.addEventListener("keydown", (e) => {
      if (e.key === "Backspace" && !inp.value && k > 0) { inputs[k - 1].value = ""; inputs[k - 1].focus(); e.preventDefault(); }
      if (e.key === "ArrowLeft" && k > 0) inputs[k - 1].focus();
      if (e.key === "ArrowRight" && k < n - 1) inputs[k + 1].focus();
    });
    inp.addEventListener("paste", (e) => {
      e.preventDefault();
      fill(0, (e.clipboardData.getData("text") || "").replace(/\D/g, "").slice(0, n));
    });
    inp.addEventListener("focus", () => inp.select());
  });
  gate.querySelector("form").addEventListener("submit", (e) => { e.preventDefault(); check(); });

  function check() {
    if (value() === code) return unlock();
    gate.classList.remove("wrong"); void gate.offsetWidth; gate.classList.add("wrong");
    msg.textContent = "Casi… intenta otra vez";
    try { navigator.vibrate && navigator.vibrate([40, 40, 40]); } catch (e) { /* ok */ }
    setTimeout(() => { inputs.forEach((i) => { i.value = ""; }); inputs[0].focus(); }, 650);
  }

  function unlock() {
    Store.set("unlocked", true);
    inputs.forEach((i) => { i.blur(); i.disabled = true; });
    msg.textContent = "";
    gate.classList.add("opening");
    try { Sfx.unlock(); Sfx.win(); } catch (e) { /* sounds are optional */ }
    const done = () => {
      root.classList.remove("gated");
      gate.remove();
      window.scrollTo(0, 0);
      Route.layout();
    };
    U.reducedMotion() ? done() : setTimeout(done, 1500);
  }
})();
