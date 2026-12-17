import {
  Bookmark,
  MapPin,
  BriefcaseBusiness,
  ArrowUpRight,
  CalendarDays,
  X,
  ExternalLink,
  StickyNote,
} from "lucide-react";
import { useState } from "react";
import { statuses, salaryLabel, jobSource, type Job } from "@/lib/jobs";
import { useJobs } from "./job-provider";
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog";
export function JobCard({ job }: { job: Job }) {
  const { state, update, ready, feed } = useJobs();
  const item = state[job.id] ?? { saved: false, status: "New", notes: "" };
  const [open, setOpen] = useState(false);
  const source = jobSource(job);
  return (
    <>
      <article className="job-card" aria-label={`${job.title} at ${job.employer}`}>
        <div className="job-card-top">
          <span className={`company-icon tone-${job.tone}`}>{job.initials}</span>
          <div className="job-identity">
            <button className="job-title" onClick={() => setOpen(true)}>
              {job.title}
            </button>
            <div className="employer">{job.employer}</div>
          </div>
          <span className="match-badge">
            <span />
            {job.score}% relevance
          </span>
          <button
            disabled={!ready}
            className={`save-button ${item.saved ? "is-saved" : ""}`}
            aria-label={`${item.saved ? "Unsave" : "Save"} ${job.title} at ${job.employer}`}
            onClick={() => update(job.id, { saved: !item.saved })}
          >
            <Bookmark size={19} fill={item.saved ? "currentColor" : "none"} />
          </button>
        </div>
        <div className="job-meta">
          <span>
            <MapPin size={14} />
            {job.location}
          </span>
          <span>
            <BriefcaseBusiness size={14} />
            {job.arrangement}
          </span>
          <span className="job-salary">
            {salaryLabel(job)}
            <small>{job.salary !== null ? " / year" : ""}</small>
          </span>
        </div>
        {feed.status === "live" && <p className="muted-text">Source: {source}</p>}
        <p className="job-description">{job.description}</p>
        <div className="skill-tags">
          {job.skills.map((s) => (
            <span key={s}>{s}</span>
          ))}
        </div>
        <div className="job-card-bottom">
          <div>
            <span className={`status-badge status-${item.status.toLowerCase()}`}>
              <span />
              {item.status}
            </span>
            <span className="discovered">
              Discovered{" "}
              {new Date(job.discovered + "T12:00:00").toLocaleDateString("en-GB", {
                day: "numeric",
                month: "short",
              })}
            </span>
            {item.notes && <StickyNote size={14} aria-label="Has personal notes" />}
          </div>
          <button className="details-button" onClick={() => setOpen(true)}>
            View details <ArrowUpRight size={15} />
          </button>
        </div>
      </article>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="job-dialog">
          <DialogTitle>{job.title}</DialogTitle>
          <DialogDescription>
            {job.employer} · {job.location}
          </DialogDescription>
          <div className="detail-demo">
            {feed.status === "live"
              ? `Live vacancy · Source: ${source}.`
              : "Demonstration listing — not a real vacancy."}
          </div>
          <div className="detail-facts">
            <span>{salaryLabel(job)}</span>
            <span>{job.arrangement}</span>
            <span>{job.level}</span>
            <span>{job.score}% relevance</span>
          </div>
          <p>{job.description}</p>
          <div className="skill-tags">
            {job.skills.map((s) => (
              <span key={s}>{s}</span>
            ))}
          </div>
          <p className="detail-date">
            <CalendarDays size={15} /> Discovered {job.discovered}
          </p>
          <label className="field-label" htmlFor={`status-${job.id}`}>
            Application status
          </label>
          <select
            id={`status-${job.id}`}
            value={item.status}
            onChange={(e) => update(job.id, { status: e.target.value as typeof item.status })}
          >
            {statuses.map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
          <label className="field-label" htmlFor={`notes-${job.id}`}>
            Personal notes <span>Saved automatically on this device</span>
          </label>
          <textarea
            id={`notes-${job.id}`}
            rows={4}
            placeholder="Your thoughts, next steps, or interview notes…"
            value={item.notes}
            onChange={(e) => update(job.id, { notes: e.target.value })}
          />
          <div className="dialog-actions">
            <button
              className="secondary-button"
              onClick={() => update(job.id, { saved: !item.saved })}
            >
              <Bookmark size={16} />
              {item.saved ? "Remove from saved" : "Save job"}
            </button>
            <a
              className="primary-button"
              href={job.applicationUrl}
              target="_blank"
              rel="noopener noreferrer"
            >
              {feed.status === "live" ? "View original vacancy" : "Demo application link"}{" "}
              <ExternalLink size={15} />
            </a>
          </div>
          <p className="demo-link-note">
            {feed.status === "live"
              ? "Opens the original vacancy on its job board or employer careers page in a new tab."
              : "Opens example.com only. No real application can be submitted."}
          </p>
        </DialogContent>
      </Dialog>
    </>
  );
}
