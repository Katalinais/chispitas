// POST /api/login  { code }  → sets the signed session cookie when the code matches GATE_CODE.
// Brute-force brake: every wrong try waits ~0.8 s, and after 5 wrong tries an IP is locked out
// for a while (doubling each time). The counter lives in the function instance's memory, so it is
// best-effort; for a stronger limit add a Vercel Firewall rate-limit rule on /api/login.
import { gateEnabled, makeSessionCookie, same } from "./_auth.js";

const tries = new Map(); // ip -> { fails, lockedUntil, lockMs }
const FREE_TRIES = 5;

const json = (body, status = 200, headers = {}) =>
  new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json", "cache-control": "no-store", ...headers } });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

export async function POST(request) {
  const env = process.env;
  if (!gateEnabled(env)) return json({ ok: true }); // gate off

  const ip = (request.headers.get("x-real-ip") || request.headers.get("x-forwarded-for") || "local").split(",")[0].trim();
  const t = tries.get(ip) || { fails: 0, lockedUntil: 0, lockMs: 60_000 };
  if (t.lockedUntil > Date.now()) {
    return json({ error: "locked", retryIn: Math.ceil((t.lockedUntil - Date.now()) / 1000) }, 429);
  }

  let code = "";
  try { code = String((await request.json()).code || "").replace(/\D/g, ""); } catch { /* bad body */ }

  if (!same(code, String(env.GATE_CODE).replace(/\D/g, ""))) {
    t.fails++;
    if (t.fails >= FREE_TRIES) { t.lockedUntil = Date.now() + t.lockMs; t.lockMs = Math.min(t.lockMs * 2, 3_600_000); t.fails = 0; }
    tries.set(ip, t);
    await sleep(800);
    return json({ error: "wrong" }, 401);
  }

  tries.delete(ip);
  const secure = new URL(request.url).protocol === "https:";
  return json({ ok: true }, 200, { "set-cookie": await makeSessionCookie(env.AUTH_SECRET, { secure }) });
}
