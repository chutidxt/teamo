import { EmailForm } from "../email-form";
export default function ForgotPasswordPage() {
  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-3xl font-bold">Forgot your password?</h1>
        <p className="mt-2 text-gray-text">
          Receive a link to reset your Teamo password.
        </p>
      </div>
      <EmailForm kind="recovery" />
    </div>
  );
}
