"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Combobox, ComboboxPill, type ComboboxOption } from "@/components/ui/combobox";
import { CloseIcon, PlusIcon, TrashIcon } from "@/components/ui/icons";
import { MIN_SEATS_FOR_OWNER_SKILLS } from "@/lib/project-validation";

const STEP_BUTTON =
  "flex size-11 items-center justify-center text-lg text-navy hover:bg-gray-bg focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-primary disabled:cursor-not-allowed disabled:text-gray-text/40 disabled:hover:bg-transparent";

function Stepper({ value, onChange, label, canIncrease, min = 1 }: { value: number; onChange: (value: number) => void; label: string; canIncrease: boolean; min?: number }) {
  return (
    <div role="group" aria-label={label} className="inline-flex items-center overflow-hidden rounded-xl border border-border bg-pure-white">
      <button type="button" aria-label={`Decrease ${label}`} disabled={value <= min} onClick={() => onChange(value - 1)} className={STEP_BUTTON}>
        −
      </button>
      <output aria-live="polite" className="min-w-8 text-center font-semibold tabular-nums">
        {value}
      </output>
      <button type="button" aria-label={`Increase ${label}`} disabled={!canIncrease} onClick={() => onChange(value + 1)} className={STEP_BUTTON}>
        +
      </button>
    </div>
  );
}

export type RoleRow = { positionId: string; count: number; skillIds: string[]; minCount?: number; locked?: boolean };
type Option = { id: string; name: string; group?: string };
const toOptions = (list: Option[]): ComboboxOption[] => list.map((item) => ({ value: item.id, label: item.name, group: item.group }));

const COLUMNS = "sm:grid-cols-[minmax(0,1.1fr)_9.5rem_minmax(0,1.8fr)_2.75rem]";

const removeButton = "flex size-11 shrink-0 items-center justify-center rounded-lg text-danger hover:bg-danger/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary";

export function PositionTable({
  positions,
  skills,
  ownerPositionId,
  maxMembers,
  value,
  onChange,
  error,
}: {
  positions: Option[];
  skills: Option[];
  ownerPositionId: string;
  maxMembers: number;
  value: RoleRow[];
  onChange: (rows: RoleRow[]) => void;
  error?: string;
}) {
  const [choice, setChoice] = useState("");
  const nameOf = (list: Option[], id: string) => list.find((item) => item.id === id)?.name ?? "";
  const planned = value.reduce((sum, row) => sum + row.count, 0);
  const full = maxMembers < 1 || planned >= maxMembers;
  const taken = new Set(value.map((row) => row.positionId));
  const available = positions.filter((position) => !taken.has(position.id));
  const rows = [...value].sort((a, b) => Number(b.positionId === ownerPositionId) - Number(a.positionId === ownerPositionId));

  const update = (positionId: string, patch: Partial<RoleRow>) =>
    onChange(value.map((row) => (row.positionId === positionId ? { ...row, ...patch } : row)));

  function addPosition() {
    if (!choice || full) return;
    onChange([...value, { positionId: choice, count: 1, skillIds: [] }]);
    setChoice("");
  }

  const addLabel = !ownerPositionId
    ? "Choose your position first"
    : maxMembers < 1
      ? "Enter team members first"
      : full
        ? "Team is full"
        : available.length === 0
          ? "Every position is added"
          : "Choose a position";

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-1">
        <h3 className="text-base font-semibold">
          Positions you&apos;re looking for
          <span aria-hidden="true" className="ml-0.5 text-danger">
            *
          </span>
          <span className="sr-only"> (required)</span>
        </h3>
        <p className="text-sm text-gray-text">Pick a position, then set how many people you need.</p>
      </div>

      <div className="flex flex-col gap-3 sm:flex-row">
        <div className="min-w-0 sm:flex-1">
          <Combobox
            id="positions"
            aria-label="Position to add"
            options={toOptions(available)}
            value={choice}
            onValueChange={setChoice}
            placeholder={addLabel}
            emptyMessage="No match. Try another word."
            disabled={!ownerPositionId || full || available.length === 0}
            aria-invalid={Boolean(error) || undefined}
            aria-describedby={error ? "positions-error" : undefined}
            className="min-h-12"
          />
        </div>
        <Button type="button" variant="outline" onClick={addPosition} disabled={!choice || full} className="sm:shrink-0">
          <PlusIcon className="size-4" />
          Add position
        </Button>
      </div>

      {error && (
        <p id="positions-error" role="alert" className="-mt-2 text-xs font-semibold text-danger">
          {error}
        </p>
      )}

      <div className="flex flex-col gap-3 sm:gap-0">
        <div className={`hidden gap-3 border-b border-border pb-2 text-xs font-semibold text-gray-text sm:grid ${COLUMNS}`}>
          <span>Position</span>
          <span>Openings</span>
          <span>Recommended skills (optional)</span>
          <span />
        </div>

        {rows.map((row) => {
          const isOwner = row.positionId === ownerPositionId;
          const name = nameOf(positions, row.positionId);
          const unpicked = skills.filter((skill) => !row.skillIds.includes(skill.id));
          const canRemove = !isOwner && !row.locked;
          const skillsLocked = isOwner && row.count < MIN_SEATS_FOR_OWNER_SKILLS;
          const remove = () => onChange(value.filter((item) => item.positionId !== row.positionId));
          return (
            <div key={row.positionId} className={`grid gap-3 rounded-xl border border-border p-3 sm:items-start sm:rounded-none sm:border-0 sm:border-b sm:px-0 sm:py-4 ${COLUMNS}`}>
              <div className="flex min-h-10 items-center justify-between gap-2 sm:min-h-11 sm:justify-start">
                <div className="flex items-center gap-2">
                  <span className="font-semibold">{name}</span>
                  {isOwner && <span className="rounded-full bg-soft-peach px-2.5 py-0.5 text-xs font-semibold text-navy">You</span>}
                </div>
                {canRemove && (
                  <button
                    type="button"
                    aria-label={`Remove ${name}`}
                    onClick={remove}
                    className={`${removeButton} sm:hidden`}
                  >
                    <TrashIcon className="size-5" />
                  </button>
                )}
              </div>

              <div className="flex items-center justify-between gap-3 sm:block">
                <span className="text-sm text-gray-text sm:hidden">Openings</span>
                <Stepper
                  label={`${name} openings`}
                  value={row.count}
                  canIncrease={!full}
                  min={Math.max(1, row.minCount ?? 1)}
                  onChange={(count) => update(row.positionId, isOwner && count < MIN_SEATS_FOR_OWNER_SKILLS ? { count, skillIds: [] } : { count })}
                />
              </div>

              <div className="flex flex-col gap-2">
                {row.locked && !isOwner && (
                  <p className="text-xs text-gray-text">
                    {row.minCount ? `${row.minCount} accepted. ` : ""}Has applications, so it can&apos;t be removed.
                  </p>
                )}
                {isOwner && row.minCount !== undefined && <p className="text-xs text-gray-text">Your position can&apos;t be changed or removed.</p>}
                <span className="text-sm text-gray-text sm:hidden">Recommended skills (optional)</span>
                <div className="flex flex-wrap items-center gap-2 sm:min-h-11">
                  {row.skillIds.map((skillId) => (
                    <button
                      key={skillId}
                      type="button"
                      aria-label={`Remove ${nameOf(skills, skillId)}`}
                      onClick={() => update(row.positionId, { skillIds: row.skillIds.filter((id) => id !== skillId) })}
                      className="group relative after:absolute after:inset-x-0 after:-inset-y-1 after:content-[''] inline-flex min-h-9 items-center gap-1.5 rounded-full bg-soft-peach px-3 text-xs font-semibold text-navy ring-1 ring-inset ring-light-orange transition-colors hover:bg-pure-white focus-visible:bg-pure-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                    >
                      <span className="group-hover:line-through group-focus-visible:line-through">{nameOf(skills, skillId)}</span>
                      <CloseIcon className="size-3 text-gray-text" />
                    </button>
                  ))}
                  {skillsLocked ? (
                    <p className="text-xs text-gray-text">Skills are for people you&apos;re hiring. Add a second opening for this position to suggest some.</p>
                  ) : unpicked.length > 0 ? (
                    <ComboboxPill
                      id={`${row.positionId}-skill`}
                      label={`Add a skill for ${name}`}
                      options={toOptions(unpicked)}
                      onValueChange={(skillId) => update(row.positionId, { skillIds: [...row.skillIds, skillId] })}
                      placeholder="+ Skill"
                      searchPlaceholder="Search skills…"
                    />
                  ) : (
                    <p className="text-xs text-gray-text">You&apos;ve added every skill.</p>
                  )}
                </div>
              </div>

              <div className="hidden sm:flex sm:justify-end">
                {canRemove && (
                  <button
                    type="button"
                    aria-label={`Remove ${name}`}
                    onClick={remove}
                    className={removeButton}
                  >
                    <TrashIcon className="size-5" />
                  </button>
                )}
              </div>
            </div>
          );
        })}

        {rows.length === 0 && <p className="py-4 text-sm text-gray-text">Choose your position first, then add the positions you need.</p>}
      </div>
    </div>
  );
}
