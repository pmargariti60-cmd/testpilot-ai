import { createFileRoute } from "@tanstack/react-router";
import { BarChart3 } from "lucide-react";

import { EmptyState } from "@/components/empty-state";

export const Route = createFileRoute("/analytics")({
  head: () => ({
    meta: [
      { title: "Analytics — TestPilot AI" },
      { name: "description", content: "QA trends and pass-rate analytics in TestPilot AI." },
      { property: "og:title", content: "Analytics — TestPilot AI" },
      { property: "og:description", content: "QA trends and pass-rate analytics in TestPilot AI." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: AnalyticsPage,
});

function AnalyticsPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-foreground">Analytics</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Pass rates, defect trends, and test coverage across projects.
        </p>
      </div>
      <EmptyState
        icon={BarChart3}
        title="No analytics data yet"
        description="Trends and quality metrics will populate here as your team runs tests."
      />
    </div>
  );
}