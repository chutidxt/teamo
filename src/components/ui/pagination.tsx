import Link from "next/link";
import { ChevronLeftIcon, ChevronRightIcon } from "@/components/ui/icons";
import { cn } from "@/lib/cn";

type Props = {
  page: number;
  totalPages: number;
  basePath: string;
  params?: Record<string, string | undefined>;
  paramName?: string;
  label?: string;
};

export function pageWindow(page: number, totalPages: number): (number | null)[] {
  const wanted = new Set([1, totalPages, page - 1, page, page + 1]);
  const pages = [...wanted].filter((n) => n >= 1 && n <= totalPages).sort((a, b) => a - b);
  const out: (number | null)[] = [];
  pages.forEach((n, i) => {
    if (i > 0 && n - pages[i - 1] > 1) out.push(null);
    out.push(n);
  });
  return out;
}

const item =
  "inline-flex min-h-11 min-w-11 items-center justify-center rounded-md px-2 text-sm font-medium text-gray-text transition-colors hover:text-navy focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary";

export function Pagination({ page, totalPages, basePath, params = {}, paramName = "page", label = "Pagination" }: Props) {
  if (totalPages <= 1) return null;

  const hrefFor = (n: number) => {
    const qs = new URLSearchParams();
    for (const [k, v] of Object.entries(params)) if (v && k !== paramName) qs.set(k, v);
    if (n > 1) qs.set(paramName, String(n));
    const s = qs.toString();
    return s ? `${basePath}?${s}` : basePath;
  };

  const arrow = (target: number, text: string, Icon: typeof ChevronLeftIcon) => {
    const disabled = target < 1 || target > totalPages;
    return disabled ? (
      <span aria-disabled className={cn(item, "cursor-not-allowed opacity-40 hover:text-gray-text")}>
        <Icon aria-hidden className="size-5" />
        <span className="sr-only">{text}</span>
      </span>
    ) : (
      <Link href={hrefFor(target)} className={item}>
        <Icon aria-hidden className="size-5" />
        <span className="sr-only">{text}</span>
      </Link>
    );
  };

  return (
    <nav aria-label={label} className="flex items-center justify-center">
      <ul className="flex flex-wrap items-center justify-center gap-0.5">
        <li>{arrow(page - 1, "Previous page", ChevronLeftIcon)}</li>
        {pageWindow(page, totalPages).map((n, i) => (
          <li key={n ?? `gap-${i}`}>
            {n === null ? (
              <span aria-hidden className="inline-flex min-h-11 min-w-11 items-center justify-center text-gray-text">
                …
              </span>
            ) : n === page ? (
              <span aria-current="page" className={cn(item, "font-bold text-primary hover:text-primary")}>
                <span className="sr-only">Page </span>
                {n}
              </span>
            ) : (
              <Link href={hrefFor(n)} className={item}>
                <span className="sr-only">Page </span>
                {n}
              </Link>
            )}
          </li>
        ))}
        <li>{arrow(page + 1, "Next page", ChevronRightIcon)}</li>
      </ul>
    </nav>
  );
}
