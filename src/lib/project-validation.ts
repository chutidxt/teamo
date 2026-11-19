export type FieldErrors = Record<string, string>;
export type FormState = { error?: string; fieldErrors?: FieldErrors };

export const INVALID_LINK = "Invalid link. Start with https://";
export const REOPEN_EVENT = "Pick a new event date, or clear it, to reopen applications.";
export const REOPEN_DEADLINE = "Pick a new Apply by date, or clear it, to reopen applications.";
export const QUALIFY_PREFIX = "If we qualify:";
export const MIN_TEAM_MEMBERS = 2;
export const MAX_TEAM_MEMBERS = 99;
export const MIN_SEATS_FOR_OWNER_SKILLS = 2;
export const FIELD_ORDER = [
  "title",
  "project_type_id",
  "description",
  "event_url",
  "event_name",
  "organizer",
  "event_date",
  "prize",
  "event_location",
  "max_members",
  "deadline",
  "owner_position_id",
  "positions",
] as const;

export function isHttpLink(value: string): boolean {
  try {
    const url = new URL(value);
    return url.protocol === "http:" || url.protocol === "https:";
  } catch {
    return false;
  }
}

export const isDay = (value: string) => /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(Date.parse(value));

export type ProjectValues = {
  title: string;
  typeId: string;
  description: string;
  eventUrl: string;
  eventName: string;
  organizer: string;
  eventDate: string;
  prize: string;
  eventLocation: string;
  maxMembers: number;
  deadline: string;
  ownerPositionId: string;
  plannedSeats: number;
  today: string;
  savedEventDate?: string;
  savedDeadline?: string;
  accepting?: boolean;
};

const tooLong = (limit: number) => `Keep this under ${limit} characters.`;

export function validateProject(v: ProjectValues): FieldErrors {
  const errors: FieldErrors = {};

  if (!v.title.trim()) errors.title = "Enter a project name.";
  else if (v.title.trim().length > 150) errors.title = tooLong(150);
  if (!v.typeId) errors.project_type_id = "Choose a project type.";
  if (!v.description.trim()) errors.description = "Describe your project so people know what to expect.";

  if (v.eventUrl.trim() && !isHttpLink(v.eventUrl.trim())) errors.event_url = INVALID_LINK;
  else if (v.eventUrl.trim().length > 500) errors.event_url = tooLong(500);
  if (v.eventName.trim().length > 150) errors.event_name = tooLong(150);
  if (v.organizer.trim().length > 150) errors.organizer = tooLong(150);
  if (v.prize.trim().length > 255) errors.prize = tooLong(255);

  const eventDate = v.eventDate.trim();
  if (eventDate && v.accepting && isDay(eventDate) && eventDate < v.today) errors.event_date = REOPEN_EVENT;
  else if (eventDate && (!isDay(eventDate) || (eventDate < v.today && eventDate !== v.savedEventDate))) errors.event_date = "Pick a date that isn't in the past.";

  const location = v.eventLocation.trim();
  if (location.toLowerCase() === QUALIFY_PREFIX.toLowerCase()) errors.event_location = "Add a place after “If we qualify:”, or clear this field.";
  else if (location.length > 255) errors.event_location = tooLong(255);

  const validMax = Number.isInteger(v.maxMembers) && v.maxMembers >= MIN_TEAM_MEMBERS;
  if (!validMax) {
    errors.max_members = !Number.isFinite(v.maxMembers)
      ? "Enter how many people the team will have, including you."
      : !Number.isInteger(v.maxMembers)
        ? "Enter a whole number."
        : `A team needs at least ${MIN_TEAM_MEMBERS} people.`;
  } else if (v.maxMembers > MAX_TEAM_MEMBERS) {
    errors.max_members = `Teams can have up to ${MAX_TEAM_MEMBERS} people.`;
  } else if (v.plannedSeats > v.maxMembers) {
    errors.max_members = `Needs at least ${v.plannedSeats} for the positions below.`;
  }

  const deadline = v.deadline.trim();
  if (deadline && v.accepting && isDay(deadline) && deadline < v.today) errors.deadline = REOPEN_DEADLINE;
  else if (deadline && (!isDay(deadline) || (deadline < v.today && deadline !== v.savedDeadline))) errors.deadline = "Pick a date that isn't in the past.";
  else if (deadline && eventDate && isDay(eventDate) && deadline > eventDate) errors.deadline = "Apply by must be on or before the event date.";

  if (!v.ownerPositionId) errors.owner_position_id = "Choose your position.";

  if (validMax && v.maxMembers <= MAX_TEAM_MEMBERS && v.ownerPositionId && v.plannedSeats < v.maxMembers) {
    const missing = v.maxMembers - v.plannedSeats;
    errors.positions = `Add ${missing} more ${missing === 1 ? "opening" : "openings"} so all ${v.maxMembers} team members are filled.`;
  }
  return errors;
}
