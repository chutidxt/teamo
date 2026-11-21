import { SignUpForm } from "./signup-form";
import { MicrosoftLoginForm } from "../login/microsoft-login-form";

export default function SignUpPage() {
  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-3xl font-bold">Find your next project team</h1>
        <p className="mt-1 text-gray-text">Connect with KMUTT students by skills, roles, and projects.</p>
      </div>
      <SignUpForm />
      <MicrosoftLoginForm />
    </div>
  );
}
