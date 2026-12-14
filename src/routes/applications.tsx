import { createFileRoute } from "@tanstack/react-router";
import { JobListing, validateJobSearch } from "@/components/job-listing";
import { pageHead } from "@/lib/jobs";
export const Route = createFileRoute("/applications")({
  validateSearch: validateJobSearch,
  head: () => pageHead("Applications"),
  component: () => <JobListing mode="applications" />,
});
