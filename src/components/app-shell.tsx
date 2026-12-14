import { Link, useRouterState } from "@tanstack/react-router";
import {
  Radar,
  LayoutDashboard,
  Search,
  Bookmark,
  BriefcaseBusiness,
  Settings,
  PanelLeftClose,
  PanelLeftOpen,
  ChevronRight,
  ArrowUpRight,
  ShieldCheck,
} from "lucide-react";
import { useState, type ReactNode } from "react";
import { useJobs } from "./job-provider";
import { metrics } from "@/lib/jobs";
const nav = [
  { to: "/", label: "Dashboard", icon: LayoutDashboard },
  { to: "/find-jobs", label: "Find Jobs", icon: Search },
  { to: "/saved-jobs", label: "Saved Jobs", icon: Bookmark },
  { to: "/applications", label: "Applications", icon: BriefcaseBusiness },
  { to: "/settings", label: "Settings", icon: Settings },
] as const;
export function AppShell({ children }: { children: ReactNode }) {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const [collapsed, setCollapsed] = useState(false);
  const [mobile, setMobile] = useState(false);
  const { state, listings, feed, ready, error } = useJobs();
  const count = metrics(state, listings);
  const current = nav.find((n) => n.to === pathname)?.label ?? "Dashboard";
  return (
    <div className={`app-shell ${collapsed ? "is-collapsed" : ""}`}>
      <aside className={`sidebar ${mobile ? "mobile-open" : ""}`}>
        <Link to="/" className="brand" onClick={() => setMobile(false)}>
          <span className="brand-icon">
            <Radar size={25} />
          </span>
          <span className="brand-name">
            QA Jobs
            <span>
              Radar<span className="brand-dot">.</span>
            </span>
          </span>
        </Link>
        <div className="sidebar-label">YOUR WORKSPACE</div>
        <nav aria-label="Main navigation">
          {nav.map((n) => (
            <Link
              key={n.to}
              to={n.to}
              className={`nav-item ${pathname === n.to ? "active" : ""}`}
              title={n.label}
              onClick={() => setMobile(false)}
            >
              <n.icon size={19} />
              <span className="nav-label">{n.label}</span>
              {n.to === "/saved-jobs" && <span className="nav-count">{count.saved}</span>}
            </Link>
          ))}
        </nav>
        <div className="sidebar-bottom">
          <div className="local-info">
            <span className="local-icon">
              <ShieldCheck size={20} />
            </span>
            <strong>Your search. Your space.</strong>
            <p>
              Everything stays on your device.
              <br />
              No accounts. No distractions.
            </p>
            <Link to="/settings">
              About local storage <ArrowUpRight size={13} />
            </Link>
          </div>
          <div className="sidebar-profile">
            <span className="profile-avatar">Y</span>
            <div>
              <strong>Your workspace</strong>
              <span>Personal job search</span>
            </div>
            <span className="online-dot" />
          </div>
          <button
            className="collapse-button"
            onClick={() => setCollapsed(!collapsed)}
            aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          >
            {collapsed ? <PanelLeftOpen size={18} /> : <PanelLeftClose size={18} />}
            <span>Collapse sidebar</span>
          </button>
        </div>
      </aside>
      {mobile && (
        <button
          className="mobile-backdrop"
          aria-label="Close navigation"
          onClick={() => setMobile(false)}
        />
      )}
      <div className="main-column">
        <header className="topbar">
          <div className="breadcrumb">
            <button
              className="mobile-menu icon-button"
              aria-label="Open navigation"
              onClick={() => setMobile(true)}
            >
              <PanelLeftOpen size={20} />
            </button>
            <span>Workspace</span>
            <ChevronRight size={14} />
            <strong>{current}</strong>
          </div>
          <div className="topbar-right">
            <span className="demo-pill">
              <span />
              {feed.status === "live"
                ? "Live job feed"
                : feed.status === "loading"
                  ? "Checking job feed"
                  : "Demo workspace"}
            </span>
            <span className="top-avatar">Y</span>
          </div>
        </header>
        <main className="workspace">
          {error && (
            <div role="alert" className="storage-error">
              {error}
            </div>
          )}
          <div data-testid={ready ? "workspace-ready" : "workspace-loading"}>{children}</div>
        </main>
        <footer className="main-footer">
          <span>
            QA Jobs Radar <span>·</span> A little more clarity in your job search.
          </span>
          <span>Made for your next chapter.</span>
        </footer>
      </div>
    </div>
  );
}
