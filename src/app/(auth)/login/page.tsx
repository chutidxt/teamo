import { AuthLink } from "../auth-link";
import { LoginForm } from "./login-form";
import { MicrosoftLoginForm } from "./microsoft-login-form";
import { FormError } from "@/components/ui/field";
import { authError } from "@/lib/errors";

export default async function LoginPage({ searchParams }: PageProps<"/login">) {
  const params = await searchParams;
  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-3xl font-bold">Welcome back to TEAMO</h1>
        <p className="mt-1 text-gray-text">Your projects and teams are waiting for you.</p>
      </div>
      {params.microsoft === "failed" && <FormError message={authError({ code: "oauth_failed" })} />}
      <LoginForm />
      <MicrosoftLoginForm />
      <div className="flex flex-col gap-2 text-center text-sm text-gray-text">
        <p>
          Don&apos;t have an account? <AuthLink href="/signup" className="font-semibold text-navy">Sign up</AuthLink>
        </p>
        <p>
          Haven&apos;t confirmed your email? <AuthLink href="/verify-email">Resend confirmation email</AuthLink>
        </p>
      </div>
    </div>
  );
}
