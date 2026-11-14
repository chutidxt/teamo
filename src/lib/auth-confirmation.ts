import "server-only";
import { cookies } from "next/headers";
import { confirmationType, validConfirmationToken } from "./auth-email";

export const CONFIRMATION_COOKIE = "teamo-auth-confirmation";

export async function pendingConfirmation() {
  const value = (await cookies()).get(CONFIRMATION_COOKIE)?.value;
  if (!value) return null;
  try {
    const data = JSON.parse(value);
    const type = confirmationType(data?.type);
    return type && validConfirmationToken(data?.token)
      ? { type, token: data.token as string }
      : null;
  } catch {
    return null;
  }
}
