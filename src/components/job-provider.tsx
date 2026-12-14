import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { initialState, parseState, type SavedState, type JobState } from "@/lib/jobs";
const KEY = "qa-jobs-radar-v1";
const JobContext = createContext<{
  state: SavedState;
  ready: boolean;
  error: string;
  update: (id: string, patch: Partial<JobState>) => void;
  reset: () => void;
} | null>(null);
export function JobProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState(initialState);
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
      value={{ state, ready, error, update, reset: () => setState(initialState()) }}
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
