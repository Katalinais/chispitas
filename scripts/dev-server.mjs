// Local server: serves the page, the Spotify token endpoint and the ?edit=1 content editor
// API (no dependencies).
//   node --env-file=.env scripts/dev-server.mjs      → http://127.0.0.1:8765
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { GET as spotifyToken } from "../api/spotify-token.js";
import { parseStrings, patchStrings } from "../api/_data-file.js";
import { POST as login } from "../api/login.js";
import middleware from "../middleware.js";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const PORT = Number(process.env.PORT) || 8765;
const TYPES = {
  ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".mjs": "text/javascript", ".css": "text/css",
  ".json": "application/json", ".svg": "image/svg+xml", ".png": "image/png", ".jpg": "image/jpeg", ".jpeg": "image/jpeg",
  ".webp": "image/webp", ".gif": "image/gif", ".mp3": "audio/mpeg", ".m4a": "audio/mp4", ".mp4": "video/mp4",
  ".woff2": "font/woff2", ".ico": "image/x-icon",
};
const DATA = path.join(ROOT, "js", "data.js");

// Local-only content editor (?edit=1): read every text field of data.js, or save edits back
async function content(req, res) {
  const send = (code, body) => res.writeHead(code, { "content-type": "application/json", "cache-control": "no-store" }).end(JSON.stringify(body));
  // Custom header forces a CORS preflight, which this server never answers: other sites can't post here
  if (req.headers["x-editor"] !== "1") return send(403, { error: "forbidden" });
  try {
    if (req.method === "GET") {
      const src = fs.readFileSync(DATA, "utf8");
      return send(200, { fields: parseStrings(src).map(({ path: p, value }) => ({ path: p, value })) });
    }
    if (req.method === "POST") {
      let body = "";
      for await (const chunk of req) { body += chunk; if (body.length > 2e6) return send(413, { error: "too large" }); }
      const { changes } = JSON.parse(body);
      if (!Array.isArray(changes)) return send(400, { error: "changes must be an array" });
      const src = fs.readFileSync(DATA, "utf8");
      fs.writeFileSync(DATA, patchStrings(src, changes));
      console.log(`Saved ${changes.length} field(s) to js/data.js`);
      return send(200, { saved: changes.length });
    }
    return send(405, { error: "method not allowed" });
  } catch (e) {
    return send(400, { error: e.message });
  }
}

// Never serve secrets or server-side code
const BLOCKED = /(^|[\\/])(\.env|\.git|api|scripts|animation|middleware\.js)([\\/]|$)/;

// Turn a Node request into a Web Request (what Vercel hands to middleware and functions)
async function toRequest(req, url, withBody) {
  let body;
  if (withBody) { body = ""; for await (const c of req) body += c; }
  return new Request(url, { method: req.method, headers: req.headers, body });
}
async function sendResponse(res, r) {
  res.writeHead(r.status, Object.fromEntries(r.headers)).end(Buffer.from(await r.arrayBuffer()));
}

http.createServer(async (req, res) => {
  let url = new URL(req.url, `http://${req.headers.host}`);
  // Same gate as on Vercel (active only when GATE_CODE and AUTH_SECRET are in .env)
  const mw = await middleware(await toRequest(req, url, false));
  if (mw.headers.get("x-middleware-rewrite")) url = new URL(mw.headers.get("x-middleware-rewrite"));
  else if (!mw.headers.get("x-middleware-next")) return sendResponse(res, mw);

  if (url.pathname === "/api/login" && req.method === "POST") return sendResponse(res, await login(await toRequest(req, url, true)));
  if (url.pathname === "/api/content") return content(req, res);
  if (url.pathname === "/api/spotify-token") return sendResponse(res, await spotifyToken(new Request(url)));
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
}).listen(PORT, "127.0.0.1", () => console.log(`Dev server at http://127.0.0.1:${PORT}`));
