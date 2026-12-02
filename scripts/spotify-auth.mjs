// One-time setup, on your computer:
//   1. Create .env (copy .env.example) with SPOTIFY_CLIENT_ID and SPOTIFY_CLIENT_SECRET.
//   2. node --env-file=.env scripts/spotify-auth.mjs
//   3. Open the printed link and accept with your Premium account. The refresh token is
//      written to .env (then copy it to Vercel's environment variables).
import http from "node:http";
import crypto from "node:crypto";
import fs from "node:fs";

const id = process.env.SPOTIFY_CLIENT_ID, secret = process.env.SPOTIFY_CLIENT_SECRET;
if (!id || !secret) { console.error("Missing SPOTIFY_CLIENT_ID or SPOTIFY_CLIENT_SECRET (use --env-file=.env)"); process.exit(1); }

const PORT = 8888;
const REDIRECT = `http://127.0.0.1:${PORT}/callback`; // add exactly this in the Spotify dashboard
const SCOPES = "streaming user-read-email user-read-private user-read-playback-state user-modify-playback-state";
const state = crypto.randomBytes(12).toString("hex");

const url = "https://accounts.spotify.com/authorize?" + new URLSearchParams({
  response_type: "code", client_id: id, scope: SCOPES, redirect_uri: REDIRECT, state,
});

http.createServer(async (req, res) => {
  const u = new URL(req.url, REDIRECT);
  if (u.pathname !== "/callback") { res.writeHead(404).end(); return; }
  if (u.searchParams.get("state") !== state || !u.searchParams.get("code")) {
    res.writeHead(400).end("Something went wrong (state or code). Try again."); return;
  }
  const r = await fetch("https://accounts.spotify.com/api/token", {
    method: "POST",
    headers: {
      "content-type": "application/x-www-form-urlencoded",
      authorization: "Basic " + Buffer.from(`${id}:${secret}`).toString("base64"),
    },
    body: new URLSearchParams({ grant_type: "authorization_code", code: u.searchParams.get("code"), redirect_uri: REDIRECT }),
  });
  const d = await r.json();
  if (!d.refresh_token) {
    res.writeHead(500).end("Spotify did not return a refresh token. Check the terminal.");
    console.error(d); process.exit(1);
  }
  res.writeHead(200, { "content-type": "text/plain; charset=utf-8" }).end("Done ✅ You can close this tab and go back to the terminal.");
  // Written straight into .env (no copy-paste) and never printed
  const envPath = new URL("../.env", import.meta.url);
  let env = fs.existsSync(envPath) ? fs.readFileSync(envPath, "utf8") : "";
  const line = "SPOTIFY_REFRESH_TOKEN=" + d.refresh_token;
  env = /^SPOTIFY_REFRESH_TOKEN=.*$/m.test(env) ? env.replace(/^SPOTIFY_REFRESH_TOKEN=.*$/m, line) : env.trimEnd() + "\n" + line + "\n";
  fs.writeFileSync(envPath, env, { mode: 0o600 });
  console.log(`\n✅ Refresh token saved to .env (${d.refresh_token.length} characters).`);
  console.log("For Vercel, copy it from .env → Project Settings → Environment Variables.");
  process.exit(0);
}).listen(PORT, "127.0.0.1", () => {
  console.log("Open this link in your browser and accept with your Spotify Premium account:\n\n" + url + "\n");
});
