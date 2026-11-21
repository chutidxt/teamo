"use client";

import { useRef, useState } from "react";
import { DatePicker } from "@/components/ui/date-picker";
import { Field, Input, Textarea } from "@/components/ui/field";
import { CheckIcon, ExternalLinkIcon } from "@/components/ui/icons";
import { eventNoun } from "@/lib/project-display";
import { EVENT_DESCRIPTION_MAX, INVALID_LINK, QUALIFY_PREFIX } from "@/lib/project-validation";

const LOCATION_SHORTCUTS = [
  { label: "If we qualify: ", text: `${QUALIFY_PREFIX} ` },
  { label: "Online", text: "Online" },
  { label: "On-site", text: "On-site" },
];

function hostOf(value: string): string | null {
  try {
    const url = new URL(value);
    return url.protocol === "http:" || url.protocol === "https:" ? url.hostname : null;
  } catch {
    return null;
  }
}

export type EventInitial = { url: string; name: string; organizer: string; prize: string; location: string; description: string };

export function EventFields({
  today,
  errors,
  date,
  onDateChange,
  initial,
  typeName,
}: {
  typeName?: string;
  initial?: EventInitial;
  today: string;
  errors: Record<string, string | undefined>;
  date: string;
  onDateChange: (value: string) => void;
}) {
  const noun = eventNoun(typeName);
  const [link, setLink] = useState(initial?.url ?? "");
  const [location, setLocation] = useState(initial?.location ?? "");
  const [description, setDescription] = useState(initial?.description ?? "");
  const locationInput = useRef<HTMLInputElement>(null);
  const trimmed = link.trim();
  const host = trimmed ? hostOf(trimmed) : null;
  const invalid = trimmed !== "" && !host;

  function applyShortcut(text: string) {
    setLocation(text);
    locationInput.current?.focus();
  }

  return (
    <div className="flex flex-col gap-4">
      <p className="text-sm text-gray-text">{noun} details appear on the project page when you add a description, location or link. Without one of these, only the name and date show, next to the project title.</p>
      <Field
        label={`${noun} link`}
        htmlFor="event_url"
        mark="optional"
        error={invalid ? INVALID_LINK : errors.event_url}
      >
        <Input
          id="event_url"
          name="event_url"
          type="url"
          inputMode="url"
          autoComplete="off"
          placeholder="e.g. https://hackathon.kmutt.ac.th"
          maxLength={500}
          value={link}
          onChange={(event) => setLink(event.target.value)}
          aria-invalid={invalid || Boolean(errors.event_url)}
        />
        {host && (
          <p className="inline-flex w-fit items-center gap-1.5 rounded-full border border-border bg-pure-white px-3 py-1 text-sm text-success">
            <CheckIcon className="size-4" />
            {host}
            <ExternalLinkIcon className="size-3.5" />
          </p>
        )}
      </Field>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label={`${noun} name`} htmlFor="event_name" mark="optional" error={errors.event_name}>
          <Input id="event_name" name="event_name" defaultValue={initial?.name} placeholder="e.g. KMUTT Hackathon 2026" maxLength={150} aria-invalid={Boolean(errors.event_name) || undefined} />
        </Field>
        <Field label="Organizer" htmlFor="organizer" mark="optional" error={errors.organizer}>
          <Input id="organizer" name="organizer" defaultValue={initial?.organizer} placeholder="e.g. Faculty of Science" maxLength={150} aria-invalid={Boolean(errors.organizer) || undefined} />
        </Field>
        <Field label={`${noun} date`} htmlFor="event_date" mark="optional" error={errors.event_date}>
          <DatePicker id="event_date" name="event_date" today={today} value={date} onChange={onDateChange} invalid={Boolean(errors.event_date)} />
        </Field>
        <Field label="Prize" htmlFor="prize" mark="optional" error={errors.prize}>
          <Input id="prize" name="prize" defaultValue={initial?.prize} placeholder="e.g. Cash prize or internship" maxLength={255} aria-invalid={Boolean(errors.prize) || undefined} />
        </Field>
      </div>

      <Field label={`${noun} description`} htmlFor="event_description" mark="optional" error={errors.event_description} hint={`A short summary so applicants know what the event is before opening the link. ${description.length} / ${EVENT_DESCRIPTION_MAX}`}>
        <Textarea
          id="event_description"
          name="event_description"
          placeholder="What happens at the event, who it is for, how teams are judged…"
          value={description}
          onChange={(event) => setDescription(event.target.value)}
          aria-invalid={Boolean(errors.event_description) || undefined}
        />
      </Field>

      <Field label="Location" htmlFor="event_location" mark="optional" error={errors.event_location}>
        <div className="flex flex-wrap gap-2">
          {LOCATION_SHORTCUTS.map((shortcut) => (
            <button
              key={shortcut.label}
              type="button"
              onClick={() => applyShortcut(shortcut.text)}
              className="relative after:absolute after:inset-x-0 after:-inset-y-1 after:content-[''] min-h-9 rounded-full bg-pure-white px-3 text-xs font-semibold text-navy ring-1 ring-inset ring-border hover:ring-primary focus-visible:outline-2 focus-visible:outline-primary"
            >
              {shortcut.label}
            </button>
          ))}
        </div>
        <Input
          ref={locationInput}
          id="event_location"
          name="event_location"
          placeholder="e.g. KMUTT Bangmod, Building CB2"
          maxLength={255}
          value={location}
          onChange={(event) => setLocation(event.target.value)}
          aria-invalid={Boolean(errors.event_location) || undefined}
        />
      </Field>
    </div>
  );
}
