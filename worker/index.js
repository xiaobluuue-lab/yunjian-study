import { handleApi } from "./deepseek.js";

const headers = {
  "X-Content-Type-Options": "nosniff",
  "Referrer-Policy": "same-origin",
};

export async function handle(request, env, serveAsset, options) {
  const url = new URL(request.url);
  if (url.pathname.startsWith("/api/")) return handleApi(request, env, url, options);
  if (request.method !== "GET" && request.method !== "HEAD") return new Response(null, { status: 405, headers });
  return serveAsset(url.pathname, request.method === "HEAD", headers);
}
