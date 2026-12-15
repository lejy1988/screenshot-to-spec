import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { pathToFileURL } from "node:url";
import type { Job } from "../src/lib/jobs";

export type ArbeitnowJob = {
  slug: string;
  company_name: string;
  title: string;
  description: string;
  remote: boolean;
  url: string;
  tags: string[];
  location: string;
  created_at: number;
};

export type JobicyJob = {
  id: string | number;
  jobTitle: string;
  companyName: string;
  jobGeo: string;
  jobDescription: string;
  url: string;
  pubDate: string;
  jobIndustry?: string[];
  jobLevel?: string;
  salaryMin?: unknown;
  salaryMax?: unknown;
  salaryCurrency?: unknown;
};

export type JobicyCollectedJob = Job & { salaryCurrency: string | null };
type Source = { name: string; url: string; type: string };
type Sources = { sources: Source[]; keywords: string[] };

const MAX_PAGES = 5;
const tones = ["violet", "teal", "blue", "amber"];
const ukLocation =
  /\b(uk|u\.k\.|united kingdom|great britain|england|scotland|wales|northern ireland|london|bath|birmingham|bristol|cambridge|cardiff|edinburgh|glasgow|leeds|liverpool|manchester|newcastle|nottingham|oxford|sheffield|belfast|dundee|aberdeen|inverness|stirling|perth)\b/i;
const seniorTitle =
  /\b(senior|sr\.?|lead|principal|head|director|manager|management|staff|architect)\b/i;
const juniorTitle = /\b(junior|jr\.?|graduate|associate|trainee|entry[- ]level)\b/i;
const scotlandLocation =
  /\b(scotland|edinburgh|glasgow|dundee|aberdeen|inverness|stirling|perth)\b/i;

function escapeRegExp(value: string) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

export function cleanText(html: string) {
  const entities: Record<string, string> = {
    amp: "&",
    apos: "'",
    gt: ">",
    hellip: "…",
    ldquo: "“",
    lsquo: "‘",
    lt: "<",
    mdash: "—",
    nbsp: " ",
    ndash: "–",
    quot: '"',
    rdquo: "”",
    rsquo: "’",
  };
  return html
    .replace(/<(script|style)\b[^>]*>[\s\S]*?<\/\1>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&(#x[\da-f]+|#\d+|[a-z]+);/gi, (match, entity: string) => {
      if (entity[0] === "#") {
        const hex = entity[1]?.toLowerCase() === "x";
        const code = Number.parseInt(entity.slice(hex ? 2 : 1), hex ? 16 : 10);
        return Number.isFinite(code) && code >= 0 && code <= 0x10ffff
          ? String.fromCodePoint(code)
          : match;
      }
      return entities[entity.toLowerCase()] ?? match;
    })
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function isRelevantJob(job: ArbeitnowJob, keywords: string[]) {
  if (seniorTitle.test(cleanText(job.title))) return false;
  if (
    /\b(design for test|qpu|semiconductor|hardware|electronics|electrical|mechanical)\b/i.test(
      job.title,
    )
  )
    return false;
  const searchable = [job.title, ...job.tags].join(" ");
  return keywords.some((keyword) =>
    new RegExp(`\\b${escapeRegExp(keyword)}\\b`, "i").test(searchable),
  );
}

export function isUkJob(job: ArbeitnowJob) {
  const location = cleanText(job.location);
  // A remote flag alone does not make a named overseas location UK-eligible.
  if (/\b(australia|new zealand)\b/i.test(location)) return false;
  if (ukLocation.test(location)) return true;
  // The UK source may leave a location blank or label it only as remote.
  return (
    location
      .replace(/\b(remote|home[- ]based|work from home|wfh)\b/gi, "")
      .replace(/[\s,;\/()\-–]+/g, "") === ""
  );
}

export function normaliseJob(raw: ArbeitnowJob): Job | null {
  const title = cleanText(raw.title);
  const employer = cleanText(raw.company_name);
  if (!title || !employer || !raw.slug) return null;

  let applicationUrl: URL;
  try {
    applicationUrl = new URL(raw.url);
    if (!["http:", "https:"].includes(applicationUrl.protocol)) return null;
  } catch {
    return null;
  }

  const tags = raw.tags.map(cleanText).filter(Boolean);
  const searchable = `${title} ${raw.location} ${tags.join(" ")}`.toLowerCase();
  const arrangement: Job["arrangement"] = raw.remote
    ? "Remote"
    : searchable.includes("hybrid")
      ? "Hybrid"
      : "Office";
  const level: Job["level"] = seniorTitle.test(title)
    ? "Senior"
    : juniorTitle.test(title)
      ? "Junior"
      : "Mid-level";
  const location = cleanText(raw.location) || (raw.remote ? "UK-wide" : "United Kingdom");
  const description = cleanText(raw.description);
  const score = Math.min(
    100,
    (arrangement === "Remote" ? 40 : arrangement === "Hybrid" ? 20 : 5) +
      (scotlandLocation.test(location) ? 30 : arrangement === "Remote" ? 20 : 0) +
      (level === "Junior" ? 30 : level === "Mid-level" ? 20 : 0),
  );
  const initials =
    employer
      .split(/\s+/)
      .slice(0, 2)
      .map((word) => word[0] ?? "")
      .join("")
      .toUpperCase() || "QA";
  const tone = tones[[...employer].reduce((sum, letter) => sum + letter.charCodeAt(0), 0) % 4];

  return {
    id: `arbeitnow:${raw.slug}`,
    title,
    employer,
    initials,
    location,
    arrangement,
    level,
    salary: null,
    salaryMax: null,
    description:
      description.length > 700
        ? `${description.slice(0, 700).replace(/\s+\S*$/, "")}…`
        : description || "View the original listing for the full role description.",
    discovered:
      Number.isFinite(raw.created_at) && raw.created_at > 0
        ? new Date(raw.created_at * 1000).toISOString().slice(0, 10)
        : new Date().toISOString().slice(0, 10),
    score,
    skills: tags.length ? tags.slice(0, 5) : ["Quality assurance"],
    tone: tone ?? "violet",
    applicationUrl: applicationUrl.toString(),
  };
}

export function deduplicateJobs(list: Job[]) {
  const ids = new Set<string>();
  const keys = new Set<string>();
  return list
    .filter((job) => {
      const key = [job.title, job.employer, job.location]
        .map((part) =>
          part
            .toLowerCase()
            .replace(/[^a-z0-9]+/g, " ")
            .trim(),
        )
        .join("|");
      if (ids.has(job.id) || keys.has(key)) return false;
      ids.add(job.id);
      keys.add(key);
      return true;
    })
    .sort(
      (a, b) =>
        b.score - a.score || b.discovered.localeCompare(a.discovered) || a.id.localeCompare(b.id),
    );
}

export function collectJobs(rawJobs: ArbeitnowJob[], keywords: string[]) {
  const normalised = rawJobs
    .filter((job) => isRelevantJob(job, keywords) && isUkJob(job))
    .map(normaliseJob)
    .filter((job): job is Job => job !== null);
  return deduplicateJobs(normalised);
}

function isArbeitnowJob(value: unknown): value is ArbeitnowJob {
  if (!value || typeof value !== "object") return false;
  const job = value as Record<string, unknown>;
  return (
    typeof job["slug"] === "string" &&
    typeof job["company_name"] === "string" &&
    typeof job["title"] === "string" &&
    typeof job["description"] === "string" &&
    typeof job["remote"] === "boolean" &&
    typeof job["url"] === "string" &&
    Array.isArray(job["tags"]) &&
    job["tags"].every((tag) => typeof tag === "string") &&
    typeof job["location"] === "string" &&
    typeof job["created_at"] === "number"
  );
}

async function fetchListings(url: string) {
  const rawJobs: ArbeitnowJob[] = [];
  let next: string | null = url;
  for (let page = 0; page < MAX_PAGES && next; page += 1) {
    const response = await fetch(next, {
      headers: { Accept: "application/json", "User-Agent": "QA-Jobs-Radar/1.0" },
      signal: AbortSignal.timeout(20_000),
    });
    if (!response.ok) throw new Error(`Arbeitnow returned HTTP ${response.status}`);
    const payload = (await response.json()) as {
      data?: unknown;
      links?: { next?: unknown };
    };
    if (!Array.isArray(payload.data)) throw new Error("Arbeitnow returned an invalid job list");
    rawJobs.push(...payload.data.filter(isArbeitnowJob));
    next = typeof payload.links?.next === "string" ? payload.links.next : null;
  }
  return rawJobs;
}

export async function collect() {
  const root = process.cwd();
  const config = JSON.parse(
    await readFile(path.join(root, "job-feed", "sources.json"), "utf8"),
  ) as Sources;
  const source = config.sources.find((item) => item.type === "arbeitnow");
  if (!source) throw new Error("No Arbeitnow source is configured");

  const rawJobs = await fetchListings(source.url);
  const jobs = collectJobs(rawJobs, config.keywords);
  const feed = {
    source: source.name,
    sourceUrl: "https://www.arbeitnow.co.uk/",
    generatedAt: new Date().toISOString(),
    jobs,
  };
  const destination = path.join(root, "public", "jobs.json");
  await writeFile(destination, `${JSON.stringify(feed, null, 2)}\n`, "utf8");
  console.log(`Saved ${jobs.length} UK QA/testing jobs from ${rawJobs.length} listings.`);
}

const entry = process.argv[1];
if (entry && import.meta.url === pathToFileURL(path.resolve(entry)).href) {
  collect().catch((error: unknown) => {
    console.error(error instanceof Error ? error.message : error);
    process.exitCode = 1;
  });
}
