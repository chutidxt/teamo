export default function Loading() {
  return (
    <main
      id="main"
      aria-busy="true"
      aria-label="กำลังโหลด"
      className="mx-auto max-w-6xl animate-pulse space-y-6 px-5 py-12"
    >
      <div className="bg-muted h-12 w-2/3 rounded-lg" />
      <div className="bg-muted h-6 w-1/2 rounded-lg" />
      <div className="grid gap-5 md:grid-cols-3">
        {[1, 2, 3].map((n) => (
          <div key={n} className="bg-muted h-64 rounded-xl" />
        ))}
      </div>
      <p className="text-muted-foreground text-sm">กำลังเตรียมพื้นที่ของคุณ…</p>
    </main>
  );
}
