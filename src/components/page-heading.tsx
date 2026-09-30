export function PageHeading({
  eyebrow,
  title,
  description,
  children,
}: {
  eyebrow: string;
  title: string;
  description: string;
  children?: React.ReactNode;
}) {
  return (
    <div className="mb-9 flex flex-wrap items-end justify-between gap-5">
      <div>
        <p className="text-primary mb-3 text-xs font-bold tracking-widest uppercase">
          {eyebrow}
        </p>
        <h1 className="text-3xl leading-tight font-bold tracking-tight sm:text-4xl">
          {title}
        </h1>
        <p className="text-muted-foreground mt-3 max-w-2xl text-sm leading-7">
          {description}
        </p>
      </div>
      {children}
    </div>
  );
}
