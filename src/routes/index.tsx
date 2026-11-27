import { createFileRoute } from "@tanstack/react-router";
import { Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import {
  Activity,
  ArrowRight,
  CheckCircle2,
  CheckSquare,
  FolderKanban,
  Plus,
  XCircle,
} from "lucide-react";

import { ApiErrorBanner } from "@/components/api-error-banner";
import { EmptyState } from "@/components/empty-state";
import { formatProjectDate } from "@/components/projects/project-card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { api, type DashboardSummary, type TestActivity } from "@/lib/api";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Dashboard — TestPilot AI" },
      {
        name: "description",
        content: "Monitor QA metrics, recent projects, and test execution activity in TestPilot AI.",
      },
      { property: "og:title", content: "Dashboard — TestPilot AI" },
      {
        property: "og:description",
        content: "Monitor QA metrics, recent projects, and test execution activity in TestPilot AI.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: DashboardPage,
});

function ActivityStatusBadge({ status }: { status: TestActivity["status"] }) {
  if (status === "passed") {
    return (
      <Badge className="border-transparent bg-status-pass-muted text-status-pass hover:bg-status-pass-muted">
        Passed
      </Badge>
    );
  }
  if (status === "failed") {
    return (
      <Badge className="border-transparent bg-status-fail-muted text-status-fail hover:bg-status-fail-muted">
        Failed
      </Badge>
    );
  }
  return (
    <Badge variant="secondary" className="text-muted-foreground">
      Running
    </Badge>
  );
}

function DashboardPage() {
  const { data, isLoading, isFetching, error, refetch } = useQuery<DashboardSummary>({
    queryKey: ["dashboard-summary"],
    queryFn: () => api.dashboard.getSummary(),
    retry: false,
  });

  const metrics = data?.metrics ?? {
    total_projects: 0,
    total_test_cases: 0,
    tests_passed: 0,
    tests_failed: 0,
  };
  const recentProjects = data?.recent_projects ?? [];
  const recentActivity = data?.recent_activity ?? [];

  const metricCards = [
    {
      label: "Total Projects",
      value: metrics.total_projects,
      icon: FolderKanban,
      tone: "text-foreground",
    },
    {
      label: "Total Test Cases",
      value: metrics.total_test_cases,
      icon: CheckSquare,
      tone: "text-foreground",
    },
    {
      label: "Tests Passed",
      value: metrics.tests_passed,
      icon: CheckCircle2,
      tone: "text-status-pass",
    },
    {
      label: "Tests Failed",
      value: metrics.tests_failed,
      icon: XCircle,
      tone: "text-status-fail",
    },
  ];

  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-foreground">
            Welcome to TestPilot AI
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Overview of your QA projects, test suites, and recent execution results.
          </p>
        </div>
        <Button asChild size="sm" className="self-start sm:self-center">
          <Link to="/projects">
            <Plus className="mr-1.5 h-4 w-4" />
            Manage Projects
          </Link>
        </Button>
      </div>

      {error && (
        <ApiErrorBanner error={error} onRetry={() => void refetch()} isRetrying={isFetching} />
      )}

      <section aria-label="Key metrics" className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {metricCards.map((item) => (
          <Card key={item.label} className="border-border bg-card shadow-none">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
                {item.label}
              </CardTitle>
              <item.icon className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              {isLoading ? (
                <Skeleton className="h-8 w-16" />
              ) : (
                <p className={`font-mono text-2xl font-semibold tabular-nums ${item.tone}`}>
                  {item.value.toLocaleString()}
                </p>
              )}
            </CardContent>
          </Card>
        ))}
      </section>

      <div className="grid gap-6 lg:grid-cols-2">
        <section aria-label="Recent projects" className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-foreground">Recent Projects</h2>
            <Link
              to="/projects"
              className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline"
            >
              View all
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          {isLoading ? (
            <div className="space-y-3">
              <Skeleton className="h-20 w-full rounded-lg" />
              <Skeleton className="h-20 w-full rounded-lg" />
            </div>
          ) : recentProjects.length === 0 ? (
            <EmptyState
              icon={FolderKanban}
              title="No projects yet"
              description="Create your first project to start organizing test cases and tracking QA runs."
              action={
                <Button asChild size="sm" variant="outline">
                  <Link to="/projects">Create a project</Link>
                </Button>
              }
            />
          ) : (
            <div className="divide-y divide-border rounded-lg border border-border bg-card">
              {recentProjects.map((project) => (
                <div
                  key={project.id}
                  className="flex items-start justify-between gap-4 px-4 py-3.5"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-foreground">{project.name}</p>
                    <p className="mt-0.5 truncate text-xs text-muted-foreground">
                      {project.description.trim() || "No description provided."}
                    </p>
                  </div>
                  <span className="shrink-0 font-mono text-xs text-muted-foreground">
                    {formatProjectDate(project.created_at)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>

        <section aria-label="Recent test activity" className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-foreground">Recent Test Activity</h2>
          </div>

          {isLoading ? (
            <div className="space-y-3">
              <Skeleton className="h-20 w-full rounded-lg" />
              <Skeleton className="h-20 w-full rounded-lg" />
            </div>
          ) : recentActivity.length === 0 ? (
            <EmptyState
              icon={Activity}
              title="No test activity yet"
              description="Once test cases are created and executed, recent pass and fail results will appear here."
            />
          ) : (
            <div className="divide-y divide-border rounded-lg border border-border bg-card">
              {recentActivity.map((item) => (
                <div key={item.id} className="flex items-center justify-between gap-4 px-4 py-3.5">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-foreground">
                      {item.test_case_name}
                    </p>
                    <p className="mt-0.5 truncate text-xs text-muted-foreground">
                      {item.project_name} · {formatProjectDate(item.executed_at)}
                    </p>
                  </div>
                  <ActivityStatusBadge status={item.status} />
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
