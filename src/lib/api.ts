export interface Project {
  id: string;
  name: string;
  description: string;
  created_at: string;
  updated_at?: string;
}

export interface CreateProjectInput {
  name: string;
  description: string;
}

export interface UpdateProjectInput {
  name: string;
  description: string;
}

export interface DashboardMetrics {
  total_projects: number;
  total_test_cases: number;
  tests_passed: number;
  tests_failed: number;
}

export interface TestActivity {
  id: string;
  test_case_name: string;
  project_name: string;
  status: "passed" | "failed" | "running";
  executed_at: string;
}

export interface DashboardSummary {
  metrics: DashboardMetrics;
  recent_projects: Project[];
  recent_activity: TestActivity[];
}

export type ApiErrorCode = "NOT_CONFIGURED" | "NETWORK" | "HTTP";

export class ApiError extends Error {
  readonly status: number;
  readonly code: ApiErrorCode;

  constructor(message: string, status: number, code: ApiErrorCode) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.code = code;
  }
}

export function getApiBaseUrl(): string {
  const raw = import.meta.env["VITE_API_BASE_URL"] as string | undefined;
  return raw ? raw.trim().replace(/\/+$/, "") : "";
}

export function isApiConfigured(): boolean {
  return getApiBaseUrl().length > 0;
}

async function parseErrorMessage(response: Response): Promise<string> {
  try {
    const body = (await response.json()) as { detail?: unknown; message?: unknown };
    if (typeof body.detail === "string" && body.detail.trim()) return body.detail;
    if (typeof body.message === "string" && body.message.trim()) return body.message;
  } catch {
    // Non-JSON error body
  }
  return `Request failed with status ${response.status}`;
}

async function apiRequest<T>(path: string, init?: RequestInit): Promise<T> {
  const baseUrl = getApiBaseUrl();
  if (!baseUrl) {
    throw new ApiError(
      "Backend API URL is not configured. Set VITE_API_BASE_URL to connect your FastAPI server.",
      0,
      "NOT_CONFIGURED",
    );
  }

  const headers = new Headers(init?.headers);
  if (!headers.has("Accept")) headers.set("Accept", "application/json");
  if (init?.body && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }

  let response: Response;
  try {
    response = await fetch(`${baseUrl}${path}`, { ...init, headers });
  } catch {
    throw new ApiError(
      "Unable to reach the backend server. Check that your FastAPI service is running and CORS is enabled.",
      0,
      "NETWORK",
    );
  }

  if (!response.ok) {
    const message = await parseErrorMessage(response);
    throw new ApiError(message, response.status, "HTTP");
  }

  if (response.status === 204) {
    return undefined as T;
  }

  return (await response.json()) as T;
}

export const api = {
  dashboard: {
    getSummary: () => apiRequest<DashboardSummary>("/api/dashboard"),
  },
  projects: {
    list: (search?: string) => {
      const query = search?.trim()
        ? `?search=${encodeURIComponent(search.trim())}`
        : "";
      return apiRequest<Project[]>(`/api/projects${query}`);
    },
    create: (input: CreateProjectInput) =>
      apiRequest<Project>("/api/projects", {
        method: "POST",
        body: JSON.stringify(input),
      }),
    update: (id: string, input: UpdateProjectInput) =>
      apiRequest<Project>(`/api/projects/${encodeURIComponent(id)}`, {
        method: "PUT",
        body: JSON.stringify(input),
      }),
    delete: (id: string) =>
      apiRequest<void>(`/api/projects/${encodeURIComponent(id)}`, {
        method: "DELETE",
      }),
  },
};