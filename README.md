# Chispitas — a trail made of songs ⛰️🎶

A one-page, no-framework web experience (HTML + CSS + vanilla JS): a mountain trail where
every camp is a song, with her favorite line written as a notebook note that inks itself in
time with the music. It ends at the summit with a question.

The page text is in **Spanish on purpose** — it is written for her. Code, comments and file
names are in English.

```
index.html
css/styles.css
js/data.js        ← ALL the editable content (songs, lines, texts, places, letters…)
js/quote.js       ← favorite-line notes: sizes, folding, ink synced with the song
js/player.js      ← audio engines (own mp3 / Spotify / Deezer preview) + Midnight Radio
js/route.js       ← trail, camps, altimeter, weather, passport
js/extras.js      ← campfire, constellation, little spiders, webs, map, trivia, "why the 4th?"
js/summit.js      ← summit, the question, celebration, letters, bucket list, ticket
js/main.js        ← saved state, utilities, modals, backpack, hero, boot
js/editor.js      ← text editor panel (?edit=1): local file or GitHub commit when deployed
middleware.js          ← entry gate: nothing is served without the signed session cookie
gate.html              ← the padlock page shown to anyone not logged in
api/login.js           ← checks the date code, sets the session cookie (with brute-force brake)
api/content.js         ← editor API on Vercel: commits js/data.js edits to GitHub
api/spotify-token.js   ← short-lived Spotify tokens (also behind the gate)
api/_auth.js, api/_data-file.js ← shared helpers (not endpoints)
scripts/               ← local dev server (emulates the gate + editor), Spotify auth, phrases importer
animation/why_four.py  ← renders the "¿Por qué el 4?" animation (img/why-four.mp4)
phrases.txt            ← one favorite line per camp
audio/  img/           ← optional mp3s, covers and photos
```

---

## 1. Content: `js/data.js`

Everything in `[BRACKETS]` is a placeholder. **An empty list (`[]`) hides its section.**

| Section | What goes there |
|---|---|
| `CONFIG` | Names, the date you met (`metOn: "2025-08-07T16:00"`), hero texts, final message, the question, "yes" / "think about it" messages, spider secret message, constellation initials, optional `yesSong`, and `fourText` for the "why the 4th?" stop. |
| `SONGS` | The route, **in order** (one camp each). `favoriteLine` is the big handwritten line, `why` is "por qué me recuerda a ti", `moment` is "cuándo / qué estaba pasando". `altitude` is display text, `stamp` is the passport emoji. |
| `BONUS_SONGS` | Hidden tracks, shown below the summit and in the Radio **only after the "yes"**. |
| `CAMPFIRE_REASONS` | 10–20 things you like about her; they pop out as sparks. |
| `CONSTELLATION` | 6–10 short memories; touching them all draws a heart. |
| `PLACES` | Map pins. `kind: "visited"` (📍) or `kind: "planned"` (⛰️, joined with a dotted line). |
| `LETTERS` | "Ábrela cuando…" letters, unlocked after the "yes". `\n` makes a line break. |
| `ADVENTURES` | Bucket list she can tick off. |
| `TICKET` | Pass for the first adventure: destination, date, what it includes. |
| `TRIVIA` | Optional questions; `correct` is the **0-based** index of the right option. |
| `SPIDER_NOTES` | 5 short notes for the hidden little spiders. |

### Entry gate (real protection)

`middleware.js` runs on Vercel before every request. Without a valid session cookie, page visits get
the padlock (`gate.html`) and everything else — `data.js`, images, audio, the Spotify token — gets `401`.
Typing our date (`GATE_CODE`, e.g. `0412`) calls `/api/login`, which sets an `HttpOnly`, signed cookie
(HMAC with `AUTH_SECRET`) valid for ~13 months, so she isn't asked again on that device.

- The code lives only in environment variables, never in the page source.
- Wrong codes wait ~0.8 s each and 5 misses lock that IP for 1 min (doubling up to 1 h). This counter
  is per function instance, so for a hard limit add a **Vercel Firewall rate-limit rule** on `/api/login`.
  A 4-digit code is still short: the brake is what makes guessing impractical.
- Changing `AUTH_SECRET` logs every device out. Empty `GATE_CODE` or `AUTH_SECRET` turns the gate off.
- The hint shown under the padlock is in `gate.html`.

### Editing texts with `?edit=1`

Add `?edit=1` to any page URL and tap **✎ Editar textos**. The side panel lists every editable text
(messages, each camp's moment / why / favorite line, campfire, constellation, letters, bucket list,
ticket, trivia, spider notes) and flags what is still a `[placeholder]`.

- **Locally** (`npm run dev`): **Guardar** writes straight into `js/data.js`, keeping comments and format.
- **On the deployed site** (e.g. from your phone): pass the gate, then the panel asks for
  `EDITOR_PASSWORD` (remembered on that device). **Guardar** commits `js/data.js` to GitHub through
  `api/content.js`, and Vercel redeploys in about a minute. Run `git pull` on your computer before
  editing locally again.

### Favorite lines

Write them in `phrases.txt` (one per camp, after the last `|`) and run:

```
python3 scripts/apply_phrases.py
```

It fills new lines and updates changed ones, and tells you which camps changed.

### Timing of each line

Each song has `startSeconds`, `endSeconds` and `lineTimes` (`[second, word index]` for each lyric
line). They were taken from time-synced lyrics (LRCLIB) matched against the Spotify version of
each song, so the ink follows the singer line by line. If you change a favorite line, its timings
need to be recomputed (or adjusted by hand).

### What plays, in order

1. **`audio: "audio/song1.mp3"`** — your own full-song mp3, if present. Starts right at the line, on any device.
2. **Full song on Spotify, desktop only** — if Spotify is configured (below): jumps to the line and
   pauses when it ends (press play to keep listening). Uses the owner's Premium account.
3. **Deezer's 30 s preview** — on phones, or when Spotify isn't configured. Deezer picks which 30 s,
   so the ink animation is off in this mode.

The "Escucharla completa en Deezer ↗" link is always shown.

### Images

- `cover`: square image (e.g. `img/song1.jpg`); empty draws a generic cover.
- `photo`: optional polaroid hanging from a spider web.
- Keep images light (< 300 KB); <https://squoosh.app> compresses them for free.
- Lat/lng for `PLACES`: right-click the spot in Google Maps and copy the two numbers.

---

## 2. Spotify (full songs on desktop)

Requires a Spotify **Premium** account (the music plays from that account).

1. Create an app at <https://developer.spotify.com/dashboard>:
   - Redirect URI: `http://127.0.0.1:8888/callback`
   - APIs: **Web API** and **Web Playback SDK**
2. Copy `.env.example` to `.env` and fill `SPOTIFY_CLIENT_ID` and `SPOTIFY_CLIENT_SECRET`.
3. Get the refresh token once (it is written straight into `.env`):
   ```
   npm run spotify:auth
   ```
4. In Vercel → *Project Settings → Environment Variables*, add `SPOTIFY_CLIENT_ID`,
   `SPOTIFY_CLIENT_SECRET` and `SPOTIFY_REFRESH_TOKEN`, then redeploy.

Good to know:
- The client secret and refresh token only live in `.env` and in Vercel. **Never commit `.env`**
  (it is in `.gitignore`).
- Anyone with the page link can request a 1-hour token from `/api/spotify-token` (enough to control
  playback and read the profile). Don't share the link widely; revoke access at
  <https://www.spotify.com/account/apps/> if anything looks off.
- If the owner plays Spotify elsewhere while she listens, her playback pauses.
- Spotify does not support its Web Playback SDK on mobile browsers; phones use Deezer previews.

---

## 3. Run it locally

```
npm run dev        # = node --env-file=.env scripts/dev-server.mjs
```

Open <http://127.0.0.1:8765>. No dependencies to install. The dev server also serves
`/api/spotify-token` and refuses to serve `.env`, `api/`, `scripts/` and `animation/`.

Opening `index.html` directly (file://) also works, just without Spotify.

The map, confetti and ticket download load libraries from a CDN, so they need internet;
everything else works offline.

---

## 4. Deploy on Vercel

1. Push the repo to GitHub (**keep it private**) and import it in Vercel (*Add New → Project*,
   framework preset *Other*, no build step). Deploys from Git are needed for the phone editor.
2. *Project Settings → Environment Variables* (Production), same values as `.env`:

   | Variable | What |
   |---|---|
   | `GATE_CODE` | the date she types, e.g. `0412` |
   | `AUTH_SECRET` | long random string (see `.env.example`) |
   | `SPOTIFY_CLIENT_ID`, `SPOTIFY_CLIENT_SECRET`, `SPOTIFY_REFRESH_TOKEN` | section 2 |
   | `EDITOR_PASSWORD` | your password for `?edit=1` |
   | `GITHUB_TOKEN` | fine-grained token, this repo only, *Contents: Read and write* |
   | `GITHUB_REPO`, `GITHUB_BRANCH` | `Katalinais/chispitas`, `main` |

3. Redeploy. Check: a private window on your domain must show the padlock, and
   `https://your-domain/js/data.js` must answer `401`.

`.vercelignore` keeps scripts, the animation source and `phrases.txt` out of the deployment.

---

## 5. The "¿Por qué el 4?" animation

Already rendered (`img/why-four.mp4` + `img/why-four.jpg`) and shown as the last stop before the
summit: 26 and 2 → `2 × 2 = 4` → `6 − 2 = 4` → `26 + 2 = 28` and `8 ÷ 2 = 4` → the three 4s merge
→ **4 / 12**.

- `fourText` in `data.js` is the text under the video; `fourAnimation: ""` hides the stop.
- To change the texts *inside* the animation, edit the constants at the top of
  `animation/why_four.py` and render it again:

```
python3 -m venv .venv-anim
.venv-anim/bin/pip install pillow
.venv-anim/bin/python animation/why_four.py      # needs ffmpeg for mp4 (brew install ffmpeg)
```

`--frame 12.5` renders a single frame to `img/preview.png` for a quick check.

---

## 6. Before sending it: reset the adventure

Testing saves stamps, spiders, opened letters and even the "yes". Open the page with
`?reset=1` **in every browser you tested in**:

```
https://your-page.vercel.app/?reset=1
```

Her progress is saved in her own browser, so she continues where she left off.

### Checklist

- [ ] No `[BRACKETS]` left in `data.js`.
- [ ] Spotify env vars set on Vercel; a song plays in full on desktop.
- [ ] Checked on a phone from start to finish (tap "Empezar la aventura" first).
- [ ] Opened `?reset=1` everywhere it was tested.
- [ ] The QR code (if any) opens the right link.

### Little details

- **Long-press the background** to shoot a spider web. The 5 little spiders hide in the hero,
  some camps, the campfire and the side trails.
- **The backpack** (bottom right) always has a "go to the summit" shortcut: no extra blocks the question.
- **🔊** (top right) mutes everything. Reduced-motion settings simplify the animations.
