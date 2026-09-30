export function Notice({
  error,
  success,
}: {
  error?: string;
  success?: string;
}) {
  const text = error || success;
  return text ? (
    <div
      role={error ? "alert" : "status"}
      className="bg-secondary text-secondary-foreground rounded-lg border p-4 text-sm leading-6"
    >
      {text}
    </div>
  ) : null;
}
