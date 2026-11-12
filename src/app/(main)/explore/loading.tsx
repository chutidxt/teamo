export default function Loading() {
  return (
    <div role="status" aria-label="Loading projects" className="flex flex-col gap-8">
      <div className="flex flex-col gap-3">
        <div className="h-10 w-72 max-w-full animate-pulse rounded bg-border" />
        <div className="h-5 w-96 max-w-full animate-pulse rounded bg-border" />
      </div>
      <div className="h-24 animate-pulse rounded-xl border border-border bg-pure-white" />
      <ul className="grid grid-cols-1 gap-5 min-[640px]:grid-cols-2 min-[640px]:gap-6 lg:grid-cols-3">
        {Array.from({ length: 12 }, (_, i) => (
          <li key={i} className="h-[28rem] animate-pulse rounded-2xl border border-border bg-pure-white" />
        ))}
      </ul>
    </div>
  );
}
