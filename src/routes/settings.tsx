import { createFileRoute } from "@tanstack/react-router";
import { HardDrive, ShieldCheck, RotateCcw, Info, Check, AlertTriangle } from "lucide-react";
import { useState } from "react";
import { pageHead } from "@/lib/jobs";
import { useJobs } from "@/components/job-provider";
export const Route = createFileRoute("/settings")({
  head: () => pageHead("Settings"),
  component: Settings,
});
function Settings() {
  const { reset, error, feed } = useJobs();
  const [confirm, setConfirm] = useState(false);
  const [done, setDone] = useState(false);
  return (
    <>
      <div className="page-heading">
        <div>
          <div className="eyebrow">A WORKSPACE THAT WORKS FOR YOU</div>
          <h1>
            Your workspace settings<span className="heading-dot">.</span>
          </h1>
          <p>A simple, private space for your job search.</p>
        </div>
      </div>
      <div className="settings-grid">
        <section className="panel settings-panel">
          <div className="settings-heading">
            <span className="stat-icon tone-violet">
              <HardDrive size={20} />
            </span>
            <div>
              <h2>Local storage</h2>
              <p>Your data stays right here.</p>
            </div>
          </div>
          <p>
            Saved jobs, application statuses, and personal notes are automatically stored in this
            browser on this device.
          </p>
          <div className="settings-status">
            <Check size={16} />
            {error ? "Local saving unavailable" : "Automatic local saving is enabled"}
          </div>
          <p className="muted-text">
            Your workspace won’t sync between browsers or devices. Clearing your browser’s site data
            will also clear your changes.
          </p>
        </section>
        <section className="panel settings-panel">
          <div className="settings-heading">
            <span className="stat-icon tone-teal">
              <ShieldCheck size={20} />
            </span>
            <div>
              <h2>Free job discovery</h2>
              <p>Arbeitnow UK · no API key.</p>
            </div>
          </div>
          <p>
            Public vacancies come from Arbeitnow UK. The included GitHub Actions workflow is
            scheduled every two hours; no database, account, or paid service is needed.
          </p>
          <div className="detail-demo">
            <Info size={16} />
            Live listings link to the original vacancy on{" "}
            <a href="https://www.arbeitnow.co.uk/" target="_blank" rel="noopener noreferrer">
              Arbeitnow UK
            </a>
            . Clearly marked demo jobs are used only if the feed cannot load.
          </div>
          {feed.status === "live" && (
            <p className="muted-text">
              Feed generated {new Date(feed.generatedAt).toLocaleString("en-GB")}.
            </p>
          )}
        </section>
        <section className="panel settings-panel reset-panel">
          <div className="settings-heading">
            <span className="stat-icon tone-amber">
              <RotateCcw size={20} />
            </span>
            <div>
              <h2>Reset workspace</h2>
              <p>Make a fresh start.</p>
            </div>
          </div>
          <p>
            {feed.status === "live"
              ? "Clear your saved jobs, personal notes, and tracking changes. Every live vacancy will return to New."
              : "Restore the original demo favourites and statuses. All of your personal notes and tracking changes will be removed from this browser."}
          </p>
          {confirm ? (
            <div className="reset-confirm">
              <p>
                <AlertTriangle size={16} /> Reset your workspace? This cannot be undone.
              </p>
              <div className="dialog-actions">
                <button className="secondary-button" onClick={() => setConfirm(false)}>
                  Cancel
                </button>
                <button
                  className="danger-button"
                  onClick={() => {
                    reset();
                    setConfirm(false);
                    setDone(true);
                  }}
                >
                  Confirm reset
                </button>
              </div>
            </div>
          ) : (
            <button
              className="secondary-button"
              onClick={() => {
                setConfirm(true);
                setDone(false);
              }}
            >
              <RotateCcw size={15} />
              Reset workspace
            </button>
          )}
          {done && (
            <p role="status" className="settings-status">
              <Check size={16} />
              {feed.status === "live"
                ? "Your live-job workspace has been reset."
                : "Your demo workspace has been restored."}
            </p>
          )}
        </section>
      </div>
    </>
  );
}
