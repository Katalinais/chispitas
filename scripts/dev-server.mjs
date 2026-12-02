// Local server to try the page WITH the Spotify token endpoint (no dependencies).
//   node --env-file=.env scripts/dev-server.mjs      → http://127.0.0.1:8765
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { GET as spotifyToken } from "../api/spotify-token.js";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const PORT = Number(process.env.PORT) || 8765;
const TYPES = {
  ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".mjs": "text/javascript", ".css": "text/css",
  ".json": "application/json", ".svg": "image/svg+xml", ".png": "image/png", ".jpg": "image/jpeg", ".jpeg": "image/jpeg",
  ".webp": "image/webp", ".gif": "image/gif", ".mp3": "audio/mpeg", ".m4a": "audio/mp4", ".mp4": "video/mp4",
  ".woff2": "font/woff2", ".ico": "image/x-icon",
};
// Never serve secrets or server-side code
const BLOCKED = /(^|[\\/])(\.env|\.git|api|scripts|animation)([\\/]|$)/;

http.createServer(async (req, res) => {
  const url = new URL(req.url, `http://${req.headers.host}`);
  if (url.pathname === "/api/spotify-token") {
    const r = await spotifyToken(new Request(url));
    res.writeHead(r.status, Object.fromEntries(r.headers)).end(await r.text());
    return;
  }
  const rel = path.normalize(decodeURIComponent(url.pathname)).replace(/^[\\/]+/, "");
  let file = path.join(ROOT, rel);
  if (!file.startsWith(ROOT) || BLOCKED.test(rel)) { res.writeHead(403).end(); return; }
  if (fs.existsSync(file) && fs.statSync(file).isDirectory()) file = path.join(file, "index.html");
  fs.readFile(file, (err, data) => {
    if (err) { res.writeHead(404).end("Not found"); return; }
    res.writeHead(200, {
      "content-type": TYPES[path.extname(file).toLowerCase()] || "application/octet-stream",
      "cache-control": "no-cache",
    }).end(data);
  });
}).listen(PORT, "127.0.0.1", () => console.log(`Page with Spotify at http://127.0.0.1:${PORT}`));
