// Vercel Routing Middleware: nothing is served (page, data.js, images, audio, Spotify token…)
// unless the browser carries a valid signed session cookie. Without it, page navigations get
// the padlock page (gate.html) and everything else gets 401.
// Env vars: GATE_CODE (e.g. 0412) and AUTH_SECRET (long random string). Without them the gate is off.
import { gateEnabled, isAuthed } from "./api/_auth.js";

export const config = { matcher: "/:path*" };

const PUBLIC = new Set(["/gate.html", "/api/login"]);

// Same responses as next()/rewrite() from @vercel/functions, without adding a dependency
const next = () => new Response(null, { headers: { "x-middleware-next": "1" } });
const rewrite = (url) => new Response(null, { headers: { "x-middleware-rewrite": String(url) } });

export default async function middleware(request) {
  const env = process.env;
  if (!gateEnabled(env)) return next();

  const url = new URL(request.url);
  if (PUBLIC.has(url.pathname)) return next();
  if (await isAuthed(request.headers.get("cookie"), env.AUTH_SECRET)) return next();

  const wantsPage = request.method === "GET" && (request.headers.get("accept") || "").includes("text/html");
  if (wantsPage) return rewrite(new URL("/gate.html", url));
  return new Response("Unauthorized", { status: 401, headers: { "cache-control": "no-store" } });
}
