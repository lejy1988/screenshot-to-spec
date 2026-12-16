import { describe, expect, it, vi } from "vitest";
import {
  cleanText,
  collectJobicyJobs,
  collectJobs,
  collectListings,
  deduplicateJobs,
  isJobicyJob,
  isJobicyUkJob,
  isRelevantJob,
  isRelevantJobicyJob,
  isUkJob,
  normaliseJob,
  normaliseJobicyJob,
  type ArbeitnowJob,
  type JobicyJob,
} from "../../job-feed/collect";

const keywords = ["qa engineer", "quality assurance", "software tester", "playwright"];

function fixture(patch: Partial<ArbeitnowJob> = {}): ArbeitnowJob {
  return {
    slug: "qa-engineer-edinburgh-123",
    company_name: "Example &amp; Co",
    title: "QA Engineer",
    description: "<p>Build reliable software &amp; improve quality.</p>",
    remote: true,
    url: "https://www.arbeitnow.co.uk/jobs/qa-engineer-edinburgh-123",
    tags: ["Quality Assurance"],
    location: "Edinburgh",
    created_at: 1_767_225_600,
    ...patch,
  };
}

describe("Arbeitnow collector", () => {
  it.each(["Senior", "Lead", "Principal", "Head", "Director", "Manager", "Staff", "Architect"])(
    "excludes %s roles even with QA tags",
    (seniority) => {
      const raw = fixture({ title: `${seniority} QA Engineer` });
      expect(isRelevantJob(raw, keywords)).toBe(false);
      expect(collectJobs([raw], keywords)).toEqual([]);
    },
  );

  it.each(["Junior", "Graduate", "Associate", "Trainee", "Entry-level"])(
    "recognises %s roles as junior opportunities",
    (level) => {
      const raw = fixture({ title: `${level} QA Engineer` });
      expect(isRelevantJob(raw, keywords)).toBe(true);
      expect(normaliseJob(raw)?.level).toBe("Junior");
    },
  );

  it.each(["QA Engineer", "Software Tester"])("treats general %s roles as mid-level", (title) => {
    expect(normaliseJob(fixture({ title }))?.level).toBe("Mid-level");
  });

  it.each([
    ["Junior QA Engineer", "UK-wide", true, [], 90],
    ["QA Engineer", "UK-wide", true, [], 80],
    ["Associate QA Engineer", "Glasgow", false, ["Hybrid"], 80],
    ["QA Engineer", "Edinburgh", false, [], 55],
    ["Software Tester", "London", false, [], 25],
    ["Junior QA Engineer", "Edinburgh", true, [], 100],
    ["QA Engineer", "London", false, ["Hybrid"], 40],
  ] as const)("scores %s in %s additively", (title, location, remote, tags, score) => {
    expect(normaliseJob(fixture({ title, location, remote, tags: [...tags] }))?.score).toBe(score);
  });

  it.each(["Berlin, Germany", "Remote - USA", "Canada", "Perth, Australia"])(
    "rejects overseas-only remote jobs in %s",
    (location) => {
      const raw = fixture({ location, remote: true });
      expect(isUkJob(raw)).toBe(false);
      expect(collectJobs([raw], keywords)).toEqual([]);
    },
  );

  it("accepts UK remote roles and retains lower-ranked UK office roles", () => {
    expect(isUkJob(fixture({ location: "Remote", remote: true }))).toBe(true);
    expect(isUkJob(fixture({ location: "London, UK", remote: true }))).toBe(true);
    const office = fixture({ slug: "office", location: "London", remote: false });
    const remote = fixture({ slug: "remote", location: "UK-wide" });
    expect(collectJobs([office, remote], keywords).map((job) => [job.id, job.score])).toEqual([
      ["arbeitnow:remote", 80],
      ["arbeitnow:office", 25],
    ]);
  });

  it("does not increase relevance for QA mentions in descriptions", () => {
    const raw = fixture({ location: "London", remote: false });
    expect(normaliseJob(raw)?.score).toBe(25);
    expect(normaliseJob({ ...raw, description: "QA QA quality assurance" })?.score).toBe(25);
  });

  it("matches QA keywords in titles and tags, not unrelated descriptions", () => {
    expect(isRelevantJob(fixture(), keywords)).toBe(true);
    expect(isRelevantJob(fixture({ title: "QPU Design for Test Engineer" }), keywords)).toBe(false);
    expect(
      isRelevantJob(fixture({ title: "Backend Engineer", tags: ["Playwright"] }), keywords),
    ).toBe(true);
    expect(
      isRelevantJob(
        fixture({ title: "Backend Engineer", tags: [], description: "We use Playwright" }),
        keywords,
      ),
    ).toBe(false);
  });

  it("accepts UK locations and UK-source remote roles, but rejects overseas office roles", () => {
    expect(isUkJob(fixture({ location: "Manchester", remote: false }))).toBe(true);
    expect(isUkJob(fixture({ location: "", remote: true }))).toBe(true);
    expect(isUkJob(fixture({ location: "Berlin, Germany", remote: false }))).toBe(false);
  });

  it("normalises HTML, URLs, levels, locations and deterministic IDs", () => {
    const first = normaliseJob(fixture({ title: "Senior QA Engineer" }));
    const second = normaliseJob(fixture({ title: "Senior QA Engineer" }));
    expect(first).toMatchObject({
      id: "arbeitnow:qa-engineer-edinburgh-123",
      employer: "Example & Co",
      description: "Build reliable software & improve quality.",
      arrangement: "Remote",
      level: "Senior",
      salary: null,
      discovered: "2026-01-01",
    });
    expect(second?.id).toBe(first?.id);
  });

  it("removes duplicate slugs and duplicate vacancies", () => {
    const original = normaliseJob(fixture());
    const sameSlug = normaliseJob(fixture({ title: "QA Engineer (Updated)" }));
    const sameVacancy = normaliseJob(fixture({ slug: "another-source-key" }));
    expect(original && sameSlug && sameVacancy).toBeTruthy();
    if (!original || !sameSlug || !sameVacancy) return;
    expect(deduplicateJobs([original, sameSlug, sameVacancy])).toEqual([original]);
  });

  it("filters, deduplicates and prioritises remote UK roles", () => {
    const remote = fixture();
    const office = fixture({
      slug: "qa-engineer-london-456",
      title: "QA Engineer",
      location: "London",
      remote: false,
      url: "https://www.arbeitnow.co.uk/jobs/qa-engineer-london-456",
    });
    const overseas = fixture({
      slug: "qa-engineer-berlin-789",
      location: "Berlin, Germany",
      remote: false,
    });
    const unrelated = fixture({ slug: "developer-1", title: "Backend Engineer", tags: [] });
    const result = collectJobs([office, overseas, unrelated, remote, remote], keywords);
    expect(result.map((job) => job.id)).toEqual([
      "arbeitnow:qa-engineer-edinburgh-123",
      "arbeitnow:qa-engineer-london-456",
    ]);
  });

  it("cleans markup and entities without using browser APIs", () => {
    expect(cleanText("<p>Manual &amp; API testing &#8211; remote</p>")).toBe(
      "Manual & API testing – remote",
    );
    expect(cleanText("&lt;p&gt;Manual &amp; API testing&lt;/p&gt;")).toBe("Manual & API testing");
  });
});

function jobicyFixture(patch: Partial<JobicyJob> = {}): JobicyJob {
  return {
    id: 123,
    jobTitle: "QA Engineer",
    companyName: "Example &amp; Co",
    jobGeo: "United Kingdom",
    jobDescription:
      "<p>UK applicants can apply. Build reliable software &amp; improve quality.</p>",
    url: "https://jobicy.com/jobs/123",
    pubDate: "2026-01-02T03:04:05+00:00",
    jobIndustry: ["Quality Assurance"],
    jobLevel: "Mid Level",
    salaryMin: 30000,
    salaryMax: 40000,
    salaryCurrency: "GBP",
    ...patch,
  };
}

describe("Jobicy collector", () => {
  it("validates required fields and optional arrays before using API data", () => {
    expect(isJobicyJob(jobicyFixture())).toBe(true);
    expect(isJobicyJob(null)).toBe(false);
    expect(isJobicyJob({ ...jobicyFixture(), id: Number.NaN })).toBe(false);
    expect(isJobicyJob({ ...jobicyFixture(), jobTitle: 42 })).toBe(false);
    expect(isJobicyJob({ ...jobicyFixture(), jobIndustry: ["QA", 42] })).toBe(false);
    expect(isJobicyJob({ ...jobicyFixture(), jobLevel: null })).toBe(false);
  });

  it("normalises stable IDs, cleaned content, publication dates and existing scoring", () => {
    const first = normaliseJobicyJob(jobicyFixture());
    const second = normaliseJobicyJob(jobicyFixture());
    expect(first).toMatchObject({
      id: "jobicy:123",
      title: "QA Engineer",
      employer: "Example & Co",
      location: "United Kingdom",
      arrangement: "Remote",
      level: "Mid-level",
      description: "UK applicants can apply. Build reliable software & improve quality.",
      discovered: "2026-01-02",
      score: 80,
      applicationUrl: "https://jobicy.com/jobs/123",
    });
    expect(second?.id).toBe(first?.id);
    expect(normaliseJobicyJob(jobicyFixture({ jobTitle: "Junior QA Engineer" }))).toMatchObject({
      level: "Junior",
      score: 90,
    });
    expect(normaliseJobicyJob(jobicyFixture({ pubDate: "not-a-date" }))).toBeNull();
    expect(normaliseJobicyJob(jobicyFixture({ url: "javascript:alert(1)" }))).toBeNull();
  });

  it("preserves GBP and USD salaries without conversion or invented ranges", () => {
    expect(normaliseJobicyJob(jobicyFixture())).toMatchObject({
      salary: 30000,
      salaryMax: 40000,
      salaryCurrency: "GBP",
    });
    expect(
      normaliseJobicyJob(
        jobicyFixture({ salaryMin: 50000, salaryMax: 65000, salaryCurrency: "USD" }),
      ),
    ).toMatchObject({ salary: 50000, salaryMax: 65000, salaryCurrency: "USD" });
    expect(
      normaliseJobicyJob(
        jobicyFixture({ salaryMin: 28000, salaryMax: null, salaryCurrency: "GBP" }),
      ),
    ).toMatchObject({ salary: 28000, salaryMax: null, salaryCurrency: "GBP" });
  });

  it("drops malformed salaries or currencies rather than guessing values", () => {
    expect(
      normaliseJobicyJob(
        jobicyFixture({
          salaryMin: Number.NaN,
          salaryMax: Number.POSITIVE_INFINITY,
          salaryCurrency: "GBP",
        }),
      ),
    ).toMatchObject({ salary: null, salaryMax: null, salaryCurrency: null });
    expect(
      normaliseJobicyJob(
        jobicyFixture({ salaryMin: 50000, salaryMax: 40000, salaryCurrency: "GBP" }),
      ),
    ).toMatchObject({ salary: null, salaryMax: null, salaryCurrency: null });
    expect(
      normaliseJobicyJob(
        jobicyFixture({ salaryMin: 30000, salaryMax: 40000, salaryCurrency: "unknown" }),
      ),
    ).toMatchObject({ salary: null, salaryMax: null, salaryCurrency: null });
  });

  it.each([
    ["United Kingdom", "", true],
    ["Edinburgh, Scotland", "", true],
    ["Europe", "UK applicants are welcome.", true],
    ["Worldwide", "Candidates who are located in the United Kingdom can apply.", true],
    ["Worldwide", "Applicants must be based in the UK.", true],
    ["Europe", "Remote across Europe.", false],
    ["Worldwide", "Work from anywhere.", false],
    ["Remote", "", false],
    ["USA", "Applicants in the United States only.", false],
    ["Canada", "Canadian applicants only.", false],
    ["London, Canada", "", false],
    ["Europe", "UK applicants are not eligible.", false],
    ["Worldwide", "We are a UK company, but only US residents can apply.", false],
  ])("checks explicit UK eligibility for %s", (jobGeo, jobDescription, eligible) => {
    const raw = jobicyFixture({ jobGeo, jobDescription });
    expect(isJobicyUkJob(raw)).toBe(eligible);
    expect(collectJobicyJobs([raw], keywords)).toHaveLength(eligible ? 1 : 0);
  });

  it.each(["Senior", "Lead", "Principal", "Director", "Manager", "Management"])(
    "excludes %s Jobicy roles",
    (seniority) => {
      const raw = jobicyFixture({ jobTitle: `${seniority} QA Engineer` });
      expect(isRelevantJobicyJob(raw, keywords)).toBe(false);
      expect(collectJobicyJobs([raw], keywords)).toEqual([]);
    },
  );

  it("also excludes roles marked senior in the API level field", () => {
    const raw = jobicyFixture({ jobLevel: "Senior" });
    expect(isRelevantJobicyJob(raw, keywords)).toBe(false);
    expect(collectJobicyJobs([raw], keywords)).toEqual([]);
  });

  it("deduplicates repeated Jobicy IDs and cross-posted Arbeitnow vacancies", () => {
    expect(collectJobicyJobs([jobicyFixture(), jobicyFixture()], keywords)).toHaveLength(1);
    const arbeitnow = normaliseJob(
      fixture({ company_name: "Example & Co", location: "United Kingdom" }),
    );
    const jobicy = normaliseJobicyJob(jobicyFixture());
    expect(arbeitnow && jobicy).toBeTruthy();
    if (!arbeitnow || !jobicy) return;
    expect(deduplicateJobs([arbeitnow, jobicy])).toHaveLength(1);
  });
});

describe("multi-source collection", () => {
  const config = {
    keywords,
    sources: [
      { name: "Arbeitnow UK", url: "https://arbeitnow.test/jobs", type: "arbeitnow" },
      { name: "Jobicy QA", url: "https://jobicy.test/jobs", type: "jobicy" },
    ],
  };

  function jsonResponse(payload: unknown, status = 200) {
    return new Response(JSON.stringify(payload), {
      status,
      headers: { "Content-Type": "application/json" },
    });
  }

  function sourceFetcher(failed: "arbeitnow" | "jobicy" | null): typeof fetch {
    return async (input) => {
      const url = String(input);
      if (url.includes("arbeitnow")) {
        if (failed === "arbeitnow") return jsonResponse({}, 503);
        return jsonResponse({
          data: [fixture({ company_name: "Example & Co", location: "United Kingdom" })],
          links: { next: null },
        });
      }
      if (failed === "jobicy") return jsonResponse({}, 503);
      return jsonResponse({ jobs: [{ jobTitle: 42 }, jobicyFixture()] });
    };
  }

  it.each([
    ["jobicy", "arbeitnow:qa-engineer-edinburgh-123"],
    ["arbeitnow", "jobicy:123"],
  ] as const)("keeps successful results when %s fails", async (failed, expectedId) => {
    const warning = vi.spyOn(console, "warn").mockImplementation(() => undefined);
    try {
      const result = await collectListings(config, sourceFetcher(failed));
      expect(result.map((job) => job.id)).toEqual([expectedId]);
    } finally {
      warning.mockRestore();
    }
  });

  it("combines sources, discards malformed rows and removes cross-source duplicates", async () => {
    const result = await collectListings(config, sourceFetcher(null));
    expect(result).toHaveLength(1);
    expect(result[0]?.id).toBe("arbeitnow:qa-engineer-edinburgh-123");
  });
});
