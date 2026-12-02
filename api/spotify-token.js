// Vercel Function: returns a short-lived Spotify access token (1 hour) so the page can
// use the Web Playback SDK with the owner's Premium account.
// Credentials live ONLY in environment variables, never in the page:
//   SPOTIFY_CLIENT_ID, SPOTIFY_CLIENT_SECRET, SPOTIFY_REFRESH_TOKEN
// Get the refresh token once with:  node --env-file=.env scripts/spotify-auth.mjs

let cache = null; // { token, exp } — reused while the function instance stays warm

const json = (body, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json", "cache-control": "no-store" },
  });

export async function GET() {
  const { SPOTIFY_CLIENT_ID: id, SPOTIFY_CLIENT_SECRET: secret, SPOTIFY_REFRESH_TOKEN: refresh } = process.env;
  if (!id || !secret || !refresh) return json({ error: "spotify_not_configured" }, 503);

  if (cache && cache.exp - Date.now() > 120_000) {
    return json({ access_token: cache.token, expires_in: Math.floor((cache.exp - Date.now()) / 1000) });
  }

  const r = await fetch("https://accounts.spotify.com/api/token", {
    method: "POST",
    headers: {
      "content-type": "application/x-www-form-urlencoded",
      authorization: "Basic " + Buffer.from(`${id}:${secret}`).toString("base64"),
    },
    body: new URLSearchParams({ grant_type: "refresh_token", refresh_token: refresh }),
  });
  const d = await r.json().catch(() => ({}));
  if (!r.ok || !d.access_token) {
    console.error("Spotify token error", r.status, d.error, d.error_description);
    return json({ error: "spotify_token_failed" }, 502);
  }
  cache = { token: d.access_token, exp: Date.now() + d.expires_in * 1000 };
  return json({ access_token: d.access_token, expires_in: d.expires_in });
}
