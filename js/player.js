/* =====================================================================
   player.js — a single <audio> for the whole page (so two songs never play
   at once), the Spotify full-song engine, a mini player per camp, Deezer
   previews as fallback, and the Midnight Radio.
   ===================================================================== */

/* All tracks: the main route first, then the bonus ones (indexes >= SONGS.length). */
const BONUS = typeof BONUS_SONGS !== "undefined" && Array.isArray(BONUS_SONGS) ? BONUS_SONGS : [];
const TRACKS = SONGS.concat(BONUS);
const isBonus = (i) => i >= SONGS.length;

/* ---------- Deezer: "listen to the full song" link and fallback preview ----------
   Used when a song has no own mp3 and Spotify is not available (e.g. on phones):
   plays Deezer's official 30 s preview. */
const Deezer = (() => {
  const trackId = (raw) => {
    const m = U.has(raw) && String(raw).match(/deezer\.com\/(?:[a-z]{2}\/)?track\/(\d+)/);
    return m ? m[1] : null;
  };
  function mount(el, i, id, c) {
    el.hidden = false;
    el.innerHTML = `<button class="btn btn-embed" type="button">▶ Escuchar aquí <small>(Deezer · muestra)</small></button>`;
    el.querySelector("button").addEventListener("click", () => {
      Player.pause();
      el.innerHTML = `<div class="embed embed-deezer"><iframe src="https://widget.deezer.com/widget/dark/track/${id}" height="150" loading="lazy" title="${U.esc(c.title)}" allow="encrypted-media; clipboard-write"></iframe></div>`;
    });
  }
  let seq = 0;
  // Official 30 s preview (mp3). The URL expires after a few hours, so it is fetched on every page load.
  // Deezer's API has no CORS, hence JSONP.
  function preview(id) {
    return new Promise((res, rej) => {
      const cb = `__dzcb${++seq}`;
      const s = document.createElement("script");
      const done = (v, err) => { clearTimeout(t); delete window[cb]; s.remove(); err ? rej(err) : res(v); };
      const t = setTimeout(() => done(null, new Error("timeout")), 10000);
      window[cb] = (d) => (d && d.preview ? done(d.preview) : done(null, new Error("no preview")));
      s.onerror = () => done(null, new Error("load failed"));
      s.src = `https://api.deezer.com/track/${id}?output=jsonp&callback=${cb}`;
      document.head.appendChild(s);
    });
  }
  return { trackId, mount, preview, url: (raw) => { const id = trackId(raw); return id ? `https://www.deezer.com/track/${id}` : null; } };
})();

/* ---------- Spotify (desktop only): full song, jumping right to the line ----------
   Uses the Web Playback SDK with the owner's Premium account. The token comes from
   the Vercel Function in api/spotify-token.js, which keeps credentials in
   environment variables (see README). Spotify does not allow this player on
   mobile browsers, so phones fall back to Deezer. */
const SpotifySDK = (() => {
  const TOKEN_URL = (typeof CONFIG !== "undefined" && CONFIG.spotifyTokenUrl) || "/api/spotify-token";
  const mobile = /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent) || (navigator.maxTouchPoints > 1 && /Mac/.test(navigator.platform));
  const st = { playing: false, pos: 0, dur: 0 };
  let player = null, deviceId = null, token = null, tokenExp = 0, readyP = null, endAt = null, poll = null;
  const hooks = { change() {}, end() {} };

  const trackId = (raw) => {
    const m = U.has(raw) && String(raw).match(/(?:open\.spotify\.com\/(?:intl-[a-z]+\/)?track\/|spotify:track:)([A-Za-z0-9]{22})/);
    return m ? m[1] : null;
  };

  async function getToken() {
    if (token && tokenExp - Date.now() > 60000) return token;
    const r = await fetch(TOKEN_URL, { cache: "no-store" });
    if (!r.ok) throw new Error("token " + r.status);
    const d = await r.json();
    token = d.access_token;
    tokenExp = Date.now() + (d.expires_in || 3600) * 1000;
    return token;
  }

  function init() {
    if (readyP) return readyP;
    if (mobile || !/^https?:$/.test(location.protocol)) { readyP = Promise.reject(new Error("no disponible")); readyP.catch(() => {}); return readyP; }
    readyP = getToken().then(() => new Promise((res, rej) => {
      const t = setTimeout(() => rej(new Error("timeout")), 15000);
      window.onSpotifyWebPlaybackSDKReady = () => {
        player = new window.Spotify.Player({
          name: "La ruta de nuestras canciones",
          getOAuthToken: (cb) => { getToken().then(cb).catch(() => {}); },
          volume: 0.9,
        });
        player.addListener("ready", ({ device_id }) => { deviceId = device_id; clearTimeout(t); res(); });
        player.addListener("not_ready", () => { deviceId = null; });
        ["initialization_error", "authentication_error", "account_error"].forEach((ev) =>
          player.addListener(ev, ({ message }) => { console.warn("Spotify", ev, message); clearTimeout(t); rej(new Error(ev)); }));
        player.addListener("player_state_changed", (s) => {
          st.playing = !!s && !s.paused;
          if (s) { st.pos = s.position / 1000; st.dur = s.duration / 1000; }
          st.playing ? startPoll() : stopPoll();
          hooks.change();
        });
        player.connect().then((ok) => { if (!ok) { clearTimeout(t); rej(new Error("connect")); } });
      };
      U.loadScript("https://sdk.scdn.co/spotify-player.js").catch((e) => { clearTimeout(t); rej(e); });
    }));
    readyP.catch((e) => console.info("Spotify no disponible, se usa Deezer:", e.message));
    return readyP;
  }

  function startPoll() {
    if (poll) return;
    poll = setInterval(async () => {
      const s = player && (await player.getCurrentState());
      if (!s) return;
      st.pos = s.position / 1000; st.dur = s.duration / 1000; st.playing = !s.paused;
      if (endAt !== null && st.pos >= endAt) { endAt = null; player.pause(); hooks.end(); }
      hooks.change();
    }, 250);
  }
  function stopPoll() { clearInterval(poll); poll = null; }

  // Call inside the click handler (before any await) so the browser allows playback
  function activate() { try { player && player.activateElement && player.activateElement(); } catch (e) { /* ok */ } }

  async function play(id, start, end) {
    await init();
    const r = await fetch(`https://api.spotify.com/v1/me/player/play?device_id=${encodeURIComponent(deviceId)}`, {
      method: "PUT",
      headers: { authorization: "Bearer " + (await getToken()), "content-type": "application/json" },
      body: JSON.stringify({ uris: [`spotify:track:${id}`], position_ms: Math.max(0, Math.floor(start * 1000)) }),
    });
    if (!r.ok) throw new Error("play " + r.status);
    st.pos = start;
    endAt = end > start ? end : null;
  }

  return {
    trackId, init, activate, play, hooks, state: st,
    pause: () => { endAt = null; player && player.pause(); },
    resume: () => player && player.resume(),
    seek: (sec) => player && player.seek(Math.floor(sec * 1000)),
  };
})();

const Player = (() => {
  const audio = new Audio();
  audio.preload = "none";
  let current = null;          // index into TRACKS, "special" or null
  let engine = "audio";        // "audio" (own mp3 or Deezer preview) or "sdk" (full Spotify song)
  let sdkOk = false;
  let queueMode = false;       // true when playing from the radio (auto-advances)
  let fadeTimer = null;
  let unlocked = false;
  const errored = new Set();
  const minis = [];            // { index, el }

  const ICON_PLAY = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.5v13l11-6.5z" fill="currentColor"/></svg>';
  const ICON_PAUSE = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 5h3.6v14H7zM13.4 5H17v14h-3.6z" fill="currentColor"/></svg>';
  const ICON_PREV = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 5h2.4v14H6zM20 5.5v13L9.5 12z" fill="currentColor"/></svg>';
  const ICON_NEXT = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15.6 5H18v14h-2.6zM4 5.5v13L14.5 12z" fill="currentColor"/></svg>';

  // Start a little before the line and stop a little after it (so no syllable gets cut)
  const LEAD_IN = 1.2, LEAD_OUT = 0.8;
  const previews = {};          // i -> Deezer preview mp3 (when there is no own mp3)
  const ownAudio = (i) => TRACKS[i] && U.has(TRACKS[i].audio);
  const srcOf = (i) => (ownAudio(i) ? TRACKS[i].audio : previews[i]);
  const spId = (i) => (sdkOk && !ownAudio(i) ? SpotifySDK.trackId(TRACKS[i].spotify) : null);
  const isPreview = (i) => !ownAudio(i) && !spId(i);
  const hasAudio = (i) => typeof i === "number" && TRACKS[i] && (U.has(srcOf(i)) || !!spId(i)) && !errored.has(i);
  // Bonus tracks only join the radio after the yes
  const listed = () => TRACKS.map((c, i) => i).filter((i) => !isBonus(i) || App.isYes());
  const playable = () => listed().filter(hasAudio);

  const fmt = (s) => {
    if (!isFinite(s) || s < 0) s = 0;
    const m = Math.floor(s / 60), r = Math.floor(s % 60);
    return `${m}:${String(r).padStart(2, "0")}`;
  };

  /* ---------- Silent clip to unlock audio on iOS ---------- */
  function silentWavUrl() {
    const rate = 8000, n = 800, buf = new ArrayBuffer(44 + n), v = new DataView(buf);
    const w = (o, s) => { for (let i = 0; i < s.length; i++) v.setUint8(o + i, s.charCodeAt(i)); };
    w(0, "RIFF"); v.setUint32(4, 36 + n, true); w(8, "WAVE"); w(12, "fmt ");
    v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true);
    v.setUint32(24, rate, true); v.setUint32(28, rate, true); v.setUint16(32, 1, true); v.setUint16(34, 8, true);
    w(36, "data"); v.setUint32(40, n, true);
    for (let i = 0; i < n; i++) v.setUint8(44 + i, 128);
    return URL.createObjectURL(new Blob([buf], { type: "audio/wav" }));
  }
  function unlock() {
    if (unlocked || current !== null) return;
    unlocked = true;
    try {
      audio.src = silentWavUrl();
      const p = audio.play();
      if (p && p.then) p.then(() => audio.pause()).catch(() => {});
    } catch (e) { /* ok */ }
  }

  /* ---------- Volume fades ---------- */
  function fade(to, ms, done) {
    clearInterval(fadeTimer);
    if (U.reducedMotion() || ms <= 0) { audio.volume = to; done && done(); return; }
    const from = audio.volume, steps = 12;
    let k = 0;
    fadeTimer = setInterval(() => {
      k++;
      audio.volume = U.clamp(from + (to - from) * (k / steps));
      if (k >= steps) { clearInterval(fadeTimer); done && done(); }
    }, ms / steps);
  }

  function emit() { Bus.emit("player", state()); }
  function state() {
    if (engine === "sdk") {
      const s = SpotifySDK.state;
      return { current, queueMode, playing: s.playing && current !== null, time: s.pos, duration: s.dur, absolute: true };
    }
    return {
      current, queueMode,
      playing: !audio.paused && !audio.ended && current !== null,
      time: audio.currentTime || 0,
      duration: audio.duration || 0,
      absolute: typeof current === "number" && ownAudio(current), // time is the real song position (not a preview's)
    };
  }

  function startSource(src, startAt, key) {
    current = key;
    audio.src = src;
    audio.dataset.seek = String(startAt || 0);
    audio.volume = 0;
    const p = audio.play();
    if (p && p.catch) p.catch((err) => {
      if (err && err.name === "NotAllowedError") U.toast("Toca play otra vez para escuchar 🎧");
    });
    fade(1, 450);
    emit();
  }

  function switchTo(src, startAt, key) {
    if (!audio.paused && current !== null) {
      fade(0, 380, () => { audio.pause(); startSource(src, startAt, key); });
    } else {
      startSource(src, startAt, key);
    }
  }

  function play(i, fromRadio = false) {
    if (!hasAudio(i)) return;
    queueMode = fromRadio;
    const sp = spId(i);
    if (sp) {
      SpotifySDK.activate();
      if (!audio.paused) { clearInterval(fadeTimer); audio.pause(); }
      if (engine === "sdk" && current === i) { SpotifySDK.resume(); return; }
      engine = "sdk";
      current = i;
      const c = TRACKS[i];
      const ini = Number(c.startSeconds) || 0, fin = Number(c.endSeconds) || 0;
      SpotifySDK.play(sp, Math.max(0, ini - LEAD_IN), fin ? fin + LEAD_OUT : 0).catch((e) => {
        console.warn(e);
        U.toast("Spotify no respondió, intenta otra vez 🎧");
      });
      emit();
      return;
    }
    if (engine === "sdk") { SpotifySDK.pause(); engine = "audio"; current = null; }
    if (current === i) {
      audio.volume = 0;
      audio.play().catch(() => {});
      fade(1, 300);
      emit();
      return;
    }
    // Own mp3: start at the line. Deezer preview: only 30 s long, play it from the start.
    switchTo(srcOf(i), ownAudio(i) ? Math.max(0, (Number(TRACKS[i].startSeconds) || 0) - LEAD_IN) : 0, i);
  }

  function playSpecial(src, startAt) {
    if (!U.has(src)) return;
    queueMode = false;
    if (engine === "sdk") { SpotifySDK.pause(); engine = "audio"; current = null; }
    switchTo(src, startAt || 0, "special");
  }

  function pause() {
    if (engine === "sdk") { SpotifySDK.pause(); return; }
    if (audio.paused) return;
    fade(0, 250, () => { audio.pause(); audio.volume = 1; emit(); });
  }

  function toggle(i, fromRadio) {
    if (current === i && state().playing) pause();
    else play(i, fromRadio);
  }

  function step(dir) {
    const list = playable();
    if (!list.length) return;
    let pos = list.indexOf(current);
    pos = pos === -1 ? (dir > 0 ? 0 : list.length - 1) : (pos + dir + list.length) % list.length;
    play(list[pos], true);
  }

  function seekFrac(frac) {
    if (engine === "sdk") { const d = SpotifySDK.state.dur; if (d) SpotifySDK.seek(U.clamp(frac) * d); return; }
    if (!isFinite(audio.duration)) return;
    audio.currentTime = U.clamp(frac) * audio.duration;
    emit();
  }

  /* ---------- <audio> events ---------- */
  audio.addEventListener("loadedmetadata", () => {
    const s = parseFloat(audio.dataset.seek || "0");
    if (s > 0 && s < audio.duration) { try { audio.currentTime = s; } catch (e) { /* ok */ } }
    audio.dataset.seek = "0";
    emit();
  });
  let lastEmit = 0;
  audio.addEventListener("timeupdate", () => {
    const now = performance.now();
    if (now - lastEmit > 240) { lastEmit = now; emit(); }
  });
  ["play", "pause"].forEach((e) => audio.addEventListener(e, emit));
  audio.addEventListener("ended", () => {
    if (queueMode && playable().length > 1) step(1);
    else emit();
  });
  audio.addEventListener("error", () => {
    if (current === null || !audio.src || audio.src.startsWith("blob:")) return;
    const key = current;
    if (typeof key === "number" && !ownAudio(key) && !retried.has(key)) {
      // The preview URL expired: fetch a fresh one and retry once
      retried.add(key);
      loadPreview(key).then(() => { current = null; play(key, queueMode); });
      return;
    }
    if (typeof key === "number") {
      errored.add(key);
      U.toast(`No encontré el audio de "${TRACKS[key].title}". Revisa la ruta en data.js`, "🎧");
    }
    current = null;
    emit();
    renderAllMinis();
    renderRadio();
  });

  /* ---------- Deezer previews for songs without an own mp3 ---------- */
  const retried = new Set();
  function loadPreview(i) {
    const id = Deezer.trackId(TRACKS[i].deezer);
    if (!id) return Promise.resolve();
    return Deezer.preview(id).then((url) => { previews[i] = url; }).catch(() => {});
  }
  function loadPreviews() {
    const todo = TRACKS.map((c, i) => i).filter((i) => !ownAudio(i) && Deezer.trackId(TRACKS[i].deezer));
    if (!todo.length) return;
    Promise.all(todo.map(loadPreview)).then(() => { renderAllMinis(); renderRadio(); });
  }

  /* ---------- Mini player in each camp ---------- */
  function mountMini(el, i) {
    const c = TRACKS[i];
    minis.push({ index: i, el });
    renderMini(el, i);
  }

  function renderMini(el, i) {
    const c = TRACKS[i];
    if (hasAudio(i)) {
      el.hidden = false;
      el.innerHTML = `
        <div class="mini-player" data-index="${i}">
          <button class="mp-play" type="button" aria-label="Reproducir ${U.esc(c.title)}">${ICON_PLAY}</button>
          <div class="mp-body">
            <input class="mp-seek" type="range" min="0" max="1000" value="0" step="1" aria-label="Progreso de ${U.esc(c.title)}">
            <div class="mp-meta">
              <span class="mp-time">0:00</span>
              ${isPreview(i) ? '<span class="mp-tag">muestra de 30 s</span>' : ""}
              <span class="eq" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></span>
            </div>
          </div>
        </div>`;
      el.querySelector(".mp-play").addEventListener("click", () => toggle(i, false));
      const seek = el.querySelector(".mp-seek");
      seek.addEventListener("input", () => { if (current === i) seekFrac(seek.value / 1000); });
      updateMini(el, i, state());
      return;
    }
    const link = c.deezer;
    const dz = Deezer.trackId(link);
    if (dz) {
      Deezer.mount(el, i, dz, c);
      return;
    }
    el.hidden = true;
    el.innerHTML = "";
  }

  function updateMini(el, i, st) {
    const box = el.querySelector(".mini-player");
    if (!box) return;
    const isCur = st.current === i;
    const playing = isCur && st.playing;
    box.classList.toggle("playing", playing);
    const btn = box.querySelector(".mp-play");
    const want = playing ? "pause" : "play";
    if (btn.dataset.icon !== want) {
      btn.dataset.icon = want;
      btn.innerHTML = playing ? ICON_PAUSE : ICON_PLAY;
      btn.setAttribute("aria-label", `${playing ? "Pausar" : "Reproducir"} ${TRACKS[i].title}`);
    }
    const seek = box.querySelector(".mp-seek");
    const time = box.querySelector(".mp-time");
    if (isCur && st.duration) {
      if (document.activeElement !== seek) seek.value = Math.round((st.time / st.duration) * 1000);
      time.textContent = `${fmt(st.time)} / ${fmt(st.duration)}`;
    } else if (!isCur) {
      seek.value = 0;
      time.textContent = "0:00";
    }
    seek.style.setProperty("--v", `${seek.value / 10}%`);
  }

  function renderAllMinis() { minis.forEach((m) => renderMini(m.el, m.index)); }

  /* ---------- Midnight Radio ---------- */
  function freq() {
    const raw = CONFIG.metOn || "";
    const m = raw.match(/^\d{4}-(\d{2})-(\d{2})/);
    return m ? `${m[2]}.${m[1]} FM` : "88.8 FM";
  }

  function cassetteSvg() {
    return `
    <svg class="cassette" viewBox="0 0 320 200" aria-hidden="true">
      <rect x="6" y="6" width="308" height="188" rx="18" fill="#2d2250" stroke="#b48be8" stroke-width="3"/>
      <rect x="28" y="24" width="264" height="96" rx="10" fill="#f5f0ff"/>
      <rect x="28" y="24" width="264" height="22" rx="10" fill="#7b4bb3"/>
      <rect x="28" y="38" width="264" height="8" fill="#7b4bb3"/>
      <text x="160" y="40" text-anchor="middle" font-family="Special Elite, monospace" font-size="13" fill="#f5f0ff">MIXTAPE · LADO A</text>
      <rect x="78" y="64" width="164" height="44" rx="22" fill="#1a1530"/>
      <g class="reel reel-l"><circle cx="110" cy="86" r="17" fill="#f7d08a"/><circle cx="110" cy="86" r="6" fill="#1a1530"/>
        <path d="M110 69v8M110 95v8M93 86h8M119 86h8" stroke="#1a1530" stroke-width="3"/></g>
      <g class="reel reel-r"><circle cx="210" cy="86" r="17" fill="#f7d08a"/><circle cx="210" cy="86" r="6" fill="#1a1530"/>
        <path d="M210 69v8M210 95v8M193 86h8M219 86h8" stroke="#1a1530" stroke-width="3"/></g>
      <path d="M70 194 L90 140 H230 L250 194" fill="#1a1530" stroke="#b48be8" stroke-width="2"/>
      <circle cx="120" cy="170" r="6" fill="#2d2250"/><circle cx="200" cy="170" r="6" fill="#2d2250"/>
      <path d="M30 150 l6 8 l6 -8" stroke="#d7263d" stroke-width="2" fill="none"/>
      <path d="M278 150 l6 8 l6 -8" stroke="#d7263d" stroke-width="2" fill="none"/>
    </svg>`;
  }

  function axeBassSvg() {
    // Axe-shaped electric bass: original drawing, decorative only.
    return `
    <svg class="axe-bass" viewBox="0 0 120 360" aria-hidden="true">
      <rect x="54" y="20" width="12" height="210" rx="3" fill="#5b3a22"/>
      <g stroke="#f7d08a" stroke-width="1.4">${[40, 62, 82, 100, 116, 130, 143, 155, 166, 176].map((y) => `<line x1="54" y1="${y}" x2="66" y2="${y}"/>`).join("")}</g>
      <path d="M50 4 h20 l4 22 h-28z" fill="#2d2250"/>
      <g fill="#f7d08a"><circle cx="46" cy="10" r="3"/><circle cx="46" cy="20" r="3"/><circle cx="74" cy="10" r="3"/><circle cx="74" cy="20" r="3"/></g>
      <path d="M60 222 C 20 220 4 250 8 300 C 30 286 44 290 56 300 L 56 350 L 64 350 L 64 300 C 76 290 90 286 112 300 C 116 250 100 220 60 222Z" fill="#d7263d"/>
      <path d="M8 300 C 30 286 44 290 56 300" stroke="#8f1424" stroke-width="3" fill="none"/>
      <path d="M112 300 C 90 286 76 290 64 300" stroke="#8f1424" stroke-width="3" fill="none"/>
      <rect x="50" y="262" width="20" height="8" rx="2" fill="#1a1530"/>
      <rect x="50" y="280" width="20" height="6" rx="2" fill="#1a1530"/>
      <g stroke="#e9e2ff" stroke-width=".8" opacity=".85"><line x1="57" y1="26" x2="57" y2="290"/><line x1="59.5" y1="26" x2="59.5" y2="290"/><line x1="62" y1="26" x2="62" y2="290"/><line x1="64.5" y1="26" x2="64.5" y2="290"/></g>
    </svg>`;
  }

  let radioBuilt = false;
  function buildRadio() {
    const root = U.$("#radio");
    const name = U.has(CONFIG.herName) ? CONFIG.herName : "";
    root.innerHTML = `
      <div class="radio">
        <div class="radio-head">
          <svg class="bat radio-bat" aria-hidden="true"><use href="#i-bat"/></svg>
          <h2 id="radio-title" class="radio-title">Radio de medianoche</h2>
          <p class="radio-freq">frecuencia <strong>${U.esc(name)}</strong> · <span>${freq()}</span> <span class="on-air">EN VIVO</span></p>
        </div>
        <div class="radio-deck">
          ${axeBassSvg()}
          <div class="radio-deck-main">
            ${cassetteSvg()}
            <div class="lcd" aria-live="polite"><p class="lcd-lyric" id="radio-lyric"></p></div>
          </div>
        </div>
        <div class="radio-now" id="radio-now"></div>
        <div class="radio-progress">
          <input class="mp-seek radio-seek" id="radio-seek" type="range" min="0" max="1000" value="0" aria-label="Progreso de la canción">
          <span class="mp-time" id="radio-time">0:00</span>
        </div>
        <div class="radio-controls">
          <button class="rc-btn" id="radio-prev" type="button" aria-label="Canción anterior">${ICON_PREV}</button>
          <button class="rc-btn rc-play" id="radio-play" type="button" aria-label="Reproducir">${ICON_PLAY}</button>
          <button class="rc-btn" id="radio-next" type="button" aria-label="Siguiente canción">${ICON_NEXT}</button>
        </div>
        <p class="radio-empty" id="radio-empty" hidden>La radio está lista, pero todavía no tiene mp3. Agrega los audios en <code>data.js</code> 🎧</p>
        <ol class="radio-list" id="radio-list"></ol>
        <p class="radio-foot">Si cierras la radio, la música sigue sonando mientras exploras.</p>
      </div>`;
    U.$("#radio-prev").addEventListener("click", () => step(-1));
    U.$("#radio-next").addEventListener("click", () => step(1));
    U.$("#radio-play").addEventListener("click", () => {
      if (typeof current === "number" && !audio.paused) return pause();
      if (typeof current === "number" && hasAudio(current)) return play(current, true);
      const list = playable();
      if (list.length) play(list[0], true);
    });
    const seek = U.$("#radio-seek");
    seek.addEventListener("input", () => { if (typeof current === "number") seekFrac(seek.value / 1000); });
    radioBuilt = true;
    renderRadio();
  }

  function renderRadio() {
    if (!radioBuilt) return;
    const list = U.$("#radio-list");
    list.innerHTML = listed().map((i) => {
      const c = TRACKS[i];
      const ok = hasAudio(i);
      const b = isBonus(i);
      const num = b ? `B${i - SONGS.length + 1}` : String(i + 1).padStart(2, "0");
      return `<li><button class="rl-item ${b ? "rl-bonus" : ""} ${current === i ? "active" : ""}" type="button" data-i="${i}" ${ok ? "" : 'data-noaudio="1"'}>
          <span class="rl-num">${num}</span>
          <span class="rl-text"><strong>${U.esc(c.title)}</strong><small>${U.esc(c.artist)}${ok ? "" : b ? " · escúchala en su pista bonus" : " · escúchala en su campamento"}</small></span>
        </button></li>`;
    }).join("");
    U.$$(".rl-item", list).forEach((b) => b.addEventListener("click", () => {
      const i = Number(b.dataset.i);
      if (b.dataset.noaudio) { Modal.close("ov-radio"); U.scrollTo(isBonus(i) ? `#bonus-${i - SONGS.length + 1}` : `#camp-${i + 1}`); return; }
      toggle(i, true);
    }));
    const none = playable().length === 0;
    U.$("#radio-empty").hidden = !none;
    ["#radio-prev", "#radio-play", "#radio-next", "#radio-seek"].forEach((s) => { U.$(s).disabled = none; });
    updateRadio(state());
  }

  function updateRadio(st) {
    if (!radioBuilt) return;
    const idx = typeof st.current === "number" ? st.current : (playable()[0] ?? 0);
    const c = TRACKS[idx];
    const root = U.$("#radio");
    root.querySelector(".radio").classList.toggle("playing", st.playing && typeof st.current === "number");
    if (c) {
      U.$("#radio-now").innerHTML = `<strong>${U.esc(c.title)}</strong><span>${U.esc(c.artist)}</span>`;
      const lyric = U.$("#radio-lyric");
      const text = U.has(c.favoriteLine) ? `“${c.favoriteLine}”` : "♪ ♪ ♪";
      if (lyric.textContent !== text) { lyric.textContent = text; Quote.fitLcd(lyric); }
    }
    const playBtn = U.$("#radio-play");
    const playing = st.playing && typeof st.current === "number";
    const want = playing ? "pause" : "play";
    if (playBtn.dataset.icon !== want) {
      playBtn.dataset.icon = want;
      playBtn.innerHTML = playing ? ICON_PAUSE : ICON_PLAY;
      playBtn.setAttribute("aria-label", playing ? "Pausar" : "Reproducir");
    }
    const seek = U.$("#radio-seek");
    if (typeof st.current === "number" && st.duration) {
      if (document.activeElement !== seek) seek.value = Math.round((st.time / st.duration) * 1000);
      U.$("#radio-time").textContent = `${fmt(st.time)} / ${fmt(st.duration)}`;
    } else {
      seek.value = 0;
      U.$("#radio-time").textContent = "0:00";
    }
    seek.style.setProperty("--v", `${seek.value / 10}%`);
    U.$$(".rl-item", U.$("#radio-list")).forEach((b) => b.classList.toggle("active", Number(b.dataset.i) === st.current));
  }

  function openRadio() {
    if (!radioBuilt) buildRadio();
    Modal.close("ov-backpack");
    Modal.open("ov-radio");
  }

  function init() {
    Bus.on("player", (st) => {
      minis.forEach((m) => updateMini(m.el, m.index, st));
      updateRadio(st);
      document.documentElement.classList.toggle("music-on", st.playing);
    });
    Bus.on("yes", renderRadio);
    loadPreviews();
    // On desktop, if Spotify is configured, songs without an own mp3 play in full from the line
    SpotifySDK.hooks.change = emit;
    SpotifySDK.hooks.end = () => { if (queueMode && playable().length > 1) step(1); else emit(); };
    SpotifySDK.init().then(() => { sdkOk = true; renderAllMinis(); renderRadio(); }).catch(() => {});
  }

  return {
    init, unlock, play, pause, toggle, playSpecial, mountMini, openRadio,
    setMuted(m) { audio.muted = m; },
    isPlaying: () => state().playing,
  };
})();
