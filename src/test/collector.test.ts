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
  it("matches QA keywords in titles and tags, not unrelated descriptions", () => {
    expect(isRelevantJob(fixture(), keywords)).toBe(true);
    expect(isRelevantJob(fixture({ title: "QPU Design for Test Engineer" }), keywords)).toBe(false);
    expect(isRelevantJob(fixture({ title: "Backend Engineer", tags: ["Playwright"] }), keywords)).toBe(
      true,
    );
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
