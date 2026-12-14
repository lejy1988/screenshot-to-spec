import { createFileRoute } from "@tanstack/react-router";
import { JobListing, validateJobSearch } from "@/components/job-listing";
import { pageHead } from "@/lib/jobs";
export const Route = createFileRoute("/saved-jobs")({
  validateSearch: validateJobSearch,
  head: () => pageHead("Saved Jobs"),
  component: () => <JobListing mode="saved" />,
});
