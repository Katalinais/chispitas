/* =====================================================================
   quote.js — each camp's favorite line, drawn as a notebook note.
   - Short: big handwriting. Medium: a bit smaller. Long: a folded note
     that can be unfolded.
   - While the line plays (Spotify or an own mp3), its words get "inked"
     in time with the song, following startSeconds → endSeconds and lineTimes.
   - In the Radio, long lines scroll up slowly like credits.
   ===================================================================== */
const Quote = (() => {
  const MEDIUM = 80;  // up to here: big handwriting
  const LONG = 170;   // from here on: folded note

  const clean = (t) => String(t || "").replace(/\s+/g, " ").trim();
  const sizeClass = (t) => (t.length <= MEDIUM ? "q-s" : t.length <= LONG ? "q-m" : "q-l");

  /* Second at which each word is sung.
     With c.lineTimes ([second, word index] per lyric line, taken from synced lyrics):
     inside each line, words are spread by their length at a singing pace,
     without stretching across the pauses between lines.
     Without lineTimes: words are spread evenly between startSeconds and endSeconds. */
  const SEC_PER_LETTER = 0.085, SEC_PER_LINE = 0.4;
  function wordTimes(c, list) {
    const start = Number(c.startSeconds) || 0, end = Number(c.endSeconds) || 0;
    const anchors = Array.isArray(c.lineTimes) && c.lineTimes.length
      ? c.lineTimes.map(([s, w]) => [Number(s), Math.min(Math.max(0, w | 0), list.length - 1)]).sort((a, b) => a[1] - b[1])
      : [[start, 0]];
    const out = new Array(list.length);
    anchors.forEach(([t0, w0], k) => {
      const w1 = k + 1 < anchors.length ? anchors[k + 1][1] : list.length;
      const tNext = k + 1 < anchors.length ? anchors[k + 1][0] : end;
      const seg = list.slice(w0, w1);
      const letters = seg.reduce((n, w) => n + w.length, 0) || 1;
      const gap = Math.max(0.3, tNext - t0);
      const dur = anchors.length > 1 || c.lineTimes ? Math.min(gap * 0.92, letters * SEC_PER_LETTER + SEC_PER_LINE) : gap;
      let acc = 0;
      seg.forEach((w, j) => { out[w0 + j] = t0 + dur * (acc / letters); acc += w.length; });
    });
    return out;
  }
  function words(c, t) {
    const list = t.split(" ");
    const times = wordTimes(c, list);
    return list.map((w, k) => `<span class="w" data-t="${times[k].toFixed(2)}">${U.esc(w)}</span>`).join(" ");
  }

  function html(c, i) {
    const t = clean(c.favoriteLine);
    if (!t) return "";
    const isLong = t.length > LONG;
    return `
        <blockquote class="fav-quote ${sizeClass(t)} ${isLong ? "folded" : ""}" data-i="${i}">
          <span class="tape" aria-hidden="true"></span>
          <div class="fq-body"><p>${words(c, t)}</p></div>
          <svg class="fq-heart" viewBox="0 0 40 36" aria-hidden="true"><path d="M20 33 C 6 22 2 15 4 9 C 6 3 14 2 20 10 C 26 2 34 3 36 9 C 38 15 34 22 20 33Z"/></svg>
          ${isLong ? `<button class="fq-unfold" type="button" aria-expanded="false">✎ Desdoblar la nota</button>` : ""}
        </blockquote>`;
  }

  /* ---------- Fold / unfold ---------- */
  function setOpen(q, open) {
    const body = q.querySelector(".fq-body");
    const btn = q.querySelector(".fq-unfold");
    if (!btn || q.classList.contains("open") === open) return;
    body.style.maxHeight = body.scrollHeight + "px";
    void body.offsetHeight; // force a starting point so the transition runs
    q.classList.toggle("open", open);
    btn.setAttribute("aria-expanded", String(open));
    btn.textContent = open ? "✎ Doblar la nota" : "✎ Desdoblar la nota";
    if (!open) body.style.maxHeight = "";
    const done = () => { if (open) body.style.maxHeight = "none"; Route.layout(); };
    U.reducedMotion() ? done() : setTimeout(done, 650);
  }

  /* ---------- Ink synced with the song ---------- */
  let last = null;
  function sync(st) {
    const i = typeof st.current === "number" ? st.current : null;
    if (last !== null && last !== i) reset(last);
    last = i;
    if (i === null || !st.absolute) return;
    const q = document.querySelector(`.fav-quote[data-i="${i}"]`);
    const c = TRACKS[i];
    const start = Number(c.startSeconds) || 0, end = Number(c.endSeconds) || 0;
    if (!q || end <= start) return;
    // The note is in "singing" mode from the short lead-in (1.5 s before) until the line ends
    if (st.time < start - 1.5) { reset(i); return; }
    if (st.time > end + 0.3) {
      if (q.classList.contains("singing")) { q.classList.remove("singing"); q.classList.add("sung"); }
      q.querySelectorAll(".w.now").forEach((w) => w.classList.remove("now"));
      return;
    }
    if (!st.playing && !q.classList.contains("singing")) return;
    if (!q.classList.contains("singing")) {
      q.classList.remove("sung");
      q.classList.add("singing");
      if (q.classList.contains("folded")) setOpen(q, true);
    }
    const ws = q.querySelectorAll(".w");
    let cur = -1;
    ws.forEach((w, k) => { const on = Number(w.dataset.t) <= st.time; w.classList.toggle("inked", on); if (on) cur = k; });
    ws.forEach((w, k) => w.classList.toggle("now", k === cur));
  }
  function reset(i) {
    const q = document.querySelector(`.fav-quote[data-i="${i}"]`);
    if (!q) return;
    q.classList.remove("singing");
    q.querySelectorAll(".w.inked, .w.now").forEach((w) => w.classList.remove("inked", "now"));
  }

  /* ---------- Radio display ---------- */
  function fitLcd(el) {
    el.classList.remove("roll");
    el.style.removeProperty("--dist");
    requestAnimationFrame(() => {
      const box = el.parentElement;
      const extra = el.scrollHeight - box.clientHeight + 16;
      if (extra <= 0) return;
      el.style.setProperty("--dist", `-${extra}px`);
      el.style.setProperty("--dur", `${Math.max(8, el.textContent.length / 11)}s`);
      el.classList.add("roll");
    });
  }

  let attached = false;
  function attach(root) {
    root.querySelectorAll(".fq-unfold").forEach((b) => b.addEventListener("click", () => {
      const q = b.closest(".fav-quote");
      setOpen(q, !q.classList.contains("open"));
    }));
    if (attached) return;
    attached = true;
    Bus.on("player", sync);
  }

  return { html, attach, fitLcd };
})();
