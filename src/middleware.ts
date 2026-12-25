import { defineMiddleware } from "astro:middleware";

const securityHeaders = {
  "Strict-Transport-Security": "max-age=31536000",
  "X-Content-Type-Options": "nosniff",
  "X-Frame-Options": "DENY",
  "Referrer-Policy": "strict-origin-when-cross-origin",
  "Permissions-Policy": "camera=(), microphone=(), geolocation=()",
};

const INLINE_SCRIPT = /<script\b(?![^>]*\bsrc=)[^>]*>([\s\S]*?)<\/script>/gi;

const inlineScriptHashes = async (html: string) => {
  const encoder = new TextEncoder();
  const hashes: string[] = [];

  for (const match of html.matchAll(INLINE_SCRIPT)) {
    const digest = await crypto.subtle.digest("SHA-256", encoder.encode(match[1]));
    const base64 = btoa(String.fromCharCode(...new Uint8Array(digest)));
    hashes.push(`'sha256-${base64}'`);
  }

  return hashes;
};

const addHashes = (csp: string, hashes: string[]) => {
  let updated = csp;
  for (const hash of hashes) {
    if (updated.includes(hash)) continue;
    updated = updated.replace(/script-src([^;]*)/i, `script-src$1 ${hash}`);
  }
  return updated;
};

export const onRequest = defineMiddleware(async (_context, next) => {
  const response = await next();
  for (const [header, value] of Object.entries(securityHeaders)) {
    if (!response.headers.has(header)) response.headers.set(header, value);
  }

  const csp = response.headers.get("content-security-policy");
  const contentType = response.headers.get("content-type") ?? "";

  if (csp && contentType.includes("text/html")) {
    const html = await response.text();
    const headers = new Headers(response.headers);
    headers.set("content-security-policy", addHashes(csp, await inlineScriptHashes(html)));
    return new Response(html, {
      status: response.status,
      statusText: response.statusText,
      headers,
    });
  }

  return response;
});
