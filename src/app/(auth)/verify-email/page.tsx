import { EmailForm } from "../email-form";
export default function VerifyEmailPage() {
  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-3xl font-bold">Confirm your email</h1>
        <p className="mt-2 text-gray-text">
          Need a new confirmation link? Enter the email you used to sign up.
        </p>
      </div>
      <EmailForm kind="signup" />
    </div>
  );
}
