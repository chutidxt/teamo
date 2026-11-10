"use client";
import Link from "next/link";
import { useRef, useState, type ReactNode, type FormEvent } from "react";
import { LogoMark } from "../../src/components/layout/logo";
import { Button, ButtonLink } from "../../src/components/ui/button";
import { Field, Input, Select, Textarea } from "../../src/components/ui/field";
import {
  projects,
  screens,
  initialApplications,
  type Project,
  type Application,
  type Status,
} from "../data";
type IconName =
  | "home"
  | "explore"
  | "projects"
  | "applications"
  | "arrow"
  | "plus"
  | "search"
  | "user"
  | "check"
  | "close";
function Icon({ name, size = 20 }: { name: IconName; size?: number }) {
  const paths: Record<IconName, ReactNode> = {
    home: (
      <>
        <path d="m3 10 9-7 9 7v10H3Z" />
        <path d="M9 20v-7h6v7" />
      </>
    ),
    explore: (
      <>
        <circle cx="12" cy="12" r="9" />
        <path d="m16 8-3 5-5 3 3-5Z" />
      </>
    ),
    projects: (
      <>
        <rect x="3" y="6" width="18" height="15" rx="3" />
        <path d="M8 6V3h8v3M3 12h18M10 12v3h4v-3" />
      </>
    ),
    applications: (
      <>
        <rect x="5" y="3" width="14" height="18" rx="3" />
        <path d="M9 8h6M9 12h6M9 16h3" />
      </>
    ),
    arrow: <path d="M4 12h16m-6-6 6 6-6 6" />,
    plus: <path d="M12 4v16M4 12h16" />,
    search: (
      <>
        <circle cx="10.5" cy="10.5" r="6.5" />
        <path d="m16 16 5 5" />
      </>
    ),
    user: (
      <>
        <circle cx="12" cy="8" r="4" />
        <path d="M4 21v-2a8 8 0 0 1 16 0v2" />
      </>
    ),
    check: <path d="m5 12 4 4L19 6" />,
    close: <path d="m6 6 12 12M6 18 18 6" />,
  };
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {paths[name]}
    </svg>
  );
}
function Brand() {
  return (
    <Link href="/" className="brand" aria-label="TEAMO home">
      <LogoMark className="brand-mark" />
      <span>
        teamo<span className="brand-dot">.</span>
      </span>
    </Link>
  );
}
function Action({
  href,
  children,
  outline = false,
}: {
  href: string;
  children: ReactNode;
  outline?: boolean;
}) {
  return (
    <ButtonLink
      href={href}
      variant={outline ? "outline" : "primary"}
      className={`btn ${outline ? "btn-outline" : "btn-primary"}`}
    >
      {children}
    </ButtonLink>
  );
}
function Avatar({ name, small = false }: { name: string; small?: boolean }) {
  return (
    <span
      className={`avatar ${small ? "avatar-small" : ""}`}
      aria-hidden="true"
    >
      {name
        .split(" ")
        .map((n) => n[0])
        .slice(0, 2)
        .join("")}
    </span>
  );
}
function Tag({
  children,
  tone = "neutral",
}: {
  children: ReactNode;
  tone?: string;
}) {
  return <span className={`tag tag-${tone}`}>{children}</span>;
}
function Heading({
  eyebrow,
  title,
  description,
  children,
}: {
  eyebrow: string;
  title: string;
  description: string;
  children?: ReactNode;
}) {
  return (
    <header className="page-heading">
      <div>
        <p className="eyebrow">{eyebrow}</p>
        <h1>{title}</h1>
        <p className="muted">{description}</p>
      </div>
      {children}
    </header>
  );
}
function Tabs({
  items,
  value,
  onChange,
}: {
  items: string[];
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <div className="tabs" role="group" aria-label="Filter results">
      {items.map((item) => (
        <button
          key={item}
          aria-pressed={value === item}
          className={value === item ? "selected" : ""}
          onClick={() => onChange(item)}
        >
          {item}
        </button>
      ))}
    </div>
  );
}
function Artwork({
  color,
  monogram,
  large = false,
}: {
  color: string;
  monogram: string;
  large?: boolean;
}) {
  return (
    <div
      className={`project-art art-${color} ${large ? "art-large" : ""}`}
      aria-hidden="true"
    >
      <span className="art-orbit" />
      <span className="art-orbit second" />
      <span className="art-letter">
        {monogram}
        <i>.</i>
      </span>
      <span className="art-star">✳</span>
    </div>
  );
}
function ProjectCard({ project }: { project: Project }) {
  return (
    <article className="project-card">
      <Link href={`/projects/${project.id}`} tabIndex={-1} aria-hidden="true">
        <Artwork {...project} />
      </Link>
      <div className="project-card-body">
        <div className="between">
          <p className="eyebrow">{project.type}</p>
          <Tag tone="success">Recruiting</Tag>
        </div>
        <h3>
          <Link href={`/projects/${project.id}`}>{project.title}</Link>
        </h3>
        <p className="muted card-description">{project.short}</p>
        <div className="chips">
          {project.skills.map((skill) => (
            <Tag key={skill}>{skill}</Tag>
          ))}
        </div>
        <footer className="between">
          <span className="muted small">
            {project.members}/{project.capacity} members ·{" "}
            {project.roles.length} open roles
          </span>
          <Link
            className="arrow-link"
            href={`/projects/${project.id}`}
            aria-label={`View ${project.title}`}
          >
            <Icon name="arrow" />
          </Link>
        </footer>
      </div>
    </article>
  );
}
function ProfileFields() {
  return (
    <>
      <div className="field-grid">
        <Field htmlFor="first-name" label="First name">
          <Input
            id="first-name"
            name="first_name"
            defaultValue="Alex"
            required
          />
        </Field>
        <Field htmlFor="last-name" label="Last name">
          <Input id="last-name" name="last_name" defaultValue="Chen" required />
        </Field>
      </div>
      <Field htmlFor="student-id" label="Student ID">
        <Input
          id="student-id"
          name="student_id"
          placeholder="Your student ID"
          required
        />
      </Field>
      <Field htmlFor="department" label="Department">
        <Select id="department" defaultValue="Computer Engineering">
          <option>Computer Engineering</option>
          <option>Information Technology</option>
          <option>School of Architecture and Design</option>
        </Select>
      </Field>
      <Field htmlFor="bio" label="About you">
        <Textarea
          id="bio"
          defaultValue="A curious builder who enjoys turning small ideas into useful things. Looking for a kind, creative team to learn with."
        />
      </Field>
      <Field
        htmlFor="contact"
        label="Contact information"
        hint="Only you and owners of projects you apply to can see this."
      >
        <Input
          id="contact"
          placeholder="Line, Discord, or another way to reach you"
        />
      </Field>
    </>
  );
}
export function Preview({ path }: { path: string }) {
  const [state, setState] = useState("Ready");
  const [filter, setFilter] = useState("All");
  const [query, setQuery] = useState("");
  const [type, setType] = useState("All types");
  const [role, setRole] = useState("All positions");
  const [apps, setApps] = useState(initialApplications);
  const [notice, setNotice] = useState("");
  const [selected, setSelected] = useState<Application | null>(null);
  const [feedback, setFeedback] = useState("");
  const [skillNames, setSkillNames] = useState(["React", "TypeScript"]);
  const [positionCount, setPositionCount] = useState(2);
  const dialog = useRef<HTMLDialogElement>(null);
  const isAuth = [
    "/login",
    "/signup",
    "/forgot-password",
    "/reset-password",
    "/onboarding",
    "/onboarding/skills",
  ].includes(path);
  const isBoard = path.endsWith("/manage");
  const project =
    projects.find((p) => path.split("/")[2] === p.id) ?? projects[0];
  const nav: [string, string, IconName][] = [
    ["Home", "/", "home"],
    ["Explore", "/explore", "explore"],
    ["My projects", "/my-projects", "projects"],
    ["Applications", "/applications", "applications"],
  ];
  const notify = (message: string) =>
    setNotice(
      `${message} Preview only — nothing was sent or saved to the database.`,
    );
  function submit(event: FormEvent<HTMLFormElement>, message: string) {
    event.preventDefault();
    notify(message);
  }
  function showDetails(app: Application) {
    setSelected(app);
    setFeedback("");
    dialog.current?.showModal();
  }
  function decide(status: Status) {
    if (!selected) return;
    setApps((current) =>
      current.map((app) =>
        app.id === selected.id
          ? {
              ...app,
              status,
              feedback: status === "Rejected" ? feedback : app.feedback,
            }
          : app,
      ),
    );
    dialog.current?.close();
    notify(`Application ${status.toLowerCase()}.`);
  }
  const previewTools = (
    <details className="preview-tools">
      <summary>
        Preview tools <span>↗</span>
      </summary>
      <div className="tools-popover">
        <p className="eyebrow">Design sandbox</p>
        <label htmlFor="screen-select">Jump to a screen</label>
        <Select
          id="screen-select"
          value={screens.some((s) => s[1] === path) ? path : "/missing"}
          onChange={(event) => {
            window.location.assign(event.target.value);
          }}
        >
          {screens.map(([name, url]) => (
            <option key={url} value={url}>
              {name}
            </option>
          ))}
        </Select>
        {!isAuth && (
          <>
            <label htmlFor="preview-state">Page state</label>
            <Select
              id="preview-state"
              value={state}
              onChange={(event) => setState(event.target.value)}
            >
              {["Ready", "Loading", "Empty", "Error"].map((s) => (
                <option key={s}>{s}</option>
              ))}
            </Select>
          </>
        )}
        <p className="small muted">
          Fictional data. Changes reset on navigation. No connection to
          Supabase.
        </p>
      </div>
    </details>
  );
  const statusMessage = notice && (
    <div className="notice" role="status">
      <Icon name="check" />
      <span>{notice}</span>
      <button aria-label="Dismiss message" onClick={() => setNotice("")}>
        <Icon name="close" />
      </button>
    </div>
  );
  function home() {
    return (
      <>
        <div className="welcome">
          <div>
            <p className="eyebrow">YOUR NEXT CHAPTER STARTS HERE</p>
            <h1>Hey Alex, let’s build something.</h1>
          </div>
          <span className="campus-label">
            <span className="status-dot" /> KMUTT community
          </span>
        </div>
        <section className="hero">
          <div className="hero-copy">
            <span className="overline">GOOD IDEAS DESERVE GOOD PEOPLE</span>
            <h2>
              Find your people.
              <br />
              Make it <span>happen.</span>
            </h2>
            <p>
              Big ideas start with a small team. Meet students who share your
              curiosity, and build something you believe in.
            </p>
            <Action href="/explore">
              Find a project <Icon name="arrow" />
            </Action>
            <div className="hero-foot">
              <div className="avatar-stack">
                <Avatar name="Alex Chen" small />
                <Avatar name="Jamie Park" small />
                <Avatar name="Taylor Lee" small />
              </div>
              <span>Different skills. Shared ambition.</span>
            </div>
          </div>
          <div className="hero-art" aria-hidden="true">
            <div className="hero-orbit" />
            <div className="hero-orbit two" />
            <div className="hero-mascot">
              <LogoMark className="hero-logo" />
            </div>
            <span className="floating-label label-design">
              ✳ &nbsp; Design thinkers
            </span>
            <span className="floating-label label-build">
              <span className="code-symbol">&lt;/&gt;</span> Curious builders
            </span>
            <span className="little-star">✳</span>
            <span className="orbit-dot" />
          </div>
        </section>
        <section className="quick-actions">
          <Link href="/my-projects">
            <span className="quick-icon">
              <Icon name="projects" />
            </span>
            <div>
              <strong>Your projects</strong>
              <span>Pick up where you left off</span>
            </div>
            <Icon name="arrow" />
          </Link>
          <Link href="/applications">
            <span className="quick-icon sage">
              <Icon name="applications" />
            </span>
            <div>
              <strong>Your applications</strong>
              <span>See where things stand</span>
            </div>
            <Icon name="arrow" />
          </Link>
        </section>
        <section>
          <div className="section-heading">
            <div>
              <p className="eyebrow">A LITTLE INSPIRATION</p>
              <h2>Something worth building.</h2>
            </div>
            <Link className="text-link" href="/explore">
              Explore all projects <Icon name="arrow" />
            </Link>
          </div>
          <div className="project-grid">
            {projects.map((p) => (
              <ProjectCard key={p.id} project={p} />
            ))}
          </div>
        </section>
        <section className="idea-banner">
          <div>
            <h2>Have an idea of your own?</h2>
            <p>
              Put it out there. Your future teammates might be looking for it.
            </p>
          </div>
          <Action href="/projects/new" outline>
            Start a project <Icon name="plus" />
          </Action>
        </section>
      </>
    );
  }
  function explore() {
    const visible = projects.filter(
      (p) =>
        `${p.title} ${p.skills.join(" ")}`
          .toLowerCase()
          .includes(query.toLowerCase()) &&
        (type === "All types" || p.type === type) &&
        (role === "All positions" || p.roles.includes(role)),
    );
    return (
      <>
        <Heading
          eyebrow="FIND YOUR NEXT TEAM"
          title="Small teams. Big possibilities."
          description="Find an idea that sparks something. Bring what makes you, you."
        />
        <div className="search-bar">
          <Icon name="search" />
          <label className="sr-only" htmlFor="project-search">
            Search projects or skills
          </label>
          <Input
            id="project-search"
            placeholder="Search projects, ideas, or skills…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>
        <div className="filter-row">
          <Field htmlFor="project-type" label="Project type">
            <Select
              id="project-type"
              value={type}
              onChange={(e) => setType(e.target.value)}
            >
              {[
                "All types",
                "Personal Project",
                "Hackathon",
                "Competition",
              ].map((t) => (
                <option key={t}>{t}</option>
              ))}
            </Select>
          </Field>
          <Field htmlFor="position-filter" label="Position">
            <Select
              id="position-filter"
              value={role}
              onChange={(e) => setRole(e.target.value)}
            >
              {[
                "All positions",
                "Frontend Developer",
                "Backend Developer",
                "UI/UX Designer",
              ].map((t) => (
                <option key={t}>{t}</option>
              ))}
            </Select>
          </Field>
          <button
            className="text-link"
            onClick={() => {
              setType("All types");
              setRole("All positions");
              setQuery("");
            }}
          >
            Reset filters
          </button>
        </div>
        <div className="section-heading">
          <p className="muted" role="status">
            {visible.length} projects to discover · Accepting applications
          </p>
          <span className="small muted">A place for every kind of builder</span>
        </div>
        {visible.length ? (
          <div className="project-grid">
            {visible.map((p) => (
              <ProjectCard key={p.id} project={p} />
            ))}
          </div>
        ) : (
          empty(
            "No projects found",
            "Try a different keyword or reset your filters.",
          )
        )}
      </>
    );
  }
  function empty(
    title = "A fresh start.",
    description = "Nothing here yet. Your next opportunity is just around the corner.",
  ) {
    return (
      <section className="empty-state">
        <span className="empty-symbol">
          <Icon name="explore" size={32} />
        </span>
        <h2>{title}</h2>
        <p className="muted">{description}</p>
        <Action href="/explore" outline>
          Explore projects <Icon name="arrow" />
        </Action>
      </section>
    );
  }
  function detail() {
    return (
      <>
        <Link href="/explore" className="back-link">
          ← Back to projects
        </Link>
        <div className="project-detail-hero">
          <Artwork {...project} large />
          <div>
            <div className="chips">
              <Tag>{project.type}</Tag>
              <Tag tone="success">Recruiting</Tag>
            </div>
            <h1>{project.title}</h1>
            <p className="lead muted">{project.short}</p>
            <div className="owner-line">
              <Avatar name="Alex Chen" small />
              <span>
                Started by <strong>Alex Chen</strong>
                <br />
                <span className="small muted">
                  Computer Engineering · KMUTT
                </span>
              </span>
            </div>
          </div>
          {project.owned && (
            <Action href={`/projects/${project.id}/edit`} outline>
              Edit project
            </Action>
          )}
        </div>
        <div className="detail-grid">
          <div className="content-column">
            <section className="paper-section">
              <p className="eyebrow">THE IDEA</p>
              <h2>A little about the project.</h2>
              <p className="body-copy">{project.description}</p>
              <p className="body-copy muted">
                We’re a small student team, learning by making. Bring your
                perspective, ask questions, and help shape what this becomes.
              </p>
              <div className="chips">
                {project.skills.map((s) => (
                  <Tag key={s}>{s}</Tag>
                ))}
              </div>
            </section>
            <section className="paper-section">
              <div className="section-heading">
                <div>
                  <p className="eyebrow">ROOM FOR YOU</p>
                  <h2>Find your place.</h2>
                </div>
                <Tag>{project.roles.length} open roles</Tag>
              </div>
              {project.roles.map((r) => (
                <div className="role-row" key={r}>
                  <div>
                    <h3>{r}</h3>
                    <p className="muted small">
                      1 spot open · Preferred skills:{" "}
                      {r.includes("Design") ? "Figma" : "React, TypeScript"}
                    </p>
                  </div>
                  <Action href={`/projects/${project.id}/apply`} outline>
                    {project.owned ? "Preview application" : "Apply"}
                    <Icon name="arrow" />
                  </Action>
                </div>
              ))}
              <p className="small muted">
                Skills are a starting point, not a checklist. You can apply even
                if you’re still learning.
              </p>
            </section>
            <section className="paper-section">
              <p className="eyebrow">THE PEOPLE BEHIND IT</p>
              <h2>Meet the team.</h2>
              <div className="team-row">
                {["Alex Chen", "Jamie Park"].map((n, i) => (
                  <div className="person" key={n}>
                    <Avatar name={n} />
                    <div>
                      <strong>{n}</strong>
                      <p className="small muted">
                        {i ? "Backend Developer" : "Frontend Developer · Owner"}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          </div>
          <aside className="summary-panel">
            <p className="eyebrow">AT A GLANCE</p>
            <dl>
              <div>
                <dt>Project type</dt>
                <dd>{project.type}</dd>
              </div>
              <div>
                <dt>Team</dt>
                <dd>
                  {project.members} of {project.capacity} members
                </dd>
              </div>
              <div>
                <dt>Apply by</dt>
                <dd>{project.deadline}</dd>
              </div>
              <div>
                <dt>Community</dt>
                <dd>KMUTT students</dd>
              </div>
            </dl>
            {project.owned ? (
              <Action href={`/projects/${project.id}/manage`}>
                Manage applications <Icon name="arrow" />
              </Action>
            ) : (
              <Action href={`/projects/${project.id}/apply`}>
                Apply to this project <Icon name="arrow" />
              </Action>
            )}
            <p className="small muted">
              One active application per project. Every good team starts with a
              conversation.
            </p>
          </aside>
        </div>
      </>
    );
  }
  function myProjects() {
    const visible = projects.filter(
      (p) =>
        (p.owned || p.id === "study-planner") &&
        (filter === "All" || (filter === "Owned by you" ? p.owned : !p.owned)),
    );
    return (
      <>
        <Heading
          eyebrow="YOUR COLLABORATIVE SPACE"
          title="My projects"
          description="The ideas you’re shaping, and the people you’re building with."
        >
          <Action href="/projects/new">
            <Icon name="plus" /> New project
          </Action>
        </Heading>
        <Tabs
          items={["All", "Owned by you", "Joined"]}
          value={filter}
          onChange={setFilter}
        />
        <p className="small muted" role="status">
          {visible.length} projects ·{" "}
          {filter === "All" ? "Your projects at a glance" : filter}
        </p>
        <div className="project-list">
          {visible.map((p) => (
            <article className="project-list-row" key={p.id}>
              <Artwork {...p} />
              <div className="row-content">
                <div className="chips">
                  <Tag tone="success">Recruiting</Tag>
                  <span className="eyebrow">
                    {p.owned ? "OWNER" : "MEMBER"}
                  </span>
                </div>
                <h2>{p.title}</h2>
                <p className="muted">
                  Position:{" "}
                  {p.owned ? "Frontend Developer" : "Backend Developer"}
                </p>
                <p className="small muted">
                  {p.type} · {p.members}/{p.capacity} members
                </p>
              </div>
              <div className="row-actions">
                {p.owned && (
                  <Action href={`/projects/${p.id}/manage`}>
                    Manage applications <Icon name="arrow" />
                  </Action>
                )}
                <Action href={`/projects/${p.id}`} outline>
                  View details
                </Action>
              </div>
            </article>
          ))}
        </div>
      </>
    );
  }
  function applications() {
    const visible = apps.filter(
      (a) =>
        (filter === "All" || a.status === filter) &&
        (role === "All positions" || a.position === role),
    );
    return (
      <>
        <Heading
          eyebrow={isBoard ? "BUILD YOUR TEAM" : "YOUR NEXT OPPORTUNITY"}
          title={isBoard ? "Applicant board" : "My applications"}
          description={
            isBoard
              ? "A good team starts with getting to know each other."
              : "Every application is a new possibility. Here’s where yours stand."
          }
        >
          {isBoard ? (
            <Action href={`/projects/${project.id}`} outline>
              View project
            </Action>
          ) : (
            <Action href="/explore" outline>
              Find a project <Icon name="arrow" />
            </Action>
          )}
        </Heading>
        {isBoard && (
          <div className="board-context">
            <Avatar name={project.title} />
            <div>
              <strong>{project.title}</strong>
              <p className="small muted">
                {apps.filter((a) => a.status === "Pending").length} awaiting a
                decision · {apps.length} total applications
              </p>
            </div>
            <Tag tone="success">Recruiting</Tag>
          </div>
        )}
        <div className="application-stats">
          <div>
            <span>
              {apps
                .filter((a) => a.status === "Pending")
                .length.toString()
                .padStart(2, "0")}
            </span>
            <p>Awaiting a decision</p>
          </div>
          <div>
            <span>
              {apps
                .filter((a) => a.status === "Accepted")
                .length.toString()
                .padStart(2, "0")}
            </span>
            <p>{isBoard ? "Accepted applicants" : "New beginning"}</p>
          </div>
          <div>
            <span>{apps.length.toString().padStart(2, "0")}</span>
            <p>Total applications</p>
          </div>
        </div>
        <div className="board-filters">
          <Tabs
            items={["All", "Pending", "Accepted", "Rejected", "Cancelled"]}
            value={filter}
            onChange={setFilter}
          />
          <label className="inline-select">
            Position
            <Select value={role} onChange={(e) => setRole(e.target.value)}>
              {[
                "All positions",
                "Frontend Developer",
                "Backend Developer",
                "UI/UX Designer",
              ].map((r) => (
                <option key={r}>{r}</option>
              ))}
            </Select>
          </label>
        </div>
        <p className="small muted" role="status">
          Showing {visible.length} applications ·{" "}
          {filter === "All" ? "All statuses" : filter}
        </p>
        <div className="application-list">
          {visible.map((a) => (
            <article key={a.id} className="application-row">
              <Avatar name={isBoard ? a.name : a.project} />
              <div className="application-copy">
                <h2>{isBoard ? a.name : a.project}</h2>
                <p className="muted">Position: {a.position}</p>
                <p className="small muted">Applied 8 Nov 2026</p>
              </div>
              <Tag tone={a.status.toLowerCase()}>{a.status}</Tag>
              <Button
                className="btn btn-outline"
                variant="outline"
                onClick={() => showDetails(a)}
              >
                View details <Icon name="arrow" />
              </Button>
            </article>
          ))}
        </div>
        {!visible.length &&
          empty(
            "No applications here.",
            "Try another status or position filter.",
          )}
        <p className="small muted footnote">
          {isBoard
            ? "Applicant details are visible only to the owner of this project."
            : "You can apply for one position per project at a time."}
        </p>
      </>
    );
  }
  function apply() {
    return (
      <>
        <Link href={`/projects/${project.id}`} className="back-link">
          ← Back to {project.title}
        </Link>
        <Heading
          eyebrow="LET’S MAKE AN INTRODUCTION"
          title="Bring your spark."
          description="Tell the team a little about yourself. A perfect skill match isn’t required."
        />
        <div className="detail-grid">
          <form
            className="form-panel"
            onSubmit={(e) => submit(e, "Application preview submitted.")}
          >
            <h2>Apply to {project.title}</h2>
            <Field htmlFor="apply-position" label="Position">
              <Select id="apply-position" required>
                <option value="">Choose your place in the team</option>
                {project.roles.map((r) => (
                  <option key={r}>{r}</option>
                ))}
              </Select>
            </Field>
            <Field
              htmlFor="apply-message"
              label="A little about you"
              hint="What caught your eye? What would you love to bring or learn?"
            >
              <Textarea
                id="apply-message"
                name="message"
                placeholder="Hi team! I’d love to be part of this because…"
                required
                maxLength={2000}
              />
            </Field>
            <div className="gentle-note">
              You don’t need every preferred skill to apply. Curiosity is a
              great place to start.
            </div>
            <div className="form-actions">
              <Action href={`/projects/${project.id}`} outline>
                Cancel
              </Action>
              <Button className="btn btn-primary" type="submit">
                Send application <Icon name="arrow" />
              </Button>
            </div>
          </form>
          <aside className="summary-panel">
            <Artwork {...project} />
            <h2>{project.title}</h2>
            <p className="muted">{project.short}</p>
            <dl>
              <div>
                <dt>Team</dt>
                <dd>
                  {project.members}/{project.capacity} members
                </dd>
              </div>
              <div>
                <dt>Apply by</dt>
                <dd>{project.deadline}</dd>
              </div>
            </dl>
            <p className="small muted">
              Your profile and contact information will be visible to this
              project’s owner after you apply.
            </p>
          </aside>
        </div>
      </>
    );
  }
  function projectForm() {
    const editing = path.endsWith("/edit");
    return (
      <>
        <Link href="/my-projects" className="back-link">
          ← My projects
        </Link>
        <Heading
          eyebrow="MAKE ROOM FOR A GOOD IDEA"
          title={editing ? "Shape what’s next." : "It starts with your idea."}
          description="Give your future teammates something to get excited about."
        />
        <form
          className="editor-layout"
          onSubmit={(e) =>
            submit(
              e,
              editing
                ? "Project changes previewed."
                : "New project preview created.",
            )
          }
        >
          <div className="content-column">
            <section className="form-panel">
              <div className="step-heading">
                <span>01</span>
                <div>
                  <h2>The big picture</h2>
                  <p className="small muted">What are we building together?</p>
                </div>
              </div>
              <Field htmlFor="project-name" label="Project name">
                <Input
                  id="project-name"
                  placeholder="A name worth remembering"
                  defaultValue={editing ? project.title : ""}
                  required
                />
              </Field>
              <Field htmlFor="project-description" label="About the project">
                <Textarea
                  id="project-description"
                  placeholder="The idea, the ambition, and why it matters…"
                  defaultValue={editing ? project.description : ""}
                  required
                />
              </Field>
              <div className="field-grid">
                <Field htmlFor="type" label="Project type">
                  <Select
                    id="type"
                    defaultValue={editing ? project.type : "Personal Project"}
                  >
                    {["Personal Project", "Hackathon", "Competition"].map(
                      (t) => (
                        <option key={t}>{t}</option>
                      ),
                    )}
                  </Select>
                </Field>
                <Field htmlFor="deadline" label="Application deadline">
                  <Input id="deadline" type="date" defaultValue="2026-11-30" />
                </Field>
              </div>
              <Field htmlFor="image-url" label="Cover image URL (optional)">
                <Input id="image-url" type="url" placeholder="https://…" />
              </Field>
            </section>
            <section className="form-panel">
              <div className="step-heading">
                <span>02</span>
                <div>
                  <h2>Find your people</h2>
                  <p className="small muted">
                    Choose roles from the shared position list.
                  </p>
                </div>
              </div>
              <div className="field-grid">
                <Field
                  htmlFor="capacity"
                  label="Maximum team size"
                  hint="Includes you, the project owner."
                >
                  <Input
                    id="capacity"
                    type="number"
                    min={1}
                    max={20}
                    defaultValue={4}
                    required
                  />
                </Field>
                <Field htmlFor="owner-role" label="Your position">
                  <Select id="owner-role">
                    <option>Frontend Developer</option>
                    <option>Backend Developer</option>
                    <option>UI/UX Designer</option>
                  </Select>
                </Field>
              </div>
              {Array.from({ length: positionCount }, (_, i) => (
                <div className="position-editor" key={i}>
                  <Field htmlFor={`role-${i}`} label={`Position ${i + 1}`}>
                    <Select
                      id={`role-${i}`}
                      defaultValue={i ? "UI/UX Designer" : "Frontend Developer"}
                    >
                      <option>Frontend Developer</option>
                      <option>Backend Developer</option>
                      <option>UI/UX Designer</option>
                    </Select>
                  </Field>
                  <Field htmlFor={`seats-${i}`} label="Seats">
                    <Input
                      id={`seats-${i}`}
                      type="number"
                      min={1}
                      defaultValue={i ? 2 : 1}
                      required
                    />
                  </Field>
                </div>
              ))}
              <Button
                type="button"
                variant="outline"
                className="btn btn-outline"
                disabled={positionCount >= 3}
                onClick={() => setPositionCount((n) => n + 1)}
              >
                <Icon name="plus" /> Add a position
              </Button>
              <Field
                htmlFor="preferred-skills"
                label="Preferred skills"
                hint="Suggestions, never a requirement to apply."
              >
                <Input
                  id="preferred-skills"
                  placeholder="e.g. React, Python, Figma"
                />
              </Field>
            </section>
            <section className="form-panel">
              <div className="step-heading">
                <span>03</span>
                <div>
                  <h2>Anything else?</h2>
                  <p className="small muted">
                    Optional event details for your project.
                  </p>
                </div>
              </div>
              <Field htmlFor="event-name" label="Event name">
                <Input
                  id="event-name"
                  placeholder="Hackathon or competition name"
                />
              </Field>
              <Field htmlFor="event-url" label="Event website">
                <Input id="event-url" type="url" placeholder="https://…" />
              </Field>
              {editing && (
                <Field htmlFor="project-status" label="Project status">
                  <Select id="project-status">
                    <option>Open</option>
                    <option>Closed</option>
                    <option>Completed</option>
                    <option>Cancelled</option>
                  </Select>
                </Field>
              )}
            </section>
            <div className="form-actions">
              <Action href="/my-projects" outline>
                Cancel
              </Action>
              <Button type="submit" className="btn btn-primary">
                {editing ? "Save changes" : "Create project"}
                <Icon name="arrow" />
              </Button>
            </div>
          </div>
          <aside className="summary-panel">
            <p className="eyebrow">A GOOD PROJECT STARTS WITH…</p>
            <h2>
              Clarity. Curiosity.
              <br />A little courage.
            </h2>
            <p className="muted">
              You don’t need to have it all figured out. Share what you’re
              excited about and who you’d love to build with.
            </p>
            <ul className="help-list">
              <li>A clear, friendly description</li>
              <li>Room for different skills</li>
              <li>A realistic team size</li>
              <li>An invitation to learn together</li>
            </ul>
            <div className="gentle-note">
              Design preview: this form does not create or update a real
              project.
            </div>
          </aside>
        </form>
      </>
    );
  }
  function account() {
    const editing = path === "/account/edit";
    const publicProfile = path.startsWith("/users/");
    return (
      <>
        <Heading
          eyebrow="THE PERSON BEHIND THE IDEAS"
          title={
            editing
              ? "Make yourself at home."
              : publicProfile
                ? "Meet Alex."
                : "My account"
          }
          description={
            editing
              ? "Let your future teammates get to know you."
              : "Your perspective is what makes a team different."
          }
        >
          {!editing && !publicProfile && (
            <Action href="/account/edit" outline>
              Edit profile <Icon name="arrow" />
            </Action>
          )}
        </Heading>
        <div className="profile-layout">
          <aside className="profile-identity">
            <Avatar name="Alex Chen" />
            <h2>Alex Chen</h2>
            <p className="muted">Computer Engineering</p>
            <Tag>KMUTT student</Tag>
            <div className="profile-divider" />
            <p className="eyebrow">SKILLS & CURIOSITIES</p>
            <div className="chips">
              {skillNames.map((s) => (
                <Tag key={s}>{s}</Tag>
              ))}
            </div>
            {!publicProfile && (
              <Button
                className="btn btn-outline"
                variant="outline"
                onClick={() => notify("Log out preview.")}
              >
                Log out
              </Button>
            )}
          </aside>
          {editing ? (
            <form
              className="form-panel"
              onSubmit={(e) => submit(e, "Profile changes previewed.")}
            >
              <h2>The essentials</h2>
              <ProfileFields />
              <Field htmlFor="profile-image" label="Profile image URL">
                <Input id="profile-image" type="url" placeholder="https://…" />
              </Field>
              <Field htmlFor="edit-skills" label="Add a skill">
                <Select
                  id="edit-skills"
                  value=""
                  onChange={(e) =>
                    setSkillNames((s) => [...new Set([...s, e.target.value])])
                  }
                >
                  <option value="">Choose a skill</option>
                  {["React", "TypeScript", "Python", "Figma"].map((s) => (
                    <option key={s}>{s}</option>
                  ))}
                </Select>
              </Field>
              <div className="chips">
                {skillNames.map((s) => (
                  <button
                    type="button"
                    className="skill-chip"
                    key={s}
                    aria-label={`Remove ${s}`}
                    onClick={() =>
                      setSkillNames((current) => current.filter((x) => x !== s))
                    }
                  >
                    {s} ×
                  </button>
                ))}
              </div>
              <div className="form-actions">
                <Action href="/account" outline>
                  Cancel
                </Action>
                <Button type="submit" className="btn btn-primary">
                  Save profile <Icon name="check" />
                </Button>
              </div>
            </form>
          ) : (
            <section className="paper-section">
              <p className="eyebrow">
                {publicProfile ? "PUBLIC PROFILE" : "ABOUT ME"}
              </p>
              <h2>
                {publicProfile
                  ? "A fellow builder."
                  : "Curious by nature. Builder at heart."}
              </h2>
              {publicProfile ? (
                <p className="muted body-copy">
                  Computer Engineering · KMUTT
                  <br />
                  Faculty of Engineering
                </p>
              ) : (
                <>
                  <p className="body-copy">
                    A curious builder who enjoys turning small ideas into useful
                    things. Looking for a kind, creative team to learn with.
                  </p>
                  <hr />
                  <h3>Private information</h3>
                  <p className="muted">
                    Contact: alex-example · Student ID: fictional preview
                  </p>
                </>
              )}
              <div className="gentle-note">
                {publicProfile
                  ? "This public view shows name and department only. Bio, contact details, email, and student ID stay private."
                  : "Your private details are visible only to you and owners of projects you apply to."}
              </div>
            </section>
          )}
        </div>
      </>
    );
  }
  function auth() {
    const signup = path === "/signup",
      forgot = path === "/forgot-password",
      reset = path === "/reset-password",
      onboarding = path.startsWith("/onboarding"),
      skills = path.endsWith("/skills");
    const title = signup
      ? "Your people are here."
      : forgot
        ? "Let’s get you back in."
        : reset
          ? "A fresh start."
          : skills
            ? "What’s your superpower?"
            : onboarding
              ? "A little introduction."
              : "Good to see you again.";
    return (
      <div className="auth-shell">
        <aside className="auth-story">
          <Brand />
          <div>
            <p className="eyebrow">MADE FOR THE WAY YOU BUILD</p>
            <h2>
              Good people.
              <br />
              Great possibilities<span>.</span>
            </h2>
            <p>
              Some of your best work is still ahead of you.
              <br />
              Find the people you’ll make it with.
            </p>
            <div className="auth-graphic" aria-hidden="true">
              <span>Curiosity</span>
              <span>Creativity</span>
              <span>Community</span>
              <LogoMark className="auth-mascot" />
            </div>
          </div>
          <p className="small">
            A space for KMUTT students to build, learn, and belong.
          </p>
        </aside>
        <section className="auth-main">
          <header>
            <Link href="/" className="back-link">
              ← Preview home
            </Link>
            {previewTools}
          </header>
          <div className="auth-form">
            <p className="eyebrow">
              {onboarding ? "LET’S GET TO KNOW YOU" : "WELCOME TO TEAMO"}
            </p>
            <h1>{title}</h1>
            <p className="muted">
              {signup
                ? "An idea is better when you share it."
                : forgot
                  ? "We’ll send a reset link to your university email."
                  : reset
                    ? "Choose a strong password for your next chapter."
                    : skills
                      ? "Share what you know. Make room for what’s next."
                      : onboarding
                        ? "Help your future teammates get to know you."
                        : "Your next great collaboration is waiting."}
            </p>
            {statusMessage}
            <form
              onSubmit={(e) =>
                submit(
                  e,
                  forgot
                    ? "Password reset email previewed."
                    : reset
                      ? "Password reset previewed."
                      : signup
                        ? "Verification email previewed."
                        : onboarding
                          ? "Profile setup previewed."
                          : "Login previewed.",
                )
              }
            >
              {onboarding && !skills ? (
                <ProfileFields />
              ) : skills ? (
                <>
                  <Field htmlFor="skill" label="Skill">
                    <Select
                      id="skill"
                      onChange={(e) =>
                        setSkillNames((s) => [
                          ...new Set([...s, e.target.value]),
                        ])
                      }
                    >
                      <option>React</option>
                      <option>Python</option>
                      <option>Figma</option>
                      <option>TypeScript</option>
                    </Select>
                  </Field>
                  <Field htmlFor="skill-level" label="Level">
                    <Select id="skill-level">
                      <option>Beginner</option>
                      <option>Intermediate</option>
                      <option>Advanced</option>
                    </Select>
                  </Field>
                  <div className="chips">
                    {skillNames.map((s) => (
                      <Tag key={s}>{s}</Tag>
                    ))}
                  </div>
                  <p className="small muted">
                    You can apply to projects even if you don’t have every
                    preferred skill.
                  </p>
                </>
              ) : (
                <>
                  {!reset && (
                    <Field htmlFor="email" label="University email">
                      <Input
                        id="email"
                        name="email"
                        type="email"
                        placeholder="you@mail.kmutt.ac.th"
                        autoComplete="email"
                        required
                      />
                    </Field>
                  )}
                  {!forgot && (
                    <Field
                      htmlFor="password"
                      label={reset ? "New password" : "Password"}
                      hint={
                        signup || reset ? "At least 8 characters." : undefined
                      }
                    >
                      <Input
                        id="password"
                        type="password"
                        name="password"
                        minLength={8}
                        autoComplete={
                          signup || reset ? "new-password" : "current-password"
                        }
                        placeholder="Enter your password"
                        required
                      />
                    </Field>
                  )}
                  {(signup || reset) && (
                    <Field htmlFor="confirm-password" label="Confirm password">
                      <Input
                        id="confirm-password"
                        name="confirm"
                        type="password"
                        minLength={8}
                        autoComplete="new-password"
                        placeholder="Enter it once more"
                        required
                      />
                    </Field>
                  )}
                </>
              )}
              {!signup && !forgot && !reset && !onboarding && (
                <Link className="text-link forgot-link" href="/forgot-password">
                  Forgot password?
                </Link>
              )}
              <Button type="submit" className="btn btn-primary auth-submit">
                {signup
                  ? "Create account"
                  : forgot
                    ? "Send reset link"
                    : reset
                      ? "Update password"
                      : onboarding
                        ? "Preview this step"
                        : "Log in"}
                <Icon name="arrow" />
              </Button>
            </form>
            {onboarding ? (
              <Action href={skills ? "/" : "/onboarding/skills"} outline>
                {skills ? "Explore TEAMO" : "Next: your skills"}
                <Icon name="arrow" />
              </Action>
            ) : (
              <p className="auth-switch">
                {signup
                  ? "Already part of the community?"
                  : forgot || reset
                    ? "Remember your password?"
                    : "New around here?"}{" "}
                <Link href={signup || forgot || reset ? "/login" : "/signup"}>
                  {signup || forgot || reset ? "Log in" : "Create an account"}
                </Link>
              </p>
            )}
            <p className="small muted auth-disclaimer">
              UI preview · Use fictional details only. No emails are sent and no
              credentials are stored.
            </p>
          </div>
          <footer>Different people. Better together.</footer>
        </section>
      </div>
    );
  }
  function content() {
    if (state === "Loading")
      return (
        <section
          className="loading-state"
          role="status"
          aria-label="Loading preview"
        >
          <div className="skeleton title-skeleton" />
          <div className="skeleton hero-skeleton" />
          <div className="project-grid">
            {[1, 2, 3].map((n) => (
              <div key={n} className="skeleton card-skeleton" />
            ))}
          </div>
          <span className="sr-only">Loading your next possibilities…</span>
        </section>
      );
    if (state === "Empty") return empty();
    if (state === "Error")
      return (
        <section className="empty-state" role="alert">
          <span className="empty-symbol">!</span>
          <h1>A little bump in the road.</h1>
          <p className="muted">
            We couldn’t load this page. Your work is safe.
          </p>
          <Button className="btn btn-primary" onClick={() => setState("Ready")}>
            Try again <Icon name="arrow" />
          </Button>
        </section>
      );
    if (path === "/") return home();
    if (path === "/explore") return explore();
    if (path === "/my-projects") return myProjects();
    if (path === "/applications" || isBoard) return applications();
    if (
      path === "/projects/new" ||
      (path.endsWith("/edit") && path.startsWith("/projects/"))
    )
      return projectForm();
    if (path.endsWith("/apply")) return apply();
    if (
      path.startsWith("/projects/") &&
      projects.some((p) => p.id === path.split("/")[2])
    )
      return detail();
    if (path.startsWith("/account") || path.startsWith("/users/"))
      return account();
    return (
      <section className="empty-state">
        <p className="eyebrow">404 · A SMALL DETOUR</p>
        <h1>This page wandered off.</h1>
        <p className="muted">Let’s find somewhere worth going instead.</p>
        <Action href="/">
          Back to home <Icon name="arrow" />
        </Action>
      </section>
    );
  }
  if (isAuth) return auth();
  return (
    <div className="app-shell">
      <a className="skip-link" href="#main-content">
        Skip to content
      </a>
      <aside className="sidebar">
        <Brand />
        <div className="workspace-label">
          <span className="workspace-icon">K</span>
          <div>
            <strong>KMUTT community</strong>
            <span>Your campus, connected</span>
          </div>
        </div>
        <p className="nav-caption">YOUR SPACE</p>
        <nav aria-label="Main navigation">
          {nav.map(([name, url, icon]) => (
            <Link
              key={url}
              href={url}
              aria-current={path === url ? "page" : undefined}
            >
              <Icon name={icon} />
              <span>{name}</span>
              {url === "/applications" && (
                <span className="nav-count">
                  {apps.filter((a) => a.status === "Pending").length}
                </span>
              )}
            </Link>
          ))}
        </nav>
        <div className="sidebar-idea">
          <span className="sidebar-spark" aria-hidden="true">
            ✳
          </span>
          <h3>Got a little big idea?</h3>
          <p>Find the people to bring it to life.</p>
          <Action href="/projects/new" outline>
            Start a project <Icon name="plus" />
          </Action>
        </div>
        <Link href="/account" className="sidebar-profile">
          <Avatar name="Alex Chen" small />
          <span>
            <strong>Alex Chen</strong>
            <span>View your account</span>
          </span>
          <Icon name="arrow" size={16} />
        </Link>
      </aside>
      <div className="main-shell">
        <header className="topbar">
          <div className="mobile-brand">
            <Brand />
          </div>
          <p className="breadcrumb">
            Your space <span>/</span>{" "}
            {isBoard
              ? "Applicant board"
              : (screens.find((s) => s[1] === path)?.[0] ?? "Project")}
          </p>
          <div className="topbar-right">
            <span className="preview-badge">UI PREVIEW</span>
            {previewTools}
            <Link
              href="/account"
              className="top-avatar"
              aria-label="My account"
            >
              <Avatar name="Alex Chen" small />
            </Link>
          </div>
        </header>
        <main id="main-content" className="main-content">
          {statusMessage}
          {content()}
          <footer className="page-footer">
            <Brand />
            <span>Made for the things we can build together.</span>
            <span>KMUTT · Design exploration</span>
          </footer>
        </main>
        <nav className="mobile-nav" aria-label="Mobile navigation">
          {nav.map(([name, url, icon]) => (
            <Link
              key={url}
              href={url}
              aria-current={path === url ? "page" : undefined}
            >
              <Icon name={icon} />
              <span>{name}</span>
            </Link>
          ))}
        </nav>
      </div>
      <dialog
        ref={dialog}
        aria-label="Application details"
        className="detail-dialog"
        onClose={() => setSelected(null)}
      >
        <div className="dialog-header">
          <p className="eyebrow">
            {isBoard ? "GET TO KNOW YOUR APPLICANT" : "YOUR APPLICATION"}
          </p>
          <button
            aria-label="Close details"
            onClick={() => dialog.current?.close()}
          >
            <Icon name="close" />
          </button>
        </div>
        {selected && (
          <>
            <div className="dialog-person">
              <Avatar name={isBoard ? selected.name : selected.project} />
              <div>
                <h2>{isBoard ? selected.name : selected.project}</h2>
                <p className="muted">Position: {selected.position}</p>
              </div>
            </div>
            <Tag tone={selected.status.toLowerCase()}>{selected.status}</Tag>
            <p className="small muted">Applied 8 Nov 2026</p>
            <section>
              <h3>Introduction</h3>
              <p className="body-copy muted">{selected.message}</p>
            </section>
            {isBoard && (
              <section>
                <h3>Profile & contact</h3>
                <p className="muted">
                  Computer Engineering · fictional student
                </p>
                <p className="muted">Contact: sample-handle (fictional)</p>
                <div className="chips">
                  <Tag>React · Intermediate</Tag>
                  <Tag>Python · Beginner</Tag>
                </div>
                <p className="small muted">
                  Visible to this project’s owner after application.
                </p>
              </section>
            )}
            {selected.feedback && (
              <div className="gentle-note">
                <h3>Feedback from the project owner</h3>
                <p>{selected.feedback}</p>
              </div>
            )}
            {selected.status === "Pending" &&
              (isBoard ? (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    decide("Rejected");
                  }}
                >
                  <Field
                    htmlFor="rejection-feedback"
                    label="Feedback if declining"
                    hint="A thoughtful reason helps the applicant grow."
                  >
                    <Textarea
                      id="rejection-feedback"
                      value={feedback}
                      onChange={(e) => setFeedback(e.target.value)}
                      required
                      minLength={3}
                      placeholder="Thank you for your interest…"
                    />
                  </Field>
                  <div className="form-actions">
                    <Button
                      type="submit"
                      variant="outline"
                      className="btn btn-danger"
                    >
                      Reject with feedback
                    </Button>
                    <Button
                      type="button"
                      className="btn btn-primary"
                      onClick={() => decide("Accepted")}
                    >
                      Accept applicant <Icon name="check" />
                    </Button>
                  </div>
                </form>
              ) : (
                <div className="cancel-block">
                  <p className="small muted">
                    Cancelling keeps this application in your history. You may
                    apply again later.
                  </p>
                  <Button
                    variant="outline"
                    className="btn btn-danger"
                    onClick={() => decide("Cancelled")}
                  >
                    Confirm cancellation
                  </Button>
                </div>
              ))}
          </>
        )}
      </dialog>
    </div>
  );
}
