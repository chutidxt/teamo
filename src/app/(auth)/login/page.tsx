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
    </div>
  );
}
