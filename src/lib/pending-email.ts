import "server-only";
import { cookies } from "next/headers";

export const PENDING_EMAIL = "teamo-pending-email";
export async function rememberPendingEmail(email: string) {
  (await cookies()).set(PENDING_EMAIL, email, {
    httpOnly: true,
    secure: Boolean(process.env.APP_URL?.startsWith("https://")),
    sameSite: "lax",
    path: "/",
    maxAge: 3600,
  });
}
