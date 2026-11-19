"use client";

import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { ButtonLink } from "@/components/ui/button";
import { Combobox, type ComboboxOption } from "@/components/ui/combobox";
import { Field, Input, Select } from "@/components/ui/field";
import { ChevronRightIcon, CloseIcon, SearchIcon } from "@/components/ui/icons";
import { cn } from "@/lib/cn";

export type Option = { value: string; label: string };

export type FilterValues = {
  closed: boolean;
  q: string;
  type: string;
  position: string;
  skill: string;
  sort: string;
};

export const FORM_ID = "explore-filters";

type Props = {
  values: FilterValues;
  types: Option[];
  positions: Option[];
  skills: Option[];
  mySkillIds: string[];
};

const clearControls = () => {
  const form = document.getElementById(FORM_ID) as HTMLFormElement | null;
  form?.querySelectorAll<HTMLInputElement | HTMLSelectElement>("input[type=search], select").forEach((el) => (el.value = ""));
  form?.querySelectorAll<HTMLInputElement>("input[type=checkbox]").forEach((el) => (el.checked = false));
  const sort = document.getElementById("sort") as HTMLSelectElement | null;
  if (sort) sort.value = "latest";
};

const submitForm = () => (document.getElementById(FORM_ID) as HTMLFormElement | null)?.requestSubmit();

export function ProjectFilters({ values, types, positions, skills, mySkillIds }: Props) {
  const router = useRouter();
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const composing = useRef(false);
  const typing = useRef(false);
  const submitTyped = () => {
    typing.current = true;
    submitForm();
  };
  const [hasText, setHasText] = useState(values.q !== "");
  const activeCount = [values.type, values.position, values.skill].filter(Boolean).length;
  const [open, setOpen] = useState(activeCount > 0);
  const collapsed = open ? undefined : "max-sm:hidden";
  useEffect(() => () => clearTimeout(timer.current), []);

  useEffect(() => {
    const input = document.getElementById("q") as HTMLInputElement | null;
    if (input && document.activeElement !== input && input.value !== values.q) {
      input.value = values.q;
      setHasText(values.q !== "");
    }
  }, [values.q]);

  const mine = skills.filter((s) => mySkillIds.includes(s.value));
  const others = skills.filter((s) => !mySkillIds.includes(s.value));

  const onSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    clearTimeout(timer.current);
    const replace = typing.current;
    typing.current = false;
    const params = new URLSearchParams();
    new FormData(event.currentTarget).forEach((raw, key) => {
      const value = String(raw).trim();
      if (!value || (key === "sort" && value === "latest")) return;
      params.set(key, value);
    });
    const qs = params.toString();
    const url = qs ? `/explore?${qs}` : "/explore";
    if (url === `${window.location.pathname}${window.location.search}`) return;
    if (replace) router.replace(url, { scroll: false });
    else router.push(url, { scroll: false });
  };

  const clearSearch = () => {
    const input = document.getElementById("q") as HTMLInputElement | null;
    if (input) input.value = "";
    setHasText(false);
    clearTimeout(timer.current);
    submitForm();
    input?.focus();
  };

  return (
    <form
      id={FORM_ID}
      method="get"
      role="search"
      aria-label="Filter projects"
      onSubmit={onSubmit}
      className="grid gap-4 rounded-xl border border-border bg-pure-white p-5 sm:grid-cols-2 sm:items-start md:grid-cols-6 lg:grid-cols-[minmax(0,2fr)_repeat(3,minmax(0,1fr))_auto]"
    >
      <div className="sm:col-span-2 md:row-start-1 md:col-span-5 lg:col-span-1 lg:row-start-auto">
        <Field label="Search" htmlFor="q">
          <div className="relative">
            <SearchIcon className="pointer-events-none absolute left-3 top-1/2 size-5 -translate-y-1/2 text-gray-text" />
            <Input
              id="q"
              name="q"
              type="search"
              defaultValue={values.q}
              placeholder="Find a project to join"
              className="min-h-11 pl-10 pr-11 [&::-webkit-search-cancel-button]:appearance-none"
              onCompositionStart={() => {
                composing.current = true;
                clearTimeout(timer.current);
              }}
              onCompositionEnd={() => {
                composing.current = false;
                clearTimeout(timer.current);
                timer.current = setTimeout(submitTyped, 600);
              }}
              onChange={(e) => {
                setHasText(e.target.value !== "");
                clearTimeout(timer.current);
                if (composing.current) return;
                timer.current = setTimeout(submitTyped, 600);
              }}
            />
            {hasText && (
              <button
                type="button"
                aria-label="Clear search"
                onClick={clearSearch}
                className="group absolute right-0 top-1/2 flex size-11 -translate-y-1/2 items-center justify-center rounded-lg text-slate focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
              >
                <span className="flex size-5 items-center justify-center rounded-full bg-gray-bg transition-colors group-hover:bg-border">
                  <CloseIcon className="size-3" />
                </span>
              </button>
            )}
          </div>
        </Field>
      </div>

      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
        className="inline-flex min-h-11 items-center justify-between rounded-lg border border-border bg-pure-white px-4 text-sm font-semibold text-navy sm:hidden"
      >
        <span>Filters{activeCount > 0 && <span className="ml-1.5 text-primary">({activeCount})</span>}</span>
        <ChevronRightIcon className={cn("size-5 text-gray-text transition-transform", open ? "-rotate-90" : "rotate-90")} />
      </button>

      <FilterSelect key={`type-${values.type}`} className={cn("md:col-span-2 lg:col-span-1", collapsed)} id="type" label="Project Type" all="All types" value={values.type} options={types} />
      <FilterCombobox key={`position-${values.position}`} className={cn("md:col-span-2 lg:col-span-1", collapsed)} id="position" label="Position" all="All positions" value={values.position} options={positions} />
      <FilterCombobox
        key={`skill-${values.skill}`}
        className={cn("md:col-span-2 lg:col-span-1", collapsed)}
        id="skill"
        label="Skill"
        all="All skills"
        value={values.skill}
        options={others}
        recommended={mine}
      />

      <div className={cn("flex flex-col gap-1.5 sm:col-span-1 md:col-span-1 md:col-start-6 md:row-start-1 lg:col-start-auto lg:row-start-auto", collapsed)}>
        <span aria-hidden="true" className="text-sm font-semibold leading-5 text-transparent max-sm:hidden select-none">Reset</span>
        <ButtonLink href="/explore" variant="slate" onClick={clearControls}>
          Reset
        </ButtonLink>
      </div>

      <noscript>
        <button type="submit" className="min-h-11 rounded-lg border border-navy px-4 text-sm font-semibold">
          Apply filters
        </button>
      </noscript>
    </form>
  );
}

export function SortSelect({ value }: { value: string }) {
  return (
    <div className="flex items-center gap-2">
      <label htmlFor="sort" className="whitespace-nowrap text-sm font-bold">
        Sort:
      </label>
      <Select id="sort" name="sort" form={FORM_ID} defaultValue={value || "latest"} onChange={submitForm} className="teamo-select-compact min-h-11 w-auto py-2">
        <option value="latest">Latest</option>
        <option value="deadline">Deadline soon</option>
      </Select>
    </div>
  );
}

function FilterSelect({
  id,
  label,
  all,
  value,
  options,
  className,
}: {
  className?: string;
  id: string;
  label: string;
  all: string;
  value: string;
  options: Option[];
}) {
  const [current, setCurrent] = useState(value);
  useEffect(() => {
    const select = document.getElementById(id) as HTMLSelectElement | null;
    if (!select || select.querySelector(":scope > button[data-selectedcontent]")) return;
    const button = document.createElement("button");
    button.type = "button";
    button.dataset.selectedcontent = "";
    button.append(document.createElement("selectedcontent"));
    select.prepend(button);
    return () => button.remove();
  }, [id]);
  const selectedLabel = options.find((o) => o.value === current)?.label ?? all;
  return (
    <div className={className}>
      <Field label={label} htmlFor={id}>
        <Select
          id={id}
          name={id}
          title={selectedLabel}
          defaultValue={value}
          onChange={(e) => {
            setCurrent(e.target.value);
            submitForm();
          }}
          className="min-h-11 py-2"
        >
          <option value="">{all}</option>
          {options.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </Select>
      </Field>
    </div>
  );
}

function FilterCombobox({
  id,
  label,
  all,
  value,
  options,
  recommended = [],
  className,
}: {
  className?: string;
  id: string;
  label: string;
  all: string;
  value: string;
  options: Option[];
  recommended?: Option[];
}) {
  const [current, setCurrent] = useState(value);
  const mounted = useRef(false);
  useEffect(() => {
    if (!mounted.current) {
      mounted.current = true;
      return;
    }
    submitForm();
  }, [current]);

  const items = useMemo<ComboboxOption[]>(
    () =>
      recommended.length > 0
        ? [
            ...recommended.map((o) => ({ ...o, group: "Recommended for you" })),
            ...options.map((o) => ({ ...o, group: "All skills" })),
          ]
        : options,
    [recommended, options],
  );

  return (
    <div className={className}>
      <Field label={label} htmlFor={id}>
        <Combobox
          id={id}
          name={id}
          options={items}
          allLabel={all}
          placeholder={all}
          value={current}
          onValueChange={setCurrent}
          searchGroups={false}
          clearOnType={false}
          emptyMessage={`No matching ${label.toLowerCase()}`}
          className="min-h-11 py-2"
        />
      </Field>
    </div>
  );
}

export function ClosedToggle({ checked }: { checked: boolean }) {
  return (
    <label className="inline-flex min-h-11 cursor-pointer items-center gap-2 whitespace-nowrap text-sm font-semibold text-navy">
      <input type="checkbox" name="closed" value="1" form={FORM_ID} defaultChecked={checked} onChange={submitForm} className="size-4 accent-primary" />
      <span className="sm:hidden">Closed projects</span>
      <span className="hidden sm:inline">Show closed projects</span>
    </label>
  );
}
