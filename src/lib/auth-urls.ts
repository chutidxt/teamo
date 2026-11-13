/** Email links use a trusted deployment URL, never the request's Host/Origin. */
export function authOrigin(value = process.env.APP_URL): string {
  const url = new URL(
    value ||
      (process.env.NODE_ENV === "production" ? "" : "http://localhost:3000"),
  );
  const local = ["localhost", "127.0.0.1", "[::1]"].includes(url.hostname);
  if (
    url.username ||
    url.password ||
    url.search ||
    url.hash ||
    url.pathname !== "/" ||
    (url.protocol !== "https:" && !(local && url.protocol === "http:"))
  ) {
    throw new Error(
      "APP_URL must be an HTTPS origin (HTTP is allowed for localhost).",
    );
  }
  return url.origin;
}
export function confirmationRedirect() {
  return `${authOrigin()}/auth/callback`;
}
// Supabase tokens are opaque (PKCE hashes may include a prefix). Supabase verifies authenticity.
export function verificationToken(value: string | null) {
  return Boolean(value && /^[A-Za-z0-9_-]{32,256}$/.test(value));
}
