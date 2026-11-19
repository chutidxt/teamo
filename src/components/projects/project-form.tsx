"use client";

import { startTransition, useActionState, useEffect, useRef, useState, type ReactNode } from "react";
import { EventFields, NON_EVENT_TYPE, type EventInitial } from "./event-fields";
import { PositionTable, type RoleRow } from "./position-table";
import { SeatStrip } from "./seat-strip";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { ConfirmModal } from "@/components/ui/confirm-modal";
import { DatePicker } from "@/components/ui/date-picker";
import { Field, FormError, Input, Select, Textarea } from "@/components/ui/field";
import { Combobox } from "@/components/ui/combobox";
import { ImageUpload } from "@/components/ui/image-upload";
import { CLOSED_TEXT, recruitingHints } from "@/lib/project-display";
import { FIELD_ORDER, MAX_TEAM_MEMBERS, MIN_TEAM_MEMBERS, REOPEN_DEADLINE, REOPEN_EVENT, validateProject, type FieldErrors, type FormState } from "@/lib/project-validation";
import { useLeaveGuard } from "@/lib/use-leave-guard";

type Option = { id: string; name: string; group?: string };

export type ProjectInitial = {
  title: string;
  description: string;
  imageUrl: string | null;
  typeId: string;
  maxMembers: string;
  deadline: string;
  ownerPositionId: string;
  roles: RoleRow[];
  eventDate: string;
  event: EventInitial;
  status?: string;
};

const BLANK_EVENT: EventInitial = { url: "", name: "", organizer: "", prize: "", location: "" };
const BLANK: ProjectInitial = {
  title: "",
  description: "",
  imageUrl: null,
  typeId: "",
  maxMembers: "",
  deadline: "",
  ownerPositionId: "",
  roles: [],
  eventDate: "",
  event: BLANK_EVENT,
};

function snapshot(form: HTMLFormElement | null) {
  if (!form) return "";
  return JSON.stringify([...new FormData(form).entries()].map(([key, value]) => [key, value instanceof File ? `${value.name}:${value.size}` : value]));
}

const CHECK_ON_LEAVE = ["title", "project_type_id", "description", "max_members", "owner_position_id"];
const EVENT_FIELDS = ["event_url", "event_name", "organizer", "event_date", "prize", "event_location"];
const CAPACITY_PREFIX = "Needs at least";

function Section({ step, title, children }: { step: number; title: string; children: ReactNode }) {
  return (
    <Card className="flex flex-col gap-4 p-4 sm:p-6">
      <div className="flex items-center gap-3">
        <span aria-hidden="true" className="flex size-6 shrink-0 items-center justify-center rounded-full bg-primary text-xs font-semibold text-pure-white">
          {step}
        </span>
        <h2 className="text-xl font-bold">{title}</h2>
      </div>
      {children}
    </Card>
  );
}

export function ProjectForm({
  mode = "create",
  action,
  initial = BLANK,
  today,
  backHref,
  types,
  positions,
  skills,
  heading,
}: {
  heading?: ReactNode;
  mode?: "create" | "edit";
  action: (prev: FormState, formData: FormData) => Promise<FormState>;
  initial?: ProjectInitial;
  today: string;
  backHref: string;
  types: Option[];
  positions: Option[];
  skills: Option[];
}) {
  const editing = mode === "edit";
  const formRef = useRef<HTMLFormElement>(null);
  const focusFirstError = useRef(false);
  const [state, formAction, pending] = useActionState<FormState, FormData>(action, {});
  const [typeId, setTypeId] = useState(initial.typeId);
  const [maxMembers, setMaxMembers] = useState(initial.maxMembers);
  const [ownerPositionId, setOwnerPositionId] = useState(initial.ownerPositionId);
  const [roles, setRoles] = useState<RoleRow[]>(initial.roles);
  const [eventDate, setEventDate] = useState(initial.eventDate);
  const [eventSeed, setEventSeed] = useState(initial.event);
  const [deadline, setDeadline] = useState(initial.deadline);
  const [touched, setTouched] = useState(false);
  const [choice, setChoice] = useState(true);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [, setEdits] = useState(0);
  const [dirty, setDirty] = useState(false);
  const baseline = useRef<string | null>(null);
  const [confirmClose, setConfirmClose] = useState(false);
  const [confirmFull, setConfirmFull] = useState(false);
  const [pendingType, setPendingType] = useState<string | null>(null);
  const { requestLeave, dialog: leaveDialog, releaseGuard, rearmGuard } = useLeaveGuard({
    dirty,
    href: backHref,
    ...(editing ? { title: "Discard your changes?", description: "Your edits won't be saved." } : {}),
  });

  useEffect(() => {
    const now = snapshot(formRef.current);
    if (baseline.current === null) baseline.current = now;
    else setDirty(now !== baseline.current);
  });

  useEffect(() => {
    if (state.fieldErrors) {
      setErrors(state.fieldErrors);
      focusFirstError.current = true;
    }
    if (state.fieldErrors || state.error) rearmGuard();
  }, [state, rearmGuard]);

  useEffect(() => {
    if (!focusFirstError.current) return;
    focusFirstError.current = false;
    const first = FIELD_ORDER.find((name) => errors[name]);
    const element = first ? document.getElementById(first) : null;
    if (!element) return;
    element.scrollIntoView({ block: "center", behavior: "smooth" });
    element.focus({ preventScroll: true });
  }, [errors]);

  const selectedType = types.find((t) => t.id === typeId);
  const hasEvent = Boolean(selectedType) && selectedType?.name !== NON_EVENT_TYPE;
  const typed = Number(maxMembers);
  const max = maxMembers.trim() !== "" && Number.isInteger(typed) && typed >= MIN_TEAM_MEMBERS && typed <= MAX_TEAM_MEMBERS ? typed : 0;
  const planned = roles.reduce((sum, role) => sum + role.count, 0);
  const teamStep = hasEvent ? 3 : 2;

  const switchable = editing && (initial.status === "OPEN" || initial.status === "CLOSED");
  const deadlinePassed = deadline !== "" && deadline < today;
  const eventPassed = eventDate !== "" && eventDate < today;
  const full = roles.length > 0 && roles.every((role) => role.count === (role.minCount ?? 0));
  const accepting = touched ? choice : initial.status === "OPEN" && !deadlinePassed && !eventPassed && !full;
  const hints = switchable && !accepting ? recruitingHints({ full, eventPassed, deadlinePassed }) : [];
  const bannerText = hints.length > 0 ? hints.join(" ") : accepting ? "People can apply until the deadline." : CLOSED_TEXT;
  const eventErrors = { ...errors, event_date: errors.event_date ?? (switchable && accepting && eventPassed ? REOPEN_EVENT : undefined) };

  const maxError = errors.max_members ?? (max > 0 && planned > max ? `${CAPACITY_PREFIX} ${planned} for the positions below.` : undefined);
  const deadlineError = errors.deadline ?? (switchable && accepting && deadlinePassed ? REOPEN_DEADLINE : undefined) ?? (deadline && eventDate && deadline > eventDate ? "Apply by must be on or before the event date." : undefined);

  function changeRoles(next: RoleRow[]) {
    setRoles(next);
    setErrors(({ positions: _positions, max_members: _max, ...rest }) => rest);
  }

  const invalid = (name: string, message = errors[name]) => ({
    "aria-invalid": message ? true : undefined,
    "aria-describedby": message ? `${name}-error` : undefined,
  });

  function chooseOwnerPosition(id: string) {
    const previous = ownerPositionId;
    setOwnerPositionId(id);
    setErrors(({ positions: _cleared, owner_position_id: _owner, ...rest }) => rest);
    setRoles((current) => {
      const rest = current.filter((role) => role.positionId !== previous);
      if (!id) return rest;
      return rest.some((role) => role.positionId === id) ? rest : [...rest, { positionId: id, count: 1, skillIds: [] }];
    });
  }

  function hasEventData() {
    const form = formRef.current;
    return EVENT_FIELDS.some((name) => {
      const field = form?.elements.namedItem(name);
      return field instanceof HTMLInputElement && field.value.trim() !== "";
    });
  }

  function chooseType(id: string) {
    const next = types.find((t) => t.id === id);
    if (next?.name === NON_EVENT_TYPE && hasEvent && hasEventData()) setPendingType(id);
    else setTypeId(id);
  }

  function readValues(data: FormData) {
    const raw = String(data.get("max_members") ?? "").trim();
    return {
      title: String(data.get("title") ?? ""),
      typeId: String(data.get("project_type_id") ?? ""),
      description: String(data.get("description") ?? ""),
      eventUrl: String(data.get("event_url") ?? ""),
      eventName: String(data.get("event_name") ?? ""),
      organizer: String(data.get("organizer") ?? ""),
      eventDate: String(data.get("event_date") ?? ""),
      prize: String(data.get("prize") ?? ""),
      eventLocation: String(data.get("event_location") ?? ""),
      maxMembers: raw === "" ? NaN : Number(raw),
      deadline: String(data.get("deadline") ?? ""),
      ownerPositionId: String(data.get("owner_position_id") ?? ""),
      plannedSeats: planned,
      today,
      savedEventDate: initial.eventDate,
      savedDeadline: initial.deadline,
      accepting: switchable ? accepting : undefined,
    };
  }

  function handleBlur(event: React.FocusEvent<HTMLFormElement>) {
    const target = event.target;
    if (!(target instanceof HTMLInputElement || target instanceof HTMLSelectElement || target instanceof HTMLTextAreaElement)) return;
    const field = target.name || target.id;
    if (!CHECK_ON_LEAVE.includes(field)) return;
    const found = validateProject(readValues(new FormData(event.currentTarget)));
    const message = found[field];
    setErrors(({ [field]: _previous, ...rest }) => (message ? { ...rest, [field]: message } : rest));
  }

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const found = validateProject(readValues(data));
    if (!found.deadline && deadlineError) found.deadline = deadlineError;
    if (Object.keys(found).length > 0) {
      setErrors(found);
      focusFirstError.current = true;
      return;
    }
    setErrors({});
    releaseGuard();
    startTransition(() => formAction(data));
  }

  return (
    <form
      ref={formRef}
      noValidate
      onSubmit={handleSubmit}
      onBlur={handleBlur}
      onChange={(event) => {
        setEdits((n) => n + 1);
        const target = event.target;
        const name = target instanceof HTMLInputElement || target instanceof HTMLSelectElement || target instanceof HTMLTextAreaElement ? target.name : "";
        if (name && errors[name]) setErrors(({ [name]: _cleared, ...rest }) => rest);
      }}
      className="flex flex-col gap-6"
    >
      {editing && (
        <div className="flex flex-col gap-3">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between lg:gap-x-6">
            <div className="min-w-0">{heading}</div>
            {switchable && (
              <label className="flex min-h-11 w-full cursor-pointer items-center justify-between gap-4 rounded-xl bg-soft-peach px-4 py-3 lg:w-auto lg:justify-start lg:gap-3 lg:rounded-full lg:border lg:border-border lg:bg-pure-white lg:py-1.5 lg:pl-4 lg:pr-2">
                <span className="flex flex-col gap-0.5">
                  <span className="text-sm font-semibold">Accepting applications</span>
                  <span className="text-xs text-gray-text lg:hidden">{bannerText}</span>
                </span>
                <input
                  type="checkbox"
                  role="switch"
                  checked={accepting}
                  onChange={(event) => {
                    if (!event.target.checked) setConfirmClose(true);
                    else if (full) setConfirmFull(true);
                    else if (deadlinePassed || eventPassed) {
                      setErrors((current) => ({
                        ...current,
                        ...(eventPassed ? { event_date: REOPEN_EVENT } : {}),
                        ...(deadlinePassed ? { deadline: REOPEN_DEADLINE } : {}),
                      }));
                      focusFirstError.current = true;
                    } else {
                      setTouched(true);
                      setChoice(true);
                    }
                  }}
                  className="peer sr-only"
                />
                <span
                  aria-hidden="true"
                  className="relative h-7 w-12 shrink-0 rounded-full bg-gray-text/40 transition-colors after:absolute after:left-1 after:top-1 after:size-5 after:rounded-full after:bg-pure-white after:transition-transform peer-checked:bg-primary peer-checked:after:translate-x-5 peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-primary"
                />
              </label>
            )}
          </div>
          {hints.map((line) => (
            <p key={line} className="hidden text-right text-xs text-gray-text lg:block">
              {line}
            </p>
          ))}
          {initial.status && initial.status !== "OPEN" && initial.status !== "CLOSED" && (
            <p className="text-sm text-gray-text">This project is {initial.status.toLowerCase()}, so its recruitment status can&apos;t be changed.</p>
          )}
          {switchable && <input type="hidden" name="project_status" value={accepting ? "OPEN" : "CLOSED"} />}
        </div>
      )}
      <Section step={1} title="Project information">
        <div className="grid gap-4 md:grid-cols-[16rem_minmax(0,1fr)] md:gap-6 lg:grid-cols-[20rem_minmax(0,1fr)]">
          <ImageUpload
            name="image"
            label="Project cover image"
            optional
            shape="cover"
            maxSide={1280}
            crop
            initialUrl={initial.imageUrl}
            hint={editing ? "Saved when you save changes." : undefined}
            onChange={() => setEdits((n) => n + 1)}
          />
          <div className="flex flex-col gap-4">
            <Field label="Project name" htmlFor="title" mark="required" error={errors.title}>
              <Input id="title" name="title" defaultValue={initial.title} maxLength={150} placeholder="e.g. Smart Campus Challenge" {...invalid("title")} />
            </Field>
            <Field label="Project type" htmlFor="project_type_id" mark="required" error={errors.project_type_id}>
              <Select
                id="project_type_id"
                name="project_type_id"
                value={typeId}
                onChange={(event) => chooseType(event.target.value)}
                {...invalid("project_type_id")}
              >
                <option value="" disabled>
                  Choose a type
                </option>
                {types.map((type) => (
                  <option key={type.id} value={type.id}>
                    {type.name}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="Description" htmlFor="description" mark="required" error={errors.description}>
              <Textarea
                id="description"
                name="description"
                defaultValue={initial.description}
                placeholder="What is your project about? What will the team build, and who would be a good fit?"
                {...invalid("description")}
              />
            </Field>
          </div>
        </div>
      </Section>

      {hasEvent && (
        <Section step={2} title={`${selectedType?.name} details`}>
          <EventFields
            today={today}
            errors={eventErrors}
            date={eventDate}
            initial={eventSeed}
            onDateChange={(value) => {
              setEventDate(value);
              setErrors(({ event_date: _date, deadline: _deadline, ...rest }) => rest);
            }}
          />
        </Section>
      )}

      <Section step={teamStep} title="Team recruitment">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Team members" htmlFor="max_members" mark="required" hint="Total people, including you." error={maxError}>
            <Input
              id="max_members"
              name="max_members"
              type="number"
              inputMode="numeric"
              min={MIN_TEAM_MEMBERS}
              max={MAX_TEAM_MEMBERS}
              value={maxMembers}
              onChange={(event) => setMaxMembers(event.target.value)}
              {...invalid("max_members", maxError)}
            />
          </Field>
          <Field label="Apply by" htmlFor="deadline" mark="optional" hint="Applications close at 23:59 that day." error={deadlineError}>
            <DatePicker
              id="deadline"
              name="deadline"
              today={today}
              placeholder="Pick a date"
              max={eventDate || undefined}
              value={deadline}
              onChange={(value) => {
                setDeadline(value);
                setErrors(({ deadline: _deadline, ...rest }) => rest);
              }}
              invalid={Boolean(deadlineError)}
            />
          </Field>
        </div>

        <Field label="Your position" htmlFor="owner_position_id" mark="required" hint={editing ? "You can't change your position after publishing." : "You're added to the team automatically."} error={errors.owner_position_id}>
          {editing ? (
            <p id="owner_position_id" className="flex min-h-12 items-center rounded-xl border border-border bg-gray-bg px-4 text-sm font-semibold text-navy">
              {positions.find((position) => position.id === ownerPositionId)?.name}
            </p>
          ) : (
            <Combobox
              id="owner_position_id"
              aria-label="Your position"
              options={positions.map((position) => ({ value: position.id, label: position.name, group: position.group }))}
              value={ownerPositionId}
              onValueChange={chooseOwnerPosition}
              placeholder="What will you do on this team?"
              emptyMessage="No match. Try another word."
              aria-invalid={errors.owner_position_id ? true : undefined}
              aria-describedby={errors.owner_position_id ? "owner_position_id-error" : undefined}
              className="min-h-12"
            />
          )}
          <input type="hidden" name="owner_position_id" value={ownerPositionId} />
        </Field>

        <SeatStrip maxMembers={max} filled={planned} />

        <PositionTable positions={positions} skills={skills} ownerPositionId={ownerPositionId} maxMembers={max} value={roles} onChange={changeRoles} error={errors.positions} />
        <input
          type="hidden"
          name="positions"
          value={JSON.stringify(roles.map((r) => ({ position_id: r.positionId, required_count: r.count, skill_ids: r.skillIds })))}
        />
      </Section>

      <FormError message={state.error} />
      <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
        <Button type="button" variant="outline" onClick={requestLeave}>
          Cancel
        </Button>
        <Button type="submit" disabled={pending}>
          {editing ? (pending ? "Saving…" : "Save changes") : pending ? "Publishing…" : "Publish project"}
        </Button>
      </div>

      {confirmFull && (
        <ConfirmModal
          tone="neutral"
          title="All positions are filled"
          description="Everyone you need has joined, so nobody is left to apply. Raise Team members, then add openings to a position."
          confirmLabel="Add openings"
          cancelLabel="Cancel"
          onConfirm={() => {
            setConfirmFull(false);
            setTimeout(() => {
              const field = document.getElementById("max_members");
              field?.scrollIntoView({ block: "center", behavior: "smooth" });
              field?.focus({ preventScroll: true });
            }, 50);
          }}
          onCancel={() => setConfirmFull(false)}
        />
      )}
      {confirmClose && (
        <ConfirmModal
          tone="neutral"
          title="Close applications?"
          description="People won't be able to apply until you turn this back on. You can still review applications you already have."
          confirmLabel="Close applications"
          cancelLabel="Keep open"
          onConfirm={() => {
            setTouched(true);
            setChoice(false);
            setConfirmClose(false);
          }}
          onCancel={() => setConfirmClose(false)}
        />
      )}
      {pendingType && (
        <ConfirmModal
          title="Switch to Personal Project?"
          description="The event details you filled in will be removed."
          confirmLabel="Remove details"
          onConfirm={() => {
            setTypeId(pendingType);
            setPendingType(null);
            setEventDate("");
            setEventSeed(BLANK_EVENT);
          }}
          onCancel={() => setPendingType(null)}
        />
      )}
      {leaveDialog}
    </form>
  );
}
