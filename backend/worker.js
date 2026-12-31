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

export default {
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
      const expected = env.BACKEND_UPDATE_TOKEN;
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
      const bodyBytes = await request.arrayBuffer();
      if (bodyBytes.byteLength > maxBodyBytes) return json({ error: "Request body exceeds the 56 MB gateway limit." }, 413, cors);
      const safeHeaders = new Headers(request.headers);
      safeHeaders.delete("Content-Length");
      request = new Request(request.url, { method: request.method, headers: safeHeaders, body: bodyBytes });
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
