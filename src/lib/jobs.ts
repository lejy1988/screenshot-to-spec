export const statuses = [
  "New",
  "Interested",
  "Applied",
  "Interview",
  "Rejected",
  "Closed",
] as const;
export type Status = (typeof statuses)[number];
export type Job = {
  id: string;
  title: string;
  employer: string;
  initials: string;
  location: string;
  arrangement: "Remote" | "Hybrid" | "Office";
  level: "Junior" | "Mid-level" | "Senior";
  salary: number | null;
  salaryMax: number | null;
  description: string;
  discovered: string;
  score: number;
  skills: string[];
  tone: string;
  applicationUrl: string;
};
export type JobFeed = { source: string; generatedAt: string; jobs: Job[] };
export function jobSource(job: Job): string {
  try {
    const host = new URL(job.applicationUrl).hostname.replace(/^www\./, "");
    if (host === "arbeitnow.co.uk" || host === "arbeitnow.com") return "Arbeitnow";
    if (host === "jobicy.com") return "Jobicy";
    if (host === "job-boards.greenhouse.io" || host === "boards.greenhouse.io")
      return `${job.employer} careers (Greenhouse)`;
    return host;
  } catch {
    return "Original job board";
  }
}
export function parseJobFeed(raw: unknown): JobFeed | null {
  if (!raw || typeof raw !== "object") return null;
  const feed = raw as Record<string, unknown>;
  const rows = feed["jobs"];
  if (
    typeof feed["source"] !== "string" ||
    typeof feed["generatedAt"] !== "string" ||
    !Array.isArray(rows)
  )
    return null;
  const parsed: Job[] = [];
  for (const value of rows) {
    if (!value || typeof value !== "object") return null;
    const row = value as Record<string, unknown>;
    const salary = row["salary"];
    const salaryMax = row["salaryMax"];
    const arrangement = row["arrangement"];
    const level = row["level"];
    if (
      ![
        "id",
        "title",
        "employer",
        "initials",
        "location",
        "description",
        "discovered",
        "tone",
        "applicationUrl",
      ].every((key) => typeof row[key] === "string") ||
      typeof row["score"] !== "number" ||
      !Number.isFinite(row["score"]) ||
      !Array.isArray(row["skills"]) ||
      !row["skills"].every((skill) => typeof skill === "string") ||
      !["Remote", "Hybrid", "Office"].includes(String(arrangement)) ||
      !["Junior", "Mid-level", "Senior"].includes(String(level)) ||
      !(salary === null || typeof salary === "number") ||
      !(salaryMax === null || typeof salaryMax === "number")
    )
      return null;
    parsed.push({
      id: String(row["id"]),
      title: String(row["title"]),
      employer: String(row["employer"]),
      initials: String(row["initials"]),
      location: String(row["location"]),
      arrangement: arrangement as Job["arrangement"],
      level: level as Job["level"],
      salary: salary as number | null,
      salaryMax: salaryMax as number | null,
      description: String(row["description"]),
      discovered: String(row["discovered"]),
      score: Number(row["score"]),
      skills: row["skills"] as string[],
      tone: String(row["tone"]),
      applicationUrl: String(row["applicationUrl"]),
    });
  }
  return {
    source: feed["source"].replace(/\bArbeitnow UK\b/g, "Arbeitnow"),
    generatedAt: feed["generatedAt"],
    jobs: parsed,
  };
}
export type JobState = { saved: boolean; status: Status; notes: string };
export type SavedState = Record<string, JobState>;
export type Filters = {
  q?: string;
  employer?: string;
  location?: string;
  arrangement?: string;
  level?: string;
  salary?: string;
  sort?: string;
};
const rows: Array<
  [
    string,
    string,
    string,
    string,
    Job["arrangement"],
    Job["level"],
    number | null,
    number | null,
    number,
    string[],
    string,
  ]
> = [
  [
    "QA Engineer",
    "Northstar Digital",
    "ND",
    "Edinburgh, Scotland",
    "Hybrid",
    "Mid-level",
    38000,
    48000,
    98,
    ["Manual testing", "API testing", "Agile"],
    "violet",
  ],
  [
    "Junior QA Engineer",
    "Caledonia Labs",
    "CL",
    "UK-wide",
    "Remote",
    "Junior",
    28000,
    35000,
    96,
    ["Manual testing", "Jira", "SQL"],
    "teal",
  ],
  [
    "Automation Tester",
    "Harbour Technologies",
    "HT",
    "Glasgow, Scotland",
    "Hybrid",
    "Mid-level",
    42000,
    55000,
    94,
    ["Playwright", "TypeScript", "CI/CD"],
    "blue",
  ],
  [
    "Software Tester",
    "Brightpath Software",
    "BS",
    "UK-wide",
    "Remote",
    "Mid-level",
    35000,
    45000,
    93,
    ["Regression testing", "Agile", "Jira"],
    "amber",
  ],
  [
    "Test Analyst",
    "Forth Financial",
    "FF",
    "Edinburgh, Scotland",
    "Hybrid",
    "Mid-level",
    36000,
    46000,
    91,
    ["UAT", "SQL", "Test planning"],
    "blue",
  ],
  [
    "API Tester",
    "Cairn Systems",
    "CS",
    "UK-wide",
    "Remote",
    "Mid-level",
    40000,
    52000,
    90,
    ["Postman", "REST APIs", "SQL"],
    "teal",
  ],
  [
    "Manual Tester",
    "Lochside Digital",
    "LD",
    "Dundee, Scotland",
    "Office",
    "Junior",
    26000,
    32000,
    89,
    ["Exploratory testing", "Jira", "Web testing"],
    "violet",
  ],
  [
    "Software Test Engineer",
    "Orbit Software",
    "OS",
    "UK-wide",
    "Remote",
    "Senior",
    55000,
    68000,
    88,
    ["Selenium", "Java", "CI/CD"],
    "amber",
  ],
  [
    "QA Tester",
    "Thistle Interactive",
    "TI",
    "Glasgow, Scotland",
    "Hybrid",
    "Junior",
    27000,
    34000,
    87,
    ["Mobile testing", "Bug reporting", "Agile"],
    "teal",
  ],
  [
    "Senior QA Engineer",
    "Summit Cloud",
    "SC",
    "London, England",
    "Hybrid",
    "Senior",
    60000,
    75000,
    83,
    ["Cypress", "API testing", "Leadership"],
    "violet",
  ],
  [
    "Test Analyst",
    "Maple Health",
    "MH",
    "Manchester, England",
    "Office",
    "Mid-level",
    null,
    null,
    78,
    ["UAT", "Accessibility", "Test planning"],
    "blue",
  ],
  [
    "Automation Tester",
    "Atlas Commerce",
    "AC",
    "UK-wide",
    "Remote",
    "Senior",
    52000,
    65000,
    86,
    ["Playwright", "Python", "CI/CD"],
    "amber",
  ],
];
export const jobs: Job[] = rows.map((r, i) => ({
  id: String(i + 1),
  title: r[0],
  employer: r[1],
  initials: r[2],
  location: r[3],
  arrangement: r[4],
  level: r[5],
  salary: r[6],
  salaryMax: r[7],
  score: r[8],
  skills: r[9],
  tone: r[10],
  discovered: `2026-12-${String(14 - Math.floor(i / 3)).padStart(2, "0")}`,
  description: `Join ${r[1]} to help deliver reliable software and a better experience for users. Work closely with developers to plan tests, investigate defects, and improve quality across the product lifecycle.`,
  applicationUrl: "https://example.com",
}));
export function initialState(): SavedState {
  return Object.fromEntries(
    jobs.map((j) => [
      j.id,
      {
        saved: ["2", "3", "6"].includes(j.id),
        status:
          j.id === "5"
            ? "Interview"
            : ["4", "8"].includes(j.id)
              ? "Applied"
              : j.id === "6"
                ? "Interested"
                : "New",
        notes: "",
      },
    ]),
  );
}
export function parseState(raw: string | null): SavedState {
  const base = initialState();
  if (!raw) return base;
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object") return base;
    for (const [id, value] of Object.entries(parsed as Record<string, unknown>)) {
      if (value && typeof value === "object") {
        const row = value as Record<string, unknown>;
        if (
          typeof row["saved"] === "boolean" &&
          typeof row["notes"] === "string" &&
          statuses.includes(row["status"] as Status)
        )
          base[id] = {
            saved: row["saved"],
            notes: row["notes"],
            status: row["status"] as Status,
          };
      }
    }
    return base;
  } catch {
    return base;
  }
}
export function filterJobs(list: Job[], filters: Filters): Job[] {
  const result = list.filter(
    (j) =>
      (!filters.q || j.title.toLowerCase().includes(filters.q.toLowerCase())) &&
      (!filters.employer || j.employer.toLowerCase().includes(filters.employer.toLowerCase())) &&
      (!filters.location || j.location.toLowerCase().includes(filters.location.toLowerCase())) &&
      (!filters.arrangement || j.arrangement === filters.arrangement) &&
      (!filters.level || j.level === filters.level) &&
      (!filters.salary || (j.salaryMax !== null && j.salaryMax >= Number(filters.salary))),
  );
  return result.sort((a, b) =>
    filters.sort === "salary"
      ? (b.salaryMax ?? 0) - (a.salaryMax ?? 0)
      : filters.sort === "newest"
        ? b.discovered.localeCompare(a.discovered)
        : b.score - a.score,
  );
}
export function metrics(state: SavedState, list: Job[] = jobs) {
  return {
    total: list.length,
    new: list.filter((j) => (state[j.id]?.status ?? "New") === "New").length,
    saved: list.filter((j) => state[j.id]?.saved).length,
    applied: list.filter((j) =>
      ["Applied", "Interview", "Rejected", "Closed"].includes(state[j.id]?.status ?? "New"),
    ).length,
    remote: list.filter((j) => j.arrangement === "Remote").length,
  };
}
export function salaryLabel(job: Job) {
  return job.salary === null
    ? "Salary not listed"
    : `£${job.salary.toLocaleString("en-GB")} – £${job.salaryMax?.toLocaleString("en-GB")}`;
}
export function pageHead(title: string) {
  const description =
    "Your personal UK software testing and quality assurance job-search dashboard. Live listings from Arbeitnow, Jobicy and Allego with a clearly labelled demonstration fallback.";
  return {
    meta: [
      { title: `${title} · QA Jobs Radar` },
      { name: "description", content: description },
      { property: "og:title", content: `${title} · QA Jobs Radar` },
      { property: "og:description", content: description },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  };
}
