export function validEmail(email: string): boolean {
  return email.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

/** Unknown accounts stay neutral; transport and configuration failures do not. */
export function emailDeliveryFailed(
  error: { status?: number } | null,
): boolean {
  return Boolean(
    error && (!error.status || error.status >= 500 || error.status === 401),
  );
}

export function passwordError(
  password: string,
  confirm: string,
): string | undefined {
  if (password.length < 8 || password.length > 128)
    return "Use 8–128 characters for your password.";
  if (password !== confirm) return "Your passwords do not match.";
}

// Never construct emailed links from untrusted request headers.
export function appUrl(): string {
  const value =
    process.env.APP_URL ||
    (process.env.NODE_ENV !== "production" ? "http://localhost:3000" : "");
  if (!value)
    throw new Error("Set APP_URL to the public URL of this application.");
  const url = new URL(value);
  if (
    url.username ||
    url.password ||
    url.search ||
    url.hash ||
    url.pathname !== "/" ||
    (url.protocol !== "https:" &&
      !(
        url.protocol === "http:" &&
        ["localhost", "127.0.0.1"].includes(url.hostname)
      ))
  ) {
    throw new Error(
      "APP_URL must be an HTTPS origin (HTTP is allowed on localhost only).",
    );
  }
  return url.origin;
}

export function confirmationType(value: unknown): "signup" | "recovery" | null {
  return value === "signup" || value === "recovery" ? value : null;
}

export function callbackPath(value: string | null): string {
  return value === "/reset-password" ? value : "/onboarding";
}

// Supabase tokens are opaque: PKCE hashes include a prefix and are not SHA-256 hex strings.
export function validConfirmationToken(value: unknown): value is string {
  return typeof value === "string" && /^[A-Za-z0-9_-]{16,256}$/.test(value);
}
