import { createFileRoute } from "@tanstack/react-router";
import { Settings } from "lucide-react";

import { EmptyState } from "@/components/empty-state";
import { getApiBaseUrl } from "@/lib/api";

export const Route = createFileRoute("/settings")({
  head: () => ({
    meta: [
      { title: "Settings — TestPilot AI" },
      { name: "description", content: "Workspace and backend connection settings for TestPilot AI." },
      { property: "og:title", content: "Settings — TestPilot AI" },
      {
        property: "og:description",
        content: "Workspace and backend connection settings for TestPilot AI.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: SettingsPage,
});

function SettingsPage() {
  const apiUrl = getApiBaseUrl();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-foreground">Settings</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Workspace configuration and FastAPI backend connection.
        </p>
      </div>
      <EmptyState
        icon={Settings}
        title="Backend configuration"
        description={
          apiUrl
            ? `Connected to ${apiUrl} via VITE_API_BASE_URL.`
            : "Set VITE_API_BASE_URL in your environment to connect TestPilot AI to your Python FastAPI backend."
        }
      />
    </div>
  );
}