import { useState } from "react";

type Rules<T extends Record<string, string>> = { [K in keyof T]?: (value: string, values: T) => string | undefined };

export function useFieldErrors<T extends Record<string, string>>(values: T, rules: Rules<T>) {
  const [touched, setTouched] = useState<Set<string>>(new Set());
  const [submitted, setSubmitted] = useState(false);

  const found = (Object.keys(values) as (keyof T & string)[]).map((name) => [name, rules[name]?.(values[name], values)] as const);

  return {
    error(name: keyof T & string) {
      return submitted || touched.has(name) ? found.find(([key]) => key === name)?.[1] : undefined;
    },
    touch(name: keyof T & string) {
      setTouched((previous) => new Set(previous).add(name));
    },
    submit() {
      setSubmitted(true);
      const first = found.find(([, message]) => message)?.[0];
      if (first) document.getElementById(first)?.focus();
      return !first;
    },
  };
}

export function useBannerError(state: object, message: string | undefined) {
  const [dismissed, setDismissed] = useState<object | null>(null);
  return { message: dismissed === state ? undefined : message, dismiss: () => setDismissed(state) };
}
