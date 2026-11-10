import fixture from "../docs/mock-data.json";

// Display-only examples. These identifiers are never sent to a database.
const base = fixture.tables.projects[0];
export const projects = [
  {
    id: "campus-buddy",
    title: "Campus Buddy",
    type: "Personal Project",
    category: "Life on campus",
    description:
      "Make campus feel a little smaller. A friendly guide to the places, people, and everyday things that make student life better.",
    short: "A better campus experience, built together.",
    skills: ["React", "Figma", "TypeScript"],
    roles: ["Frontend Developer", "UI/UX Designer"],
    members: 2,
    capacity: base.max_members,
    deadline: "30 Nov 2026",
    monogram: "cb",
    color: "peach",
    owned: true,
  },
  {
    id: "green-campus",
    title: "Green Campus",
    type: "Competition",
    category: "Sustainability",
    description:
      "Turn small daily choices into a greener campus. Help us build a simple way to discover and share sustainable habits.",
    short: "Small habits. A greener campus.",
    skills: ["Python", "React", "Figma"],
    roles: ["Backend Developer", "Frontend Developer"],
    members: 2,
    capacity: 5,
    deadline: "28 Nov 2026",
    monogram: "gc",
    color: "sage",
    owned: false,
  },
  {
    id: "study-planner",
    title: "Study Planner",
    type: "Hackathon",
    category: "Student tools",
    description:
      "Less time planning, more time learning. A shared study space for students who want to find their rhythm.",
    short: "Find your rhythm, one study session at a time.",
    skills: ["TypeScript", "Node.js"],
    roles: ["Backend Developer", "UI/UX Designer"],
    members: 2,
    capacity: 3,
    deadline: "24 Nov 2026",
    monogram: "sp",
    color: "lavender",
    owned: false,
  },
];
export type Project = (typeof projects)[number];
export type Status = "Pending" | "Accepted" | "Rejected" | "Cancelled";
export type Application = {
  id: number;
  name: string;
  project: string;
  position: string;
  status: Status;
  message: string;
  feedback?: string;
};
export const initialApplications: Application[] = [
  {
    id: 1,
    name: "Riley Chen",
    project: "Green Campus",
    position: "Backend Developer",
    status: "Pending",
    message:
      "I would love to help build thoughtful student tools. I enjoy Python and working on useful APIs.",
  },
  {
    id: 2,
    name: "Jamie Park",
    project: "Study Planner",
    position: "Backend Developer",
    status: "Accepted",
    message: "Excited to build something useful for fellow students.",
  },
  {
    id: 3,
    name: "Taylor Lee",
    project: "Campus Buddy",
    position: "UI/UX Designer",
    status: "Rejected",
    message: "I enjoy designing friendly interfaces and talking to users.",
    feedback:
      "Thank you for your interest. For this round, we need more experience with interactive prototypes. Please keep creating!",
  },
  {
    id: 4,
    name: "Morgan Kim",
    project: "Campus Buddy",
    position: "Frontend Developer",
    status: "Cancelled",
    message: "I would like to learn and build with the team.",
  },
];
export const screens = [
  ["Home", "/"],
  ["Explore", "/explore"],
  ["Project details", "/projects/campus-buddy"],
  ["Create project", "/projects/new"],
  ["Edit project", "/projects/campus-buddy/edit"],
  ["Apply", "/projects/green-campus/apply"],
  ["My projects", "/my-projects"],
  ["My applications", "/applications"],
  ["Applicant board", "/projects/campus-buddy/manage"],
  ["My account", "/account"],
  ["Edit profile", "/account/edit"],
  ["Public profile", "/users/alex"],
  ["Login", "/login"],
  ["Sign up", "/signup"],
  ["Forgot password", "/forgot-password"],
  ["Reset password", "/reset-password"],
  ["Profile setup", "/onboarding"],
  ["Skills setup", "/onboarding/skills"],
  ["Not found", "/missing"],
] as const;
