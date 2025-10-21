export const config = { runtime: "edge" };

// Your real DFD origin
const TARGET_ORIGIN = "https://acquire.dev.steerhealth.io";

// Allow these sites to embed it
const FRAME_ANCESTORS = [
  "'self'",
  "https://chat.openai.com",
  "https://chatgpt.com",
].join(" ");

function mergeFrameAncestors(csp, allowed) {
  const parts = (csp || "").split(";").map(s => s.trim()).filter(Boolean);
  const idx = parts.findIndex(p => p.toLowerCase().startsWith("frame-ancestors"));
  const rule = `frame-ancestors ${allowed}`;
  if (idx >= 0) parts[idx] = rule; else parts.push(rule);
  return parts.join("; ");
}

export default async function handler(req) {
  const url = new URL(req.url);
  const upstreamPath = url.pathname.replace(/^\\/api\\/proxy/, "") || "/";
  const upstream = TARGET_ORIGIN.replace(/\\/+$|$/,"") + upstreamPath + (url.search || "");

  const res = await fetch(upstream, {
    method: req.method,
    headers: req.headers,
    redirect: "manual",
  });

  const headers = new Headers(res.headers);
  headers.delete("x-frame-options");
  headers.delete("X-Frame-Options");

  const existing = headers.get("content-security-policy") || headers.get("Content-Security-Policy");
  const merged = mergeFrameAncestors(existing, FRAME_ANCESTORS);
  if (merged) headers.set("content-security-policy", merged);

  return new Response(res.body, {
    status: res.status,
    statusText: res.statusText,
    headers,
  });
}
