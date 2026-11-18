import { ButtonLink } from "@/components/ui/button";
export default function AuthErrorPage() {
  return (
    <div className="flex flex-col gap-4">
      <h1 className="text-3xl font-bold">This link is unavailable</h1>
      <p className="text-gray-text">
        The link may have expired or already been used. Request a new one and
        open the most recent email.
      </p>
      <ButtonLink href="/verify-email" variant="secondary">
        Resend confirmation email
      </ButtonLink>
      <ButtonLink href="/forgot-password" variant="outline">
        Reset password
      </ButtonLink>
      <ButtonLink href="/login" variant="ghost">
        Back to log in
      </ButtonLink>
    </div>
  );
}
