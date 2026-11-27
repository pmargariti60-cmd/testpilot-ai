import { createFileRoute } from "@tanstack/react-router";
import { CheckSquare } from "lucide-react";

import { EmptyState } from "@/components/empty-state";

export const Route = createFileRoute("/test-cases")({
  head: () => ({
    meta: [
      { title: "Test Cases — TestPilot AI" },
      { name: "description", content: "Manage and author test cases in TestPilot AI." },
      { property: "og:title", content: "Test Cases — TestPilot AI" },
      { property: "og:description", content: "Manage and author test cases in TestPilot AI." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: TestCasesPage,
});

function TestCasesPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-foreground">Test Cases</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Create and organize structured test cases for your projects.
        </p>
      </div>
      <EmptyState
        icon={CheckSquare}
        title="No test cases yet"
        description="Test case management will connect to your FastAPI backend once projects are set up."
      />
    </div>
  );
}