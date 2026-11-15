"use client";

import { startTransition, useActionState, useEffect, useRef, useState, type ReactNode } from "react";
import { EventFields, NON_EVENT_TYPE } from "@/components/projects/event-fields";
import { PositionTable, type RoleRow } from "@/components/projects/position-table";
import { SeatStrip } from "@/components/projects/seat-strip";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { ConfirmModal } from "@/components/ui/confirm-modal";
import { DatePicker } from "@/components/ui/date-picker";
import { Field, FormError, Input, Select, Textarea } from "@/components/ui/field";
import { SearchPicker } from "@/components/ui/search-picker";
import { ImageUpload } from "@/components/ui/image-upload";
import { FIELD_ORDER, MAX_TEAM_MEMBERS, MIN_TEAM_MEMBERS, validateProject, type FieldErrors } from "@/lib/project-validation";
import { useLeaveGuard } from "@/lib/use-leave-guard";
import { createProject, type FormState } from "./actions";

type Option = { id: string; name: string };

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

export function CreateProjectForm({
  today,
  backHref,
  types,
  positions,
  skills,
}: {
  today: string;
  backHref: string;
  types: Option[];
  positions: Option[];
  skills: Option[];
}) {
  const formRef = useRef<HTMLFormElement>(null);
  const focusFirstError = useRef(false);
  const [state, formAction, pending] = useActionState<FormState, FormData>(createProject, {});
  const [typeId, setTypeId] = useState("");
  const [maxMembers, setMaxMembers] = useState("");
  const [ownerPositionId, setOwnerPositionId] = useState("");
  const [roles, setRoles] = useState<RoleRow[]>([]);
  const [eventDate, setEventDate] = useState("");
  const [deadline, setDeadline] = useState("");
  const [errors, setErrors] = useState<FieldErrors>({});
  const [touched, setTouched] = useState(false);
  const [pendingType, setPendingType] = useState<string | null>(null);
  const { requestLeave, dialog: leaveDialog, releaseGuard, rearmGuard } = useLeaveGuard({ dirty: touched || Boolean(typeId || maxMembers || ownerPositionId || eventDate || deadline || roles.length > 0), href: backHref });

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

  const maxError = errors.max_members ?? (max > 0 && planned > max ? `${CAPACITY_PREFIX} ${planned} for the positions below.` : undefined);
  const deadlineError = errors.deadline ?? (deadline && eventDate && deadline > eventDate ? "Apply by must be on or before the event date." : undefined);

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

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const raw = String(data.get("max_members") ?? "").trim();
    const found = validateProject({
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
    });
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
      onChange={(event) => {
        setTouched(true);
        const target = event.target;
        const name = target instanceof HTMLInputElement || target instanceof HTMLSelectElement || target instanceof HTMLTextAreaElement ? target.name : "";
        if (name && errors[name]) setErrors(({ [name]: _cleared, ...rest }) => rest);
      }}
      className="flex flex-col gap-6"
    >
      <Section step={1} title="Project information">
        <div className="grid gap-4 md:grid-cols-[16rem_minmax(0,1fr)] md:gap-6 lg:grid-cols-[20rem_minmax(0,1fr)]">
          <ImageUpload name="image" label="Project cover image" optional shape="cover" maxSide={1280} crop />
          <div className="flex flex-col gap-4">
            <Field label="Project name" htmlFor="title" mark="required" error={errors.title}>
              <Input id="title" name="title" maxLength={150} placeholder="e.g. Smart Campus Challenge" {...invalid("title")} />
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
            errors={errors}
            date={eventDate}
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

        <Field label="Your position" htmlFor="owner_position_id" mark="required" hint="You're added to the team automatically." error={errors.owner_position_id}>
          <SearchPicker
            id="owner_position_id"
            label="Your position"
            options={positions}
            value={ownerPositionId}
            onChange={chooseOwnerPosition}
            placeholder="What will you do on this team?"
            searchPlaceholder="Search positions…"
            invalid={Boolean(errors.owner_position_id)}
            describedBy={errors.owner_position_id ? "owner_position_id-error" : undefined}
          />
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
          {pending ? "Publishing…" : "Publish project"}
        </Button>
      </div>

      {pendingType && (
        <ConfirmModal
          title="Switch to Personal Project?"
          description="The event details you filled in will be removed."
          confirmLabel="Remove details"
          onConfirm={() => {
            setTypeId(pendingType);
            setPendingType(null);
            setEventDate("");
          }}
          onCancel={() => setPendingType(null)}
        />
      )}
      {leaveDialog}
    </form>
  );
}
