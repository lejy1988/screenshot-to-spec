import { describe, expect, it } from "vitest";
import {
  jobs,
  filterJobs,
  initialState,
  parseState,
  metrics,
  statuses,
  jobSource,
  parseJobFeed,
} from "@/lib/jobs";
describe("Individual vacancy sources", () => {
  it.each([
    ["https://www.arbeitnow.co.uk/jobs/qa", "Arbeitnow"],
    ["https://jobicy.com/jobs/123", "Jobicy"],
    ["https://job-boards.greenhouse.io/allego/jobs/123", "Allego careers (Greenhouse)"],
    ["https://careers.example.org/qa", "careers.example.org"],
    ["invalid", "Original job board"],
  ])("identifies %s without using aggregate feed metadata", (applicationUrl, expected) => {
    expect(jobSource({ ...jobs[0]!, employer: "Allego", applicationUrl })).toBe(expected);
  });
  it("normalises legacy feed labels without changing vacancies", () => {
    const feed = parseJobFeed({
      source: "Arbeitnow UK + Jobicy QA + Allego",
      generatedAt: "2026-12-17T13:00:00Z",
      jobs: [jobs[0]!],
    });
    expect(feed?.source).toBe("Arbeitnow + Jobicy QA + Allego");
    expect(feed?.jobs).toEqual([jobs[0]!]);
  });
});
describe("Job filtering", () => {
  it("searches job titles without case sensitivity", () => {
    expect(filterJobs(jobs, { q: "junior qa" }).map((j) => j.title)).toEqual([
      "Junior QA Engineer",
    ]);
  });
  it("filters employer", () => {
    expect(filterJobs(jobs, { employer: "caledonia" }).map((j) => j.employer)).toEqual([
      "Caledonia Labs",
    ]);
  });
  it("filters Scotland locations", () => {
    const list = filterJobs(jobs, { location: "Scotland" });
    expect(list).toHaveLength(5);
    expect(list.every((j) => j.location.includes("Scotland"))).toBe(true);
  });
  it("filters working arrangement", () => {
    expect(filterJobs(jobs, { arrangement: "Remote" })).toHaveLength(5);
  });
  it("filters experience", () => {
    expect(filterJobs(jobs, { level: "Junior" })).toHaveLength(3);
  });
  it("uses salary range maximum and excludes unavailable salaries", () => {
    const list = filterJobs(jobs, { salary: "60000" });
    expect(list).toHaveLength(3);
    expect(list.every((j) => j.salaryMax !== null && j.salaryMax >= 60000)).toBe(true);
  });
  it("combines filters", () => {
    expect(
      filterJobs(jobs, { arrangement: "Remote", level: "Junior", salary: "30000" }).map(
        (j) => j.id,
      ),
    ).toEqual(["2"]);
  });
  it("prioritises relevance by default", () => {
    expect(filterJobs(jobs, {})[0]?.id).toBe("1");
  });
});
describe("Workspace persistence and tracking", () => {
  it("retains favourites and personal notes", () => {
    const state = initialState();
    state["1"] = { saved: true, status: "Interested", notes: "Ask about API testing" };
    expect(parseState(JSON.stringify(state))["1"]).toEqual(state["1"]);
  });
  it("retains live job IDs that are not in the demo listings", () => {
    const state = initialState();
    state["arbeitnow:qa-edinburgh-123"] = {
      saved: true,
      status: "Interview",
      notes: "Prepare API testing examples",
    };
    expect(parseState(JSON.stringify(state))["arbeitnow:qa-edinburgh-123"]).toEqual(
      state["arbeitnow:qa-edinburgh-123"],
    );
  });
  for (const status of statuses)
    it(`persists ${status} status`, () => {
      const state = initialState();
      state["1"] = { saved: false, status, notes: "" };
      expect(parseState(JSON.stringify(state))["1"]?.status).toBe(status);
    });
  it("recovers safely from invalid storage", () => {
    expect(parseState("invalid")).toEqual(initialState());
    expect(parseState('{"1":{"saved":true,"status":"Unknown","notes":""}}')).toEqual(
      initialState(),
    );
  });
  it("calculates saved, new, remote and submitted totals", () => {
    expect(metrics(initialState())).toEqual({ total: 12, new: 8, saved: 3, applied: 3, remote: 5 });
  });
  it("reflects tracking and favourite changes", () => {
    const state = initialState();
    state["1"] = { saved: true, status: "Applied", notes: "" };
    expect(metrics(state)).toEqual({ total: 12, new: 7, saved: 4, applied: 4, remote: 5 });
  });
  it("takes new live jobs into account before their first interaction", () => {
    expect(metrics({}, [jobs[0]!])).toEqual({ total: 1, new: 1, saved: 0, applied: 0, remote: 0 });
  });
});
