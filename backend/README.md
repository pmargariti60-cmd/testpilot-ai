# TestPilot API

This local FastAPI service backs the project's dashboard and project management UI.

## Start the database

From this directory, run:

```powershell
docker compose up -d db
docker compose ps
```

Wait for the `db` service to report as healthy.

## Start the API

```powershell
.\.venv\Scripts\python.exe -m uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
```

The API creates the initial `projects` table on startup. Visit `http://127.0.0.1:8000/docs` for the interactive API docs or `http://127.0.0.1:8000/health` to check the API and database connection.

The repository root also needs a `.env.local` file containing:

```dotenv
VITE_API_BASE_URL=http://127.0.0.1:8000
```

Restart the frontend dev server after changing this value.

## Project endpoints

- `GET /api/projects?search=...`
- `POST /api/projects`
- `PUT /api/projects/{project_id}`
- `DELETE /api/projects/{project_id}`
- `GET /api/dashboard`

## Test-case endpoints

- `GET /api/projects/{project_id}/test-cases`
- `POST /api/projects/{project_id}/test-cases`
- `PUT /api/projects/{project_id}/test-cases/{test_case_id}`
- `DELETE /api/projects/{project_id}/test-cases/{test_case_id}`

## Test-run endpoints

- `POST /api/projects/{project_id}/test-runs` starts a run and snapshots the project's current test cases as pending results.
- `GET /api/projects/{project_id}/test-runs` lists run summaries.
- `GET /api/projects/{project_id}/test-runs/{run_id}` returns one run and its case results.
- `PATCH /api/projects/{project_id}/test-runs/{run_id}/results/{result_id}` records a result with `passed`, `failed`, or `skipped` status and optional notes.

A run is marked `passed` or `failed` after every case result has left `pending`. This first slice records run history; it doesn't execute browser automation.

Example body for `POST /api/projects/{project_id}/test-cases`:

```json
{
  "title": "User can sign in",
  "steps": ["Open the sign-in page", "Enter valid credentials", "Submit the form"],
  "expected_result": "The user reaches the dashboard.",
  "priority": "high"
}
```

The API currently has no authentication. Keep it bound to `127.0.0.1` and don't expose it publicly.

## Hosting preparation

The `Dockerfile` builds the API for a container host. Configure these environment variables on the host:

- `DATABASE_URL`: the host's PostgreSQL connection string.
- `CORS_ORIGINS`: comma-separated exact frontend origins, including the Lovable preview and published app origins.

The deployment platform must provide a public HTTPS URL for the API. Add that URL as `VITE_API_BASE_URL` in Lovable's environment settings, then rebuild the preview. Do not put `DATABASE_URL` or database credentials in a `VITE_*` variable; Vite exposes those values to browser code.
