import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import {
  initialState,
  jobs as demoJobs,
  parseJobFeed,
  parseState,
  type Job,
  type SavedState,
  type JobState,
} from "@/lib/jobs";

const KEY = "qa-jobs-radar-v1";
const LIVE_FEED_URL =
  "https://raw.githubusercontent.com/lejy1988/screenshot-to-spec/main/public/jobs.json";
type FeedStatus = "loading" | "live" | "fallback";
type Feed = { status: FeedStatus; source: string; generatedAt: string };
const JobContext = createContext<{
  state: SavedState;
  listings: Job[];
  feed: Feed;
  ready: boolean;
  error: string;
  update: (id: string, patch: Partial<JobState>) => void;
  reset: () => void;
} | null>(null);

export function JobProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState(initialState);
  const [listings, setListings] = useState<Job[]>(demoJobs);
  const [feed, setFeed] = useState<Feed>({ status: "loading", source: "", generatedAt: "" });
  const [ready, setReady] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    try {
      setState(parseState(localStorage.getItem(KEY)));
    } catch {
      setError("Browser storage is unavailable. Changes will only last for this visit.");
    }
    setReady(true);
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    async function readFeed(url: string) {
      const response = await fetch(url, {
        cache: "no-cache",
        signal: controller.signal,
      });
      if (!response.ok) throw new Error("Job feed unavailable");
      const parsed = parseJobFeed(await response.json());
      if (!parsed) throw new Error("Invalid job feed");
      return parsed;
    }
    async function loadFeed() {
      try {
        const parsed = await readFeed(LIVE_FEED_URL).catch(() => readFeed("/jobs.json"));
        setListings(parsed.jobs);
        setFeed({ status: "live", source: parsed.source, generatedAt: parsed.generatedAt });
      } catch {
        if (!controller.signal.aborted)
          setFeed({ status: "fallback", source: "", generatedAt: "" });
      }
    }
    void loadFeed();
    return () => controller.abort();
  }, []);

  useEffect(() => {
    if (ready)
      try {
        localStorage.setItem(KEY, JSON.stringify(state));
      } catch {
        setError(
          "Your changes could not be saved on this device. Browser storage may be full or disabled.",
        );
      }
  }, [state, ready]);

  const update = (id: string, patch: Partial<JobState>) =>
    setState((prev) => ({
      ...prev,
      [id]: { ...(prev[id] ?? { saved: false, status: "New", notes: "" }), ...patch },
    }));

  return (
    <JobContext.Provider
      value={{
        state,
        listings,
        feed,
        ready,
        error,
        update,
        reset: () => setState(feed.status === "live" ? {} : initialState()),
      }}
    >
      {children}
    </JobContext.Provider>
  );
}

export function useJobs() {
  const ctx = useContext(JobContext);
  if (!ctx) throw new Error("JobProvider missing");
  return ctx;
}
