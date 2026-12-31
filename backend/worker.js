const ALLOWED_ORIGINS = new Set([
  "https://rainbow-ai.pages.dev",
  "https://rainbowlord16.github.io"
]);

const json = (value, status, headers = {}) => new Response(JSON.stringify(value), {
  status,
  headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store", ...headers }
});

function safeEqual(a, b) {
  if (typeof a !== "string" || typeof b !== "string" || a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

function corsHeaders(origin) {
  return {
    "Access-Control-Allow-Origin": ALLOWED_ORIGINS.has(origin) ? origin : "",
    "Access-Control-Allow-Methods": "GET, POST, PUT, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type, Authorization",
    "Access-Control-Max-Age": "86400",
    "Vary": "Origin"
  };
}


const MAX_TRUTHLENS_SOURCES = 5;
const MAX_SOURCE_BYTES = 1_000_000;
const MAX_SOURCE_CHARS = 12_000;

function validatePublicSourceUrl(raw) {
  let url;
  try { url = new URL(String(raw || "")); } catch { throw new Error("Each evidence link must be a valid public HTTPS URL."); }
  const host = url.hostname.toLowerCase().replace(/^\[|\]$/g, "");
  const blockedHost = !host || host === "localhost" || host === "holy-mode-e139.herish-kondeti.workers.dev" || host.endsWith(".localhost") ||
    host.endsWith(".local") || host.endsWith(".internal") || host.endsWith(".test") ||
    host.endsWith(".invalid") || host.endsWith(".example") || host.endsWith(".nip.io") || host.endsWith(".sslip.io") || host.endsWith(".localtest.me") || !host.includes(".") ||
    /^\d+(?:\.\d+){3}$/.test(host) || host.includes(":");
  if (url.protocol !== "https:" || blockedHost || url.username || url.password ||
      (url.port && url.port !== "443") || url.hash) {
    throw new Error("Only public HTTPS web pages on the standard port can be checked. Private hosts, IP addresses, credentials, and custom ports are blocked.");
  }
  return url;
}

async function readLimitedBody(response, limit) {
  if (!response.body) return "";
  const reader = response.body.getReader();
  const chunks = [];
  let total = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      total += value.byteLength;
      if (total > limit) { await reader.cancel(); throw new Error("Evidence page exceeds the 1 MB retrieval limit."); }
      chunks.push(value);
    }
  } finally { try { reader.releaseLock(); } catch {} }
  const bytes = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) { bytes.set(chunk, offset); offset += chunk.byteLength; }
  return new TextDecoder("utf-8", { fatal: false }).decode(bytes);
}

async function retrieveEvidenceSource(rawUrl, index) {
  let current = validatePublicSourceUrl(rawUrl);
  let response = null;
  for (let hop = 0; hop <= 3; hop++) {
    response = await fetch(current.href, {
      method: "GET",
      redirect: "manual",
      signal: AbortSignal.timeout(12000),
      headers: { "Accept": "text/html, text/plain;q=0.9", "User-Agent": "RainbowTruthLens/1.0 (+https://rainbow-ai.pages.dev)" }
    });
    if ([301, 302, 303, 307, 308].includes(response.status)) {
      if (hop === 3) throw new Error("Evidence page redirected too many times.");
      const location = response.headers.get("Location");
      if (!location) throw new Error("Evidence page returned an invalid redirect.");
      current = validatePublicSourceUrl(new URL(location, current).href);
      continue;
    }
    break;
  }
  if (!response?.ok) throw new Error("Evidence page returned HTTP " + (response?.status || "unknown") + ".");
  const contentType = (response.headers.get("Content-Type") || "").split(";")[0].trim().toLowerCase();
  if (!["text/html", "application/xhtml+xml", "text/plain"].includes(contentType)) {
    throw new Error("Unsupported evidence format (" + (contentType || "unknown") + "). Use a public HTML or plain-text page.");
  }
  let title = current.hostname;
  let textContent = "";
  if (contentType === "text/plain") {
    textContent = await readLimitedBody(response, MAX_SOURCE_BYTES);
  } else {
    const html = await readLimitedBody(response, MAX_SOURCE_BYTES);
    const chunks = [];
    let titleText = "";
    let inTitle = false;
    const transformed = new HTMLRewriter()
      .on("script,style,noscript,svg,canvas,nav,footer,header,form,aside", { element(element) { element.remove(); } })
      .on("title", { text(text) { titleText += text.text; } })
      .on("body", { text(text) { if (chunks.join("").length < MAX_SOURCE_CHARS * 2) chunks.push(text.text); } })
      .transform(new Response(html, { headers: { "Content-Type": "text/html; charset=utf-8" } }));
    await transformed.text();
    title = titleText.replace(/\s+/g, " ").trim().slice(0, 240) || title;
    textContent = chunks.join(" ").replace(/\s+/g, " ").trim().slice(0, MAX_SOURCE_CHARS);
  }
  textContent = textContent.replace(/\s+/g, " ").trim().slice(0, MAX_SOURCE_CHARS);
  if (textContent.length < 80) throw new Error("Evidence page did not contain enough readable text to assess.");
  return { id: "source-" + (index + 1), url: current.href, title, content_type: contentType, text: textContent };
}

\nexport default {
  async fetch(request, env) {
    const origin = request.headers.get("Origin") || "";
    const cors = corsHeaders(origin);
    const url = new URL(request.url);

    if (origin && !ALLOWED_ORIGINS.has(origin)) {
      return new Response("Origin not allowed", { status: 403, headers: cors });
    }

    if (request.method === "OPTIONS") {
      return origin && ALLOWED_ORIGINS.has(origin)
        ? new Response(null, { status: 204, headers: cors })
        : new Response("Origin not allowed", { status: 403 });
    }

    if (url.pathname === "/_admin/backend-url") {
      if (request.method !== "PUT") return json({ error: "Method not allowed" }, 405, cors);
      const expected = env.RAINBOW_BACKEND_UPDATE_TOKEN || env.BACKEND_UPDATE_TOKEN;
      const supplied = request.headers.get("Authorization") || "";
      if (!expected) return json({ error: "Backend update authentication is not configured." }, 503, cors);
      if (!safeEqual(supplied, "Bearer " + expected)) return json({ error: "Unauthorized" }, 401, cors);

      let body;
      try { body = await request.json(); }
      catch { return json({ error: "Expected JSON body." }, 400, cors); }

      let candidate;
      try { candidate = new URL(String(body?.url || "")); }
      catch { return json({ error: "A valid HTTPS Quick Tunnel URL is required." }, 400, cors); }

      if (
        candidate.protocol !== "https:" ||
        !candidate.hostname.endsWith(".trycloudflare.com") ||
        candidate.username || candidate.password ||
        (candidate.pathname !== "/" && candidate.pathname !== "") ||
        candidate.search || candidate.hash
      ) {
        return json({ error: "Only an HTTPS Cloudflare Quick Tunnel origin is accepted." }, 400, cors);
      }

      await env.BACKEND_CONFIG.put("BACKEND_URL", candidate.origin);
      return json({ status: "updated", backend: candidate.origin }, 200, cors);
    }


    if (url.pathname === "/api/truthlens/analyze" && request.method === "POST") {
      if (!env.RAINBOW_INFERENCE_LIMITER) return json({ error: "Evidence analysis protection is not configured." }, 503, cors);
      const clientIp = request.headers.get("CF-Connecting-IP") || "unknown";
      const limit = await env.RAINBOW_INFERENCE_LIMITER.limit({ key: "truthlens:" + clientIp });
      if (!limit.success) return json({ error: "Too many evidence-analysis requests. Please wait before trying again." }, 429, cors);
      const declaredLength = Number(request.headers.get("Content-Length") || 0);
      if (declaredLength > 32_000) return json({ error: "TruthLens request exceeds the 32 KB limit." }, 413, cors);
      let body;
      try { body = JSON.parse(await readLimitedBody(request, 32_000)); }
      catch (error) {
        const message = String(error?.message || "Expected a JSON evidence request within the 32 KB limit.");
        return json({ error: message }, /exceeds/i.test(message) ? 413 : 400, cors);
      }
      const claim = String(body?.claim || "").trim();
      const links = Array.isArray(body?.sources) ? body.sources : [];
      if (!claim || claim.length > 12_000) return json({ error: "Enter a claim of 1 to 12,000 characters." }, 400, cors);
      if (links.length > MAX_TRUTHLENS_SOURCES) return json({ error: "TruthLens can inspect up to five sources per analysis." }, 400, cors);
      const backendOrigin = await env.BACKEND_CONFIG.get("BACKEND_URL");
      if (!backendOrigin) return json({ error: "Inference backend is offline. Start the Colab launcher." }, 503, cors);
      const internalSecret = env.RAINBOW_BACKEND_SHARED_SECRET;
      if (typeof internalSecret !== "string" || internalSecret.length < 32) return json({ error: "Backend request authentication is not configured." }, 503, cors);
      const evidence = [];
      const failures = [];
      for (let i = 0; i < links.length; i++) {
        try { evidence.push(await retrieveEvidenceSource(links[i], i)); }
        catch (error) { failures.push({ url: String(links[i]).slice(0, 500), error: String(error?.message || "Could not retrieve source.") }); }
      }
      if (!evidence.length) {
        return json({ verdict: "Unverified", confidence: 0, summary: links.length
          ? "No supplied sources could be retrieved and inspected. No factual verdict can be made."
          : "No evidence links were supplied. The claim has not been independently checked.",
          claims: [], sources: [], retrieval_failures: failures, evidence_checked: false }, 200, cors);
      }
      try {
        const upstream = new URL("/api/truthlens/analyze", backendOrigin);
        const response = await fetch(upstream.href, {
          method: "POST",
          headers: { "Content-Type": "application/json", "X-Rainbow-Internal-Auth": internalSecret },
          body: JSON.stringify({ claim, sources: evidence }),
          signal: AbortSignal.timeout(120000)
        });
        const result = await response.json().catch(() => null);
        if (!response.ok) return json({ error: result?.detail || result?.error || "Evidence analysis service failed." }, response.status, cors);
        return json({ ...result, sources: evidence.map(({ text, ...source }) => ({ ...source, retrieved: true })),
          retrieval_failures: failures, evidence_checked: true }, 200, cors);
      } catch (error) {
        return json({ error: "Evidence analysis service could not be reached. " + String(error?.message || "") }, 502, cors);
      }
    }

    if (!["GET", "POST", "HEAD"].includes(request.method)) {
      return json({ error: "Method not allowed" }, 405, cors);
    }

    if (url.pathname === "/call/predict" && request.method === "POST") {
      const clientIp = request.headers.get("CF-Connecting-IP") || "unknown";
      if (!env.RAINBOW_INFERENCE_LIMITER) {
        return json({ error: "Inference protection is not configured. Contact the Rainbow AI administrator." }, 503, cors);
      }
      const limit = await env.RAINBOW_INFERENCE_LIMITER.limit({ key: clientIp });
      if (!limit.success) return json({ error: "Too many inference requests. Please wait before trying again." }, 429, cors);
      const declaredLength = Number(request.headers.get("Content-Length") || 0);
      const maxBodyBytes = 56 * 1024 * 1024;
      if (declaredLength > maxBodyBytes) return json({ error: "Request body exceeds the 56 MB gateway limit." }, 413, cors);
      // Keep the incoming JSON stream intact. Buffering a base64-encoded image
      // payload here duplicates tens of megabytes in Worker memory. The FastAPI
      // gateway independently enforces the same limit for streamed/chunked bodies.

    }

    const backendOrigin = await env.BACKEND_CONFIG.get("BACKEND_URL");
    if (!backendOrigin) return json({ error: "Inference backend is offline. Start the Colab launcher." }, 503, cors);

    try {
      const upstream = new URL(backendOrigin);
      upstream.pathname = upstream.pathname.replace(/\/$/, "") + url.pathname;
      upstream.search = url.search;

      const headers = new Headers(request.headers);
      headers.delete("Host");
      headers.delete("Content-Length");

      if (url.pathname === "/call/predict" && request.method === "POST") {
        const internalSecret = env.RAINBOW_BACKEND_SHARED_SECRET;
        if (typeof internalSecret !== "string" || internalSecret.length < 32) {
          return json({ error: "Backend request authentication is not configured." }, 503, cors);
        }
        // Never trust or forward a credential supplied by the browser.
        headers.delete("X-Rainbow-Internal-Auth");
        headers.set("X-Rainbow-Internal-Auth", internalSecret);
      }

      const upstreamRequest = new Request(upstream.toString(), {
        method: request.method,
        headers,
        body: ["GET", "HEAD"].includes(request.method) ? undefined : request.body,
        redirect: "manual"
      });
      const response = await fetch(upstreamRequest);
      const responseHeaders = new Headers(response.headers);
      for (const [key, value] of Object.entries(cors)) if (value) responseHeaders.set(key, value);
      responseHeaders.set("Cache-Control", "no-store");
      responseHeaders.delete("content-length");
      return new Response(response.body, {
        status: response.status,
        statusText: response.statusText,
        headers: responseHeaders
      });
    } catch {
      return json({ error: "Inference backend connection failed. Restart or reconnect Colab." }, 502, cors);
    }
  }
};
