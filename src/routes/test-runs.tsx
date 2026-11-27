import { createFileRoute } from "@tanstack/react-router";
import { PlayCircle } from "lucide-react";

import { EmptyState } from "@/components/empty-state";

export const Route = createFileRoute("/test-runs")({
  head: () => ({
    meta: [
      { title: "Test Runs — TestPilot AI" },
      { name: "description", content: "Track test execution runs and results in TestPilot AI." },
      { property: "og:title", content: "Test Runs — TestPilot AI" },
      {
        property: "og:description",
        content: "Track test execution runs and results in TestPilot AI.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: TestRunsPage,
});

function TestRunsPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-foreground">Test Runs</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Execute test suites and review pass/fail history.
        </p>
      </div>
      <EmptyState
        icon={PlayCircle}
        title="No test runs yet"
        description="Test run history and execution summaries will appear here once runs are triggered."
      />
    </div>
  );
}