// Shared auth helpers (Web Crypto, so they run in Vercel Middleware, Vercel Functions and Node).
// Files starting with "_" inside api/ are not exposed as endpoints by Vercel.
//
// Session cookie: "<expiry>.<signature>", signed with HMAC-SHA256(AUTH_SECRET).

export const COOKIE = "chispitas_pass";
const MAX_AGE = 400 * 24 * 3600; // ~13 months, the longest browsers keep a cookie

const enc = new TextEncoder();
const b64url = (buf) => btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");

async function hmac(secret, text) {
  const key = await crypto.subtle.importKey("raw", enc.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return b64url(await crypto.subtle.sign("HMAC", key, enc.encode(text)));
}

// Constant-time string comparison
export function same(a, b) {
  a = String(a ?? ""); b = String(b ?? "");
  let diff = a.length ^ b.length;
  for (let i = 0; i < Math.max(a.length, b.length); i++) diff |= (a.charCodeAt(i) || 0) ^ (b.charCodeAt(i) || 0);
  return diff === 0;
}

export function readCookie(header, name = COOKIE) {
  const m = String(header || "").match(new RegExp(`(?:^|;\\s*)${name}=([^;]+)`));
  return m ? decodeURIComponent(m[1]) : null;
}

export async function makeSessionCookie(secret, { secure = true } = {}) {
  const exp = Math.floor(Date.now() / 1000) + MAX_AGE;
  const value = `${exp}.${await hmac(secret, `v1.${exp}`)}`;
  return `${COOKIE}=${value}; Path=/; Max-Age=${MAX_AGE}; HttpOnly; SameSite=Lax${secure ? "; Secure" : ""}`;
}

export async function isAuthed(cookieHeader, secret) {
  if (!secret) return false;
  const v = readCookie(cookieHeader);
  if (!v) return false;
  const [exp, sig] = v.split(".");
  if (!/^\d+$/.test(exp) || Number(exp) < Date.now() / 1000) return false;
  return same(sig, await hmac(secret, `v1.${exp}`));
}

// The gate is on only when both env vars exist (so local dev without them keeps working)
export const gateEnabled = (env) => Boolean(env.GATE_CODE && env.AUTH_SECRET);
