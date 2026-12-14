import { createFileRoute } from "@tanstack/react-router";
import { JobListing, validateJobSearch } from "@/components/job-listing";
import { pageHead } from "@/lib/jobs";
export const Route = createFileRoute("/find-jobs")({
  validateSearch: validateJobSearch,
  head: () => pageHead("Find Jobs"),
  component: () => <JobListing mode="find" />,
});
