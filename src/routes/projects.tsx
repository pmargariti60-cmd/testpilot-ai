import { useMemo, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { FolderKanban, Plus, Search } from "lucide-react";
import { toast } from "sonner";

import { ApiErrorBanner } from "@/components/api-error-banner";
import { EmptyState } from "@/components/empty-state";
import { DeleteProjectDialog } from "@/components/projects/delete-project-dialog";
import { ProjectCard } from "@/components/projects/project-card";
import { ProjectFormDialog } from "@/components/projects/project-form-dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { api, type CreateProjectInput, type Project } from "@/lib/api";

export const Route = createFileRoute("/projects")({
  head: () => ({
    meta: [
      { title: "Projects — TestPilot AI" },
      {
        name: "description",
        content: "Create, search, edit, and manage your QA projects in TestPilot AI.",
      },
      { property: "og:title", content: "Projects — TestPilot AI" },
      {
        property: "og:description",
        content: "Create, search, edit, and manage your QA projects in TestPilot AI.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: ProjectsPage,
});

function ProjectsPage() {
  const queryClient = useQueryClient();
  const [searchQuery, setSearchQuery] = useState("");
  const [formOpen, setFormOpen] = useState(false);
  const [editingProject, setEditingProject] = useState<Project | null>(null);
  const [deletingProject, setDeletingProject] = useState<Project | null>(null);
  const [formError, setFormError] = useState<string | null>(null);

  const { data: projects = [], isLoading, isFetching, error, refetch } = useQuery<Project[]>({
    queryKey: ["projects"],
    queryFn: () => api.projects.list(),
    retry: false,
  });

  const createMutation = useMutation({
    mutationFn: (input: CreateProjectInput) => api.projects.create(input),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["projects"] });
      void queryClient.invalidateQueries({ queryKey: ["dashboard-summary"] });
      setFormOpen(false);
      setFormError(null);
      toast.success("Project created.");
    },
    onError: (err) => {
      setFormError(err instanceof Error ? err.message : "Failed to create project.");
    },
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, input }: { id: string; input: CreateProjectInput }) =>
      api.projects.update(id, input),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["projects"] });
      void queryClient.invalidateQueries({ queryKey: ["dashboard-summary"] });
      setFormOpen(false);
      setEditingProject(null);
      setFormError(null);
      toast.success("Project updated.");
    },
    onError: (err) => {
      setFormError(err instanceof Error ? err.message : "Failed to update project.");
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => api.projects.delete(id),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["projects"] });
      void queryClient.invalidateQueries({ queryKey: ["dashboard-summary"] });
      setDeletingProject(null);
      toast.success("Project deleted.");
    },
    onError: (err) => {
      toast.error(err instanceof Error ? err.message : "Failed to delete project.");
    },
  });

  const filteredProjects = useMemo(() => {
    const term = searchQuery.trim().toLowerCase();
    if (!term) return projects;
    return projects.filter(
      (project) =>
        project.name.toLowerCase().includes(term) ||
        project.description.toLowerCase().includes(term),
    );
  }, [projects, searchQuery]);

  function openCreateDialog() {
    setEditingProject(null);
    setFormError(null);
    setFormOpen(true);
  }

  function openEditDialog(project: Project) {
    setEditingProject(project);
    setFormError(null);
    setFormOpen(true);
  }

  function handleFormSubmit(values: CreateProjectInput) {
    setFormError(null);
    if (editingProject) {
      updateMutation.mutate({ id: editingProject.id, input: values });
    } else {
      createMutation.mutate(values);
    }
  }

  const isSubmitting = createMutation.isPending || updateMutation.isPending;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-foreground">Projects</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Organize your applications, test suites, and QA runs.
          </p>
        </div>
        <Button onClick={openCreateDialog} size="sm" className="self-start sm:self-center">
          <Plus className="mr-1.5 h-4 w-4" />
          New Project
        </Button>
      </div>

      {error && (
        <ApiErrorBanner error={error} onRetry={() => void refetch()} isRetrying={isFetching} />
      )}

      <div className="relative max-w-sm">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          type="search"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Search projects..."
          aria-label="Search projects"
          className="pl-9"
        />
      </div>

      {isLoading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <Skeleton className="h-44 rounded-lg" />
          <Skeleton className="h-44 rounded-lg" />
          <Skeleton className="h-44 rounded-lg" />
        </div>
      ) : projects.length === 0 ? (
        <EmptyState
          icon={FolderKanban}
          title="No projects yet"
          description="Create your first QA project to organize test cases, track test runs, and monitor quality."
          action={
            <Button onClick={openCreateDialog} size="sm">
              <Plus className="mr-1.5 h-4 w-4" />
              Create Project
            </Button>
          }
        />
      ) : filteredProjects.length === 0 ? (
        <EmptyState
          icon={Search}
          title="No matching projects"
          description={`No projects matched "${searchQuery.trim()}". Try a different search term.`}
          action={
            <Button variant="outline" size="sm" onClick={() => setSearchQuery("")}>
              Clear search
            </Button>
          }
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filteredProjects.map((project) => (
            <ProjectCard
              key={project.id}
              project={project}
              onEdit={openEditDialog}
              onDelete={setDeletingProject}
            />
          ))}
        </div>
      )}

      <ProjectFormDialog
        open={formOpen}
        onOpenChange={(nextOpen) => {
          setFormOpen(nextOpen);
          if (!nextOpen) {
            setEditingProject(null);
            setFormError(null);
          }
        }}
        project={editingProject}
        isSubmitting={isSubmitting}
        errorMessage={formError}
        onSubmit={handleFormSubmit}
      />

      <DeleteProjectDialog
        project={deletingProject}
        open={Boolean(deletingProject)}
        onOpenChange={(nextOpen) => {
          if (!nextOpen) setDeletingProject(null);
        }}
        isDeleting={deleteMutation.isPending}
        onConfirm={() => {
          if (deletingProject) deleteMutation.mutate(deletingProject.id);
        }}
      />
    </div>
  );
}