export type OpenSeat = { name: string; remaining: number };

export function TeamSummary({ members, maxMembers, needs, className }: { members: number; maxMembers: number; needs: OpenSeat[]; className?: string }) {
  const open = needs.filter((need) => need.remaining > 0);
  return (
    <section aria-label="Team summary" className={`flex flex-col gap-4 rounded-xl border border-border bg-pure-white p-4 sm:p-5 ${className ?? ""}`}>
      <div>
        <p className="mb-1.5 text-xs text-gray-text">Team</p>
        <p className="text-xl font-semibold leading-6">{members}<span className="ml-1 text-xs font-normal text-gray-text">of {maxMembers} members</span></p>
      </div>
      <div>
        <p className="mb-1.5 text-xs text-gray-text">Open seats</p>
        {open.length > 0 ? (
          <ul className="flex flex-col gap-0.5">
            {open.map((need) => (
              <li key={need.name} className="flex min-h-8 items-center justify-between gap-3 text-sm">
                <span className="wrap-break-word">{need.name}</span>
                <span className="shrink-0 rounded-full bg-gray-bg px-2.5 py-0.5 text-xs font-medium text-slate">{need.remaining} {need.remaining === 1 ? "seat" : "seats"}</span>
              </li>
            ))}
          </ul>
        ) : <p className="text-sm">Team is complete</p>}
      </div>
    </section>
  );
}
