import { ButtonLink } from "@/components/ui/button";

export default function NotFound() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-4 px-4 text-center">
      <h1 className="text-3xl font-bold">Page not found</h1>
      <p className="max-w-md text-sm text-gray-text">This page does not exist or you do not have access to it.</p>
      <ButtonLink href="/" variant="outline">
        Back to Home
      </ButtonLink>
    </main>
  );
}
