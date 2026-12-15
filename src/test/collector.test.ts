import { describe, expect, it } from "vitest";
import {
  cleanText,
  collectJobs,
  deduplicateJobs,
  isRelevantJob,
  isUkJob,
  normaliseJob,
  type ArbeitnowJob,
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
