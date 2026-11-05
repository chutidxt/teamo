import { LoginForm } from "./login-form";

export default function LoginPage() {
  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-3xl font-bold">Welcome back to TEAMO</h1>
        <p className="mt-1 text-gray-text">Your projects and teams are waiting for you.</p>
      </div>
      <LoginForm />
    </div>
  );
}
