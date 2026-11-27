import { createFileRoute } from "@tanstack/react-router";
import { Bug } from "lucide-react";

import { EmptyState } from "@/components/empty-state";

export const Route = createFileRoute("/bug-reports")({
  head: () => ({
    meta: [
      { title: "Bug Reports — TestPilot AI" },
      { name: "description", content: "Track defects and bug reports in TestPilot AI." },
      { property: "og:title", content: "Bug Reports — TestPilot AI" },
      { property: "og:description", content: "Track defects and bug reports in TestPilot AI." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: BugReportsPage,
});

function BugReportsPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-foreground">Bug Reports</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Triage and resolve defects reported from failed test runs.
        </p>
      </div>
      <EmptyState
        icon={Bug}
        title="No bug reports"
        description="Defects logged from failed tests will appear here for your team to review."
      />
    </div>
  );
}