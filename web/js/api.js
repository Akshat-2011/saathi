// Fetch wrappers. Every call resolves to null on 404, any non-OK status, a non-JSON body or a
// network error, so the static build (GitHub Pages, no backend) just falls back to the browser.
// Paths are relative ("api/...", "shared/...") so the same files work at / and under /saathi/.

async function call(path, init = {}, timeoutMs = 8000) {
  const ctl = typeof AbortController === "function" ? new AbortController() : null;
  const timer = ctl ? setTimeout(() => ctl.abort(), timeoutMs) : 0;
  try {
    const r = await fetch(path, { ...init, signal: ctl?.signal });
    if (!r.ok) return null;
    return await r.json();
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

export const apiGet = (path, timeoutMs) => call(path, { headers: { accept: "application/json" } }, timeoutMs);

export const apiPost = (path, body, timeoutMs) => call(path, {
  method: "POST",
  headers: { "content-type": "application/json", accept: "application/json" },
  body: JSON.stringify(body ?? {}),
}, timeoutMs);

export const apiPostForm = (path, form, timeoutMs) => call(path, { method: "POST", body: form }, timeoutMs);

/** GET /api/info, or null when there is no backend. */
export async function getInfo() {
  const info = await apiGet("api/info", 2500);
  return info && typeof info.sarvam === "boolean" ? info : null;
}

/** Shared JSON next to the page (FastAPI and Pages), or one level up (repo-root static server). */
export async function loadShared(rel) {
  for (const base of ["shared/", "../shared/"]) {
    const data = await apiGet(base + rel, 6000);
    if (data) return data;
  }
  throw new Error(`could not load shared/${rel}`);
}
