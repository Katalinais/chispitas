// Content editor API for the deployed site (?edit=1, e.g. from a phone).
// GET  → every text field of js/data.js (read from GitHub, so it is always the latest version)
// POST → { changes: [{ path, value }] } patched into js/data.js and committed to GitHub;
//        Vercel then redeploys automatically (~1 min).
// Protected twice: middleware.js requires the gate cookie, and this endpoint requires the
// x-editor-key header to match EDITOR_PASSWORD.
// Env: EDITOR_PASSWORD, GITHUB_TOKEN (fine-grained, Contents: read & write on the repo),
//      GITHUB_REPO ("owner/name"), GITHUB_BRANCH (default "main").
import { same } from "./_auth.js";
import { parseStrings, patchStrings } from "./_data-file.js";

const FILE = "js/data.js";
const json = (body, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json", "cache-control": "no-store" } });

function github(env, path, init = {}) {
  return fetch(`https://api.github.com/repos/${env.GITHUB_REPO}/contents/${path}`, {
    ...init,
    headers: {
      authorization: `Bearer ${env.GITHUB_TOKEN}`,
      accept: "application/vnd.github+json",
      "x-github-api-version": "2022-11-28",
      "user-agent": "chispitas-editor",
      ...(init.headers || {}),
    },
  });
}

async function readData(env) {
  const r = await github(env, `${FILE}?ref=${encodeURIComponent(env.GITHUB_BRANCH || "main")}`);
  if (!r.ok) throw new Error(`GitHub read failed (${r.status})`);
  const d = await r.json();
  return { src: Buffer.from(d.content, "base64").toString("utf8"), sha: d.sha };
}

async function guard(request) {
  const env = process.env;
  if (!env.EDITOR_PASSWORD || !env.GITHUB_TOKEN || !env.GITHUB_REPO) return json({ error: "editor_not_configured" }, 503);
  if (!same(request.headers.get("x-editor-key"), env.EDITOR_PASSWORD)) {
    await new Promise((r) => setTimeout(r, 800)); // slow down guessing
    return json({ error: "wrong_password" }, 401);
  }
  return null;
}

export async function GET(request) {
  const denied = await guard(request);
  if (denied) return denied;
  try {
    const { src } = await readData(process.env);
    return json({ fields: parseStrings(src).map(({ path, value }) => ({ path, value })) });
  } catch (e) {
    return json({ error: e.message }, 502);
  }
}

export async function POST(request) {
  const denied = await guard(request);
  if (denied) return denied;
  const env = process.env;
  try {
    const { changes } = await request.json();
    if (!Array.isArray(changes) || !changes.length) return json({ error: "changes must be a non-empty array" }, 400);
    const { src, sha } = await readData(env);
    const out = patchStrings(src, changes);
    const r = await github(env, FILE, {
      method: "PUT",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        message: `content: edit ${changes.length} text${changes.length > 1 ? "s" : ""} from the editor`,
        content: Buffer.from(out, "utf8").toString("base64"),
        sha,
        branch: env.GITHUB_BRANCH || "main",
      }),
    });
    if (!r.ok) throw new Error(`GitHub commit failed (${r.status})`);
    const d = await r.json();
    return json({ saved: changes.length, live: false, commit: d.commit && d.commit.html_url });
  } catch (e) {
    return json({ error: e.message }, 400);
  }
}
