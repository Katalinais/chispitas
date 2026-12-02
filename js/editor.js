/* =====================================================================
   editor.js — local content editor. Open the page with ?edit=1 on the
   local dev server (npm run dev) to edit every text of js/data.js from a
   side panel. "Guardar" writes the changes straight into js/data.js.
   It never activates on the deployed site (no /api/content there and
   only localhost hostnames are allowed). The UI is in Spanish (for the author).
   ===================================================================== */
(() => {
  const LOCAL = ["127.0.0.1", "localhost", "[::1]"].includes(location.hostname);
  if (!LOCAL || !new URLSearchParams(location.search).has("edit")) return;

  const API = "/api/content";
  const HEADERS = { "x-editor": "1" };
  const KEEP = "editor-state"; // sessionStorage: scroll + open sections across the reload after saving

  /* Which fields to show, with Spanish labels. Paths/URLs/timings are left out on purpose. */
  const CONFIG_LABELS = {
    herName: "Su nombre", myName: "Mi nombre", herNickname: "Su apodo", metOn: "Nos conocimos (AAAA-MM-DDTHH:MM)",
    heroTitle: "Título de la portada", heroSubtitle: "Subtítulo de la portada", summitAltitude: "Altitud de la cumbre",
    finalMessage: "Mensaje final (antes de la pregunta)", finalQuestion: "La pregunta", yesMessage: "Mensaje después del sí",
    thinkMessage: "Mensaje de “necesito pensarlo”", spiderSecretMessage: "Mensaje secreto de las arañitas",
    initials: "Iniciales en el corazón", initialsCaption: "Frase debajo de las iniciales", fourText: "Texto de “¿Por qué el 4?”",
    gateCode: "Clave de entrada (4 dígitos, DDMM)", gateHint: "Pista de la clave",
  };
  const SONG_LABELS = { moment: "Cuándo / qué estaba pasando", why: "Por qué me recuerda a ti", favoriteLine: "Frase favorita" };
  const BONUS_LABELS = { title: "Canción", artist: "Artista", ...SONG_LABELS };
  const SECTIONS = [
    { id: "CONFIG", title: "Datos y mensajes", pick: (p) => CONFIG_LABELS[p[1]] },
    { id: "SONGS", title: "Campamentos", group: true, pick: (p) => SONG_LABELS[p[2]] },
    { id: "BONUS_SONGS", title: "Pistas bonus", group: true, pick: (p) => BONUS_LABELS[p[2]] },
    { id: "CAMPFIRE_REASONS", title: "Fogata (cosas que me gustan de ti)", pick: (p) => `Chispa ${p[1] + 1}` },
    { id: "CONSTELLATION", title: "Constelación (recuerdos)", pick: (p) => `Recuerdo ${p[1] + 1} · ${p[2] === "title" ? "título" : "detalle"}` },
    { id: "PLACES", title: "Mapa", pick: (p) => ({ name: `Lugar ${p[1] + 1} · nombre`, note: `Lugar ${p[1] + 1} · nota` })[p[2]] },
    { id: "LETTERS", title: "Cartas “Ábrela cuando…”", pick: (p) => ({ openWhen: `Carta ${p[1] + 1} · ábrela cuando`, text: `Carta ${p[1] + 1} · texto` })[p[2]] },
    { id: "ADVENTURES", title: "Aventuras pendientes", pick: (p) => `Aventura ${p[1] + 1}` },
    { id: "TICKET", title: "Boleto", pick: (p) => ({ destination: "Destino", date: "Fecha", includes: "Incluye" })[p[1]] },
    { id: "TRIVIA", title: "Trivia", pick: (p) => p[2] === "question" ? `Pregunta ${p[1] + 1}` : p[2] === "options" ? `Pregunta ${p[1] + 1} · opción ${p[3] + 1}` : null },
    { id: "SPIDER_NOTES", title: "Mensajitos de las arañitas", pick: (p) => `Arañita ${p[1] + 1}` },
  ];

  const key = (path) => path.join(".");
  const isPending = (v) => /^\s*\[.*\]\s*$/s.test(v) || !v.trim();
  const original = new Map();
  const changed = new Map();

  /* ---------- Panel ---------- */
  const fab = document.createElement("button");
  fab.className = "ed-fab";
  fab.type = "button";
  fab.textContent = "✎ Editar textos";
  const panel = document.createElement("aside");
  panel.className = "ed-panel";
  panel.setAttribute("aria-label", "Editor de textos");
  panel.innerHTML = `
    <header class="ed-head">
      <strong>Editor de textos</strong>
      <span class="ed-hint">Se guarda en js/data.js</span>
      <button class="ed-close" type="button" aria-label="Cerrar">✕</button>
      <input class="ed-search" type="search" placeholder="Buscar… (ej: fogata, Tanto, carta)">
      <label class="ed-only"><input type="checkbox" class="ed-pending"> Solo lo pendiente</label>
    </header>
    <div class="ed-body"><p class="ed-msg">Cargando…</p></div>
    <footer class="ed-foot">
      <span class="ed-status" aria-live="polite"></span>
      <button class="ed-discard" type="button" disabled>Descartar</button>
      <button class="ed-save" type="button" disabled>Guardar</button>
    </footer>`;
  document.body.append(fab, panel);
  document.documentElement.classList.add("editing");

  const body = panel.querySelector(".ed-body");
  const saveBtn = panel.querySelector(".ed-save");
  const discardBtn = panel.querySelector(".ed-discard");
  const status = panel.querySelector(".ed-status");
  const open = (v) => { panel.classList.toggle("open", v); fab.hidden = v; };
  fab.addEventListener("click", () => open(true));
  panel.querySelector(".ed-close").addEventListener("click", () => open(false));

  function refreshFooter() {
    const n = changed.size;
    saveBtn.disabled = discardBtn.disabled = !n;
    saveBtn.textContent = n ? `Guardar (${n})` : "Guardar";
    status.textContent = n ? "Cambios sin guardar" : "";
  }

  function fieldHtml(f, label) {
    const k = key(f.path);
    const long = f.value.length > 60 || /why|text|Message|Line|note|fourText/i.test(String(f.path[f.path.length - 1]));
    const warn = f.path[2] === "favoriteLine"
      ? `<small class="ed-warn">Si cambias la frase, sus tiempos (lineTimes) hay que volver a sincronizarlos.</small>` : "";
    return `<label class="ed-field ${isPending(f.value) ? "pending" : ""}" data-k="${U.esc(k)}">
        <span class="ed-label">${U.esc(label)}${isPending(f.value) ? ' <em>pendiente</em>' : ""}</span>
        <textarea rows="${long ? 3 : 1}" spellcheck="true">${U.esc(f.value)}</textarea>${warn}
      </label>`;
  }

  function render(fields) {
    const html = SECTIONS.map((sec) => {
      const items = fields.filter((f) => f.path[0] === sec.id).map((f) => ({ f, label: sec.pick(f.path) })).filter((x) => x.label);
      if (!items.length) return "";
      let inner;
      if (sec.group) {
        const byIdx = new Map();
        items.forEach((x) => { const i = x.f.path[1]; if (!byIdx.has(i)) byIdx.set(i, []); byIdx.get(i).push(x); });
        inner = Array.from(byIdx, ([i, xs]) => {
          const track = sec.id === "SONGS" ? SONGS[i] : BONUS_SONGS[i];
          const anchor = sec.id === "SONGS" ? `#camp-${i + 1}` : `#bonus-${i + 1}`;
          const pend = xs.filter((x) => isPending(x.f.value)).length;
          return `<details class="ed-group" data-id="${sec.id}.${i}">
              <summary>${sec.id === "SONGS" ? `${i + 1}. ` : ""}${U.esc(track ? track.title : `#${i + 1}`)}${pend ? ` <em>${pend} pendiente${pend > 1 ? "s" : ""}</em>` : ""}
                <button class="ed-go" type="button" data-go="${anchor}">ir ↗</button></summary>
              ${xs.map((x) => fieldHtml(x.f, x.label)).join("")}
            </details>`;
        }).join("");
      } else {
        inner = items.map((x) => fieldHtml(x.f, x.label)).join("");
      }
      const pend = items.filter((x) => isPending(x.f.value)).length;
      return `<details class="ed-section" data-id="${sec.id}">
          <summary>${U.esc(sec.title)}${pend ? ` <em>${pend} pendiente${pend > 1 ? "s" : ""}</em>` : ""}</summary>${inner}</details>`;
    }).join("");
    body.innerHTML = html || `<p class="ed-msg">No encontré textos para editar.</p>`;

    body.querySelectorAll(".ed-field").forEach((label) => {
      const ta = label.querySelector("textarea");
      const k = label.dataset.k;
      const grow = () => { ta.style.height = "auto"; ta.style.height = ta.scrollHeight + 2 + "px"; };
      ta.addEventListener("input", () => {
        if (ta.value === original.get(k)) changed.delete(k); else changed.set(k, ta.value);
        label.classList.toggle("dirty", changed.has(k));
        grow();
        refreshFooter();
      });
      requestAnimationFrame(grow);
    });
    body.querySelectorAll(".ed-go").forEach((b) => b.addEventListener("click", (e) => {
      e.preventDefault();
      const el = document.querySelector(b.dataset.go);
      if (!el) return;
      if (window.innerWidth < 900) open(false);
      el.classList.add("shown");
      el.scrollIntoView({ behavior: "smooth", block: "start" });
    }));
  }

  /* ---------- Search / pending filter ---------- */
  const search = panel.querySelector(".ed-search");
  const onlyPending = panel.querySelector(".ed-pending");
  function filter() {
    const q = search.value.trim().toLowerCase();
    const pendOnly = onlyPending.checked;
    body.querySelectorAll(".ed-field").forEach((f) => {
      const text = (f.textContent + " " + f.querySelector("textarea").value + " " + (f.closest("details")?.querySelector("summary")?.textContent || "")).toLowerCase();
      f.hidden = (q && !text.includes(q)) || (pendOnly && !f.classList.contains("pending"));
    });
    body.querySelectorAll("details").forEach((d) => {
      const any = d.querySelector(".ed-field:not([hidden])");
      d.hidden = !any;
      if ((q || pendOnly) && any) d.open = true;
    });
  }
  search.addEventListener("input", filter);
  onlyPending.addEventListener("change", filter);

  /* ---------- Save / discard ---------- */
  saveBtn.addEventListener("click", async () => {
    const changes = Array.from(changed, ([k, value]) => ({ path: k.split(".").map((p) => (/^\d+$/.test(p) ? Number(p) : p)), value }));
    saveBtn.disabled = true;
    status.textContent = "Guardando…";
    try {
      const r = await fetch(API, { method: "POST", headers: { ...HEADERS, "content-type": "application/json" }, body: JSON.stringify({ changes }) });
      const d = await r.json();
      if (!r.ok) throw new Error(d.error || r.status);
      const openIds = Array.from(body.querySelectorAll("details[open]"), (d) => d.dataset.id);
      sessionStorage.setItem(KEEP, JSON.stringify({ y: window.scrollY, open: openIds, panel: true, bodyY: body.scrollTop }));
      changed.clear();
      location.reload();
    } catch (e) {
      status.textContent = `No se pudo guardar: ${e.message}`;
      saveBtn.disabled = false;
    }
  });
  discardBtn.addEventListener("click", () => {
    changed.clear();
    body.querySelectorAll(".ed-field").forEach((f) => {
      const ta = f.querySelector("textarea");
      ta.value = original.get(f.dataset.k);
      f.classList.remove("dirty");
      ta.dispatchEvent(new Event("input"));
    });
    refreshFooter();
  });
  window.addEventListener("beforeunload", (e) => { if (changed.size) { e.preventDefault(); e.returnValue = ""; } });

  /* ---------- Load ---------- */
  fetch(API, { headers: HEADERS, cache: "no-store" })
    .then((r) => (r.ok ? r.json() : Promise.reject(new Error(r.status))))
    .then(({ fields }) => {
      fields.forEach((f) => original.set(key(f.path), f.value));
      render(fields);
      const kept = JSON.parse(sessionStorage.getItem(KEEP) || "null");
      sessionStorage.removeItem(KEEP);
      if (kept) {
        kept.open.forEach((id) => { const d = body.querySelector(`details[data-id="${id}"]`); if (d) d.open = true; });
        if (kept.panel) open(true);
        requestAnimationFrame(() => { body.scrollTop = kept.bodyY || 0; window.scrollTo(0, kept.y || 0); });
        status.textContent = "Guardado ✓";
        setTimeout(() => { if (!changed.size) status.textContent = ""; }, 2500);
      }
    })
    .catch(() => {
      body.innerHTML = `<p class="ed-msg">El editor necesita el servidor local: corre <code>npm run dev</code> y abre <code>http://127.0.0.1:8765/?edit=1</code>.</p>`;
    });
})();
