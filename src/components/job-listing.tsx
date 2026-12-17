import { useNavigate, useSearch, Link } from "@tanstack/react-router";
import {
  Search,
  SlidersHorizontal,
  X,
  Bookmark,
  BriefcaseBusiness,
  Info,
  ArrowUpRight,
} from "lucide-react";
import { filterJobs, statuses, type Filters } from "@/lib/jobs";
import { useJobs } from "./job-provider";
import { JobCard } from "./job-card";

const EXTERNAL_SEARCHES = [
  {
    name: "LinkedIn",
    url: "https://www.linkedin.com/jobs/search/?keywords=%28QA+OR+%22Software+Tester%22+OR+%22Test+Engineer%22%29+NOT+%28Senior+OR+Lead+OR+Principal+OR+Manager%29+%28Remote+OR+Scotland%29&location=United+Kingdom",
  },
  {
    name: "Indeed UK",
    url: "https://uk.indeed.com/jobs?q=%28QA+OR+%22Software+Tester%22+OR+%22Test+Engineer%22%29+-Senior+-Lead+-Principal+-Manager+%28Remote+OR+Scotland%29&l=United+Kingdom",
  },
  {
    name: "Ministry of Testing",
    url: "https://www.ministryoftesting.com/jobs",
  },
  {
    name: "Games Jobs Index",
    url: "https://gamesjobsindex.com/?category=Quality+Assurance&level=entry%2Cinternship",
  },
];

export function validateJobSearch(raw: Record<string, unknown>): Filters & { status?: string } {
  const result: Filters & { status?: string } = {};
  for (const key of [
    "q",
    "employer",
    "location",
    "arrangement",
    "level",
    "salary",
    "sort",
    "status",
  ] as const) {
    if (typeof raw[key] === "string" && raw[key]) result[key] = raw[key];
  }
  return result;
}
export function JobListing({ mode }: { mode: "find" | "saved" | "applications" }) {
  const { state, listings, feed } = useJobs();
  const search = useSearch({ strict: false }) as Filters & { status?: string };
  const navigate = useNavigate();
  const setFilter = (key: string, value: string) =>
    navigate({
      to: ".",
      search: (prev: Record<string, unknown>) => ({ ...prev, [key]: value || undefined }),
      replace: true,
    });
  const base = listings.filter((j) =>
    mode === "saved"
      ? state[j.id]?.saved
      : mode === "applications"
        ? (state[j.id]?.status ?? "New") !== "New"
        : true,
  );
  const { salary, ...nonSalarySearch } = search;
  const filters = mode === "find" ? nonSalarySearch : search;
  const results = filterJobs(base, filters).filter(
    (j) => !search.status || state[j.id]?.status === search.status,
  );
  const active = Object.entries(filters).filter(([k, v]) => k !== "sort" && v).length;
  const title =
    mode === "find"
      ? "Find your next opportunity"
      : mode === "saved"
        ? "Your carefully curated shortlist"
        : "Keep your next steps in sight";
  return (
    <>
      <div className="page-heading">
        <div>
          <div className="eyebrow">
            {mode === "find"
              ? "GOOD WORK STARTS WITH A GOOD MATCH"
              : mode === "saved"
                ? "THE ROLES THAT CAUGHT YOUR EYE"
                : "YOUR APPLICATION JOURNEY"}
          </div>
          <h1>
            {title}
            <span className="heading-dot">.</span>
          </h1>
          <p>
            {mode === "find"
              ? "Explore software testing and QA roles across the United Kingdom."
              : mode === "saved"
                ? "All your favourite opportunities, together in one place."
                : "Track your progress, from first interest to your next interview."}
          </p>
        </div>
        {mode !== "find" && (
          <Link to="/find-jobs" className="primary-button">
            <Search size={16} />
            Find jobs <ArrowUpRight size={16} />
          </Link>
        )}
      </div>
      <div className="demo-notice">
        <Info size={18} />
        <div>
          {feed.status === "live" ? (
            <>
              <strong>Live vacancies from {feed.source}.</strong> Check the original listing before
              applying.
            </>
          ) : (
            <>
              <strong>Demonstration data only.</strong> These illustrative jobs are not real
              vacancies.
            </>
          )}
        </div>
        <span className="notice-label">{feed.status === "live" ? "LIVE FEED" : "DEMO DATA"}</span>
      </div>
      <section className="filter-panel" aria-label="Job filters">
        <div className="search-field">
          <Search size={19} />
          <input
            aria-label="Job title"
            placeholder="Search job titles, e.g. QA Engineer"
            value={search.q ?? ""}
            onChange={(e) => setFilter("q", e.target.value)}
          />
          {search.q && (
            <button
              aria-label="Clear job title"
              className="icon-button"
              onClick={() => setFilter("q", "")}
            >
              <X size={16} />
            </button>
          )}
        </div>
        <div className="filter-grid">
          <label>
            Employer
            <input
              placeholder="Any employer"
              value={search.employer ?? ""}
              onChange={(e) => setFilter("employer", e.target.value)}
            />
          </label>
          <label>
            Location
            <input
              placeholder="Any UK location"
              value={search.location ?? ""}
              onChange={(e) => setFilter("location", e.target.value)}
            />
          </label>
          <label>
            Working arrangement
            <select
              value={search.arrangement ?? ""}
              onChange={(e) => setFilter("arrangement", e.target.value)}
            >
              <option value="">Any arrangement</option>
              {["Remote", "Hybrid", "Office"].map((s) => (
                <option key={s}>{s}</option>
              ))}
            </select>
          </label>
          <label>
            Experience level
            <select value={search.level ?? ""} onChange={(e) => setFilter("level", e.target.value)}>
              <option value="">Any experience</option>
              {["Junior", "Mid-level", "Senior"].map((s) => (
                <option key={s}>{s}</option>
              ))}
            </select>
          </label>
          {mode !== "find" && (
            <label>
              Salary
              <select
                value={search.salary ?? ""}
                onChange={(e) => setFilter("salary", e.target.value)}
              >
                <option value="">Any salary</option>
                {[30000, 40000, 50000, 60000].map((n) => (
                  <option key={n} value={n}>
                    £{n.toLocaleString("en-GB")}+ range
                  </option>
                ))}
              </select>
            </label>
          )}
          <label>
            Status
            <select
              value={search.status ?? ""}
              onChange={(e) => setFilter("status", e.target.value)}
            >
              <option value="">All statuses</option>
              {statuses.map((s) => (
                <option key={s}>{s}</option>
              ))}
            </select>
          </label>
        </div>
        <div className="filter-footer">
          <span>
            <SlidersHorizontal size={14} />
            {active
              ? `${active} active filter${active === 1 ? "" : "s"}`
              : "Find the right fit for you"}
            {mode !== "find" && (
              <span className="salary-hint">
                Salary filter uses the top of the advertised range.
              </span>
            )}
          </span>
          {active > 0 && (
            <button
              className="text-link"
              onClick={() => navigate({ to: ".", search: {}, replace: true })}
            >
              Clear filters <X size={14} />
            </button>
          )}
        </div>
      </section>
      {mode === "find" && (
        <div
          className="filter-footer"
          style={{ marginTop: "0.75rem", justifyContent: "space-between" }}
        >
          <span>Search external job boards:</span>
          <div style={{ display: "flex", gap: "0.75rem", flexWrap: "wrap" }}>
            {EXTERNAL_SEARCHES.map((search) => (
              <a
                key={search.name}
                href={search.url}
                target="_blank"
                rel="noopener noreferrer"
                className="text-link"
              >
                {search.name} <ArrowUpRight size={13} />
              </a>
            ))}
          </div>
        </div>
      )}
      <div className="results-heading">
        <h2>
          {results.length}{" "}
          {mode === "saved"
            ? `saved ${results.length === 1 ? "job" : "jobs"}`
            : mode === "applications"
              ? `tracked ${results.length === 1 ? "job" : "jobs"}`
              : results.length === 1
                ? "opportunity"
                : "opportunities"}
          <span className="results-subtitle">
            {feed.status === "live" ? " · Live UK QA listings" : " · Demonstration listings"}
          </span>
        </h2>
        <label>
          Sort by{" "}
          <select
            aria-label="Sort jobs"
            value={search.sort ?? "relevance"}
            onChange={(e) => setFilter("sort", e.target.value)}
          >
            <option value="relevance">Best match</option>
            <option value="newest">Date discovered</option>
            <option value="salary">Highest salary</option>
          </select>
        </label>
      </div>
      {results.length ? (
        <div className="listing-grid">
          {results.map((j) => (
            <JobCard key={j.id} job={j} />
          ))}
        </div>
      ) : (
        <div className="empty-state">
          {mode === "saved" ? (
            <Bookmark size={28} />
          ) : mode === "applications" ? (
            <BriefcaseBusiness size={28} />
          ) : (
            <Search size={28} />
          )}
          <h2>
            {active
              ? "No jobs match your filters"
              : mode === "saved"
                ? "Your shortlist starts here"
                : "No applications to track yet"}
          </h2>
          <p>
            {active
              ? "Try broadening your search or clearing a filter."
              : mode === "saved"
                ? "Save a job with the bookmark button to keep it here."
                : "Open a job and change its status to start tracking your progress."}
          </p>
          {active ? (
            <button
              className="secondary-button"
              onClick={() => navigate({ to: ".", search: {}, replace: true })}
            >
              Clear filters
            </button>
          ) : (
            <Link to="/find-jobs" className="primary-button">
              Explore jobs <ArrowRightIcon />
            </Link>
          )}
        </div>
      )}
    </>
  );
}
function ArrowRightIcon() {
  return <ArrowUpRight size={16} />;
}
