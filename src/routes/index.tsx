import { createFileRoute, Link } from "@tanstack/react-router";
import {
  ArrowRight,
  ArrowUpRight,
  BriefcaseBusiness,
  Sparkles,
  Bookmark,
  Send,
  Laptop,
  MapPin,
  CircleCheck,
  Info,
  Target,
  Search,
  SlidersHorizontal,
} from "lucide-react";
import { metrics, pageHead, statuses } from "@/lib/jobs";
import { useJobs } from "@/components/job-provider";
import { JobCard } from "@/components/job-card";
export const Route = createFileRoute("/")({
  head: () => pageHead("Dashboard"),
  component: Dashboard,
});
function Dashboard() {
  const { state, listings, feed } = useJobs();
  const m = metrics(state, listings);
  const stats = [
    {
      label: "Total jobs",
      value: m.total,
      icon: BriefcaseBusiness,
      note: "In your radar",
      tone: "violet",
      to: "/find-jobs",
    },
    {
      label: "New jobs",
      value: m.new,
      icon: Sparkles,
      note: "Ready to explore",
      tone: "blue",
      to: "/find-jobs",
    },
    {
      label: "Saved jobs",
      value: m.saved,
      icon: Bookmark,
      note: "Your shortlist",
      tone: "amber",
      to: "/saved-jobs",
    },
    {
      label: "Applications",
      value: m.applied,
      icon: Send,
      note: "Submitted so far",
      tone: "violet",
      to: "/applications",
    },
    {
      label: "Remote jobs",
      value: m.remote,
      icon: Laptop,
      note: "Work from anywhere in the UK",
      tone: "teal",
      to: "/find-jobs",
    },
  ] as const;
  return (
    <>
      <div className="page-heading">
        <div>
          <div className="eyebrow">YOUR NEXT CHAPTER STARTS HERE</div>
          <h1>
            Your job search, at a glance<span className="heading-dot">.</span>
          </h1>
          <p>A clearer view of your next opportunity in quality assurance.</p>
        </div>
        <Link to="/find-jobs" className="primary-button">
          <Search size={17} />
          Find jobs <ArrowUpRight size={16} />
        </Link>
      </div>
      <div className="demo-notice">
        <Info size={18} />
        <div>
          {feed.status === "live" ? (
            <>
              <strong>Live UK QA vacancies.</strong> Discovered through {feed.source}; check the
              original listing before applying.
            </>
          ) : (
            <>
              <strong>A preview of what’s possible.</strong> You’re exploring demonstration jobs,
              not live vacancies.
            </>
          )}
        </div>
        <span className="notice-label">{feed.status === "live" ? "LIVE FEED" : "DEMO DATA"}</span>
      </div>
      <section aria-label="Job search statistics" className="stats-grid">
        {stats.map((s) => (
          <Link
            to={s.to}
            search={
              s.label === "Remote jobs"
                ? { arrangement: "Remote" }
                : s.label === "New jobs"
                  ? { status: "New" }
                  : {}
            }
            key={s.label}
            className="stat-card"
          >
            <div className="stat-top">
              <span>{s.label}</span>
              <span className={`stat-icon tone-${s.tone}`}>
                <s.icon size={18} />
              </span>
            </div>
            <div className="stat-number">
              {s.value.toString().padStart(2, "0")}
              <ArrowUpRight size={16} />
            </div>
            <div className="stat-note">{s.note}</div>
          </Link>
        ))}
      </section>
      <div className="dashboard-grid">
        <section>
          <div className="section-heading">
            <div>
              <h2>
                On your radar <span className="count-chip">{listings.length}</span>
              </h2>
              <p>Promising matches for your next move.</p>
            </div>
            <Link to="/find-jobs" className="text-link">
              View all jobs <ArrowRight size={15} />
            </Link>
          </div>
          <div className="list-caption">
            <span>
              <span className="small-live-dot" />
              Prioritising UK remote & Scotland
            </span>
            <span>Sorted by relevance</span>
          </div>
          <div className="job-list">
            {listings.slice(0, 4).map((j) => (
              <JobCard job={j} key={j.id} />
            ))}
          </div>
          <Link className="browse-more" to="/find-jobs">
            Explore all {listings.length} {listings.length === 1 ? "opportunity" : "opportunities"}{" "}
            <ArrowRight size={16} />
          </Link>
        </section>
        <aside className="dashboard-aside">
          <section className="panel pipeline-panel">
            <div className="panel-title">
              <h2>Your application journey</h2>
              <span className="soft-icon">
                <Send size={17} />
              </span>
            </div>
            <p>Small steps. Real progress.</p>
            <div className="pipeline-summary">
              <strong>{m.applied.toString().padStart(2, "0")}</strong>
              <span>applications submitted</span>
            </div>
            <div className="pipeline-bar">
              {statuses.map((s) => (
                <span
                  key={s}
                  className={`pipeline-segment status-${s.toLowerCase()}`}
                  style={{
                    flex: Math.max(0.5, listings.filter((j) => (state[j.id]?.status ?? "New") === s).length),
                  }}
                />
              ))}
            </div>
            <div className="pipeline-rows">
              {statuses.map((s) => (
                <Link
                  key={s}
                  to={s === "New" ? "/find-jobs" : "/applications"}
                  search={{ status: s }}
                >
                  <span className={`status-dot status-${s.toLowerCase()}`} />
                  <span>{s === "New" ? "To explore" : s}</span>
                  <strong>{listings.filter((j) => (state[j.id]?.status ?? "New") === s).length}</strong>
                </Link>
              ))}
            </div>
            <Link className="panel-footer-link" to="/applications">
              Manage applications <ArrowRight size={15} />
            </Link>
          </section>
          <section className="panel focus-panel">
            <div className="panel-title">
              <h2>Your search focus</h2>
              <Target size={18} />
            </div>
            <p>The opportunities that matter to you.</p>
            <div className="focus-row">
              <span className="focus-icon">
                <BriefcaseBusiness size={17} />
              </span>
              <div>
                <span>Specialism</span>
                <strong>Software testing & QA</strong>
              </div>
              <CircleCheck size={16} />
            </div>
            <div className="focus-row">
              <span className="focus-icon">
                <MapPin size={17} />
              </span>
              <div>
                <span>Location</span>
                <strong>United Kingdom · Scotland</strong>
              </div>
            </div>
            <div className="focus-row">
              <span className="focus-icon">
                <Laptop size={17} />
              </span>
              <div>
                <span>Working style</span>
                <strong>Remote & hybrid first</strong>
              </div>
            </div>
            <Link to="/find-jobs" className="panel-footer-link">
              <SlidersHorizontal size={14} />
              Refine your search <ArrowRight size={15} />
            </Link>
          </section>
          <section className="tip-panel">
            <span className="tip-eyebrow">
              <Sparkles size={15} /> A LITTLE SEARCH WISDOM
            </span>
            <h3>Your next role doesn’t have to tick every box.</h3>
            <p>
              Save the jobs that spark your interest. A good match is a starting point, not a
              checklist.
            </p>
            <Link to="/saved-jobs">
              Build your shortlist <ArrowUpRight size={15} />
            </Link>
          </section>
        </aside>
      </div>
    </>
  );
}
