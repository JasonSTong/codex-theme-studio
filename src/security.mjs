import { randomBytes, timingSafeEqual } from "node:crypto";

export function createAccessToken() {
  return randomBytes(32).toString("base64url");
}

function sameSecret(left, right) {
  if (typeof left !== "string" || typeof right !== "string") return false;
  const a = Buffer.from(left);
  const b = Buffer.from(right);
  return a.length === b.length && timingSafeEqual(a, b);
}

export function authorizeRequest(request, { token, port }) {
  const host = request.headers.host;
  if (host !== `127.0.0.1:${port}`) return { ok: false, status: 421, message: "Host 校验失败" };
  const origin = request.headers.origin;
  if (origin && origin !== `http://127.0.0.1:${port}`) {
    return { ok: false, status: 403, message: "Origin 校验失败" };
  }
  const fetchSite = request.headers["sec-fetch-site"];
  if (fetchSite && fetchSite !== "same-origin" && fetchSite !== "none") {
    return { ok: false, status: 403, message: "拒绝跨站请求" };
  }
  if (!sameSecret(request.headers["x-codex-theme-token"], token)) {
    return { ok: false, status: 401, message: "访问令牌无效" };
  }
  return { ok: true };
}

export const SECURITY_HEADERS = Object.freeze({
  "Content-Security-Policy": "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' blob: data:; connect-src 'self' http://127.0.0.1:* http://localhost:* http://[::1]:* https:; object-src 'none'; base-uri 'none'; frame-ancestors 'none'; form-action 'none'",
  "Referrer-Policy": "no-referrer",
  "X-Content-Type-Options": "nosniff",
  "X-Frame-Options": "DENY",
  "Cross-Origin-Opener-Policy": "same-origin",
  "Cross-Origin-Resource-Policy": "same-origin",
  "Cache-Control": "no-store",
});
