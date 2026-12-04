from contextlib import asynccontextmanager
import os
from uuid import UUID, uuid4

import psycopg
from fastapi import FastAPI, HTTPException, Query, Response, status
from fastapi.middleware.cors import CORSMiddleware
from psycopg.types.json import Jsonb

from app.database import get_connection, initialize_database
from app.schemas import (
    DashboardMetrics,
    DashboardSummary,
    Project,
    ProjectInput,
    TestCase,
    TestCaseInput,
    TestRunDetail,
    TestRunResultUpdate,
    TestRunSummary,
)


@asynccontextmanager
async def lifespan(_: FastAPI):
    initialize_database()
    yield


app = FastAPI(title="TestPilot API", lifespan=lifespan)

cors_origins = [
    origin.strip()
    for origin in os.getenv(
        "CORS_ORIGINS",
        "http://localhost:5173,http://127.0.0.1:5173",
    ).split(",")
    if origin.strip()
]

app.add_middleware(
    CORSMiddleware,
    allow_origins=cors_origins,
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/health")
def health() -> dict[str, str]:
    try:
        with get_connection() as connection:
            connection.execute("SELECT 1").fetchone()
    except (psycopg.Error, RuntimeError) as exc:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Database connection failed",
        ) from exc

    return {"api": "ok", "database": "ok"}


@app.get("/api/projects", response_model=list[Project])
def list_projects(
    search: str | None = Query(default=None, max_length=200),
) -> list[Project]:
    with get_connection() as connection:
        if search and search.strip():
            pattern = f"%{search.strip()}%"
            rows = connection.execute(
                """
                SELECT id, name, description, created_at, updated_at
                FROM projects
                WHERE name ILIKE %s OR description ILIKE %s
                ORDER BY created_at DESC, id
                """,
                (pattern, pattern),
            ).fetchall()
        else:
            rows = connection.execute(
                """
                SELECT id, name, description, created_at, updated_at
                FROM projects
                ORDER BY created_at DESC, id
                """
            ).fetchall()

    return [Project.model_validate(row) for row in rows]


@app.post(
    "/api/projects",
    response_model=Project,
    status_code=status.HTTP_201_CREATED,
)
def create_project(project: ProjectInput) -> Project:
    with get_connection() as connection:
        row = connection.execute(
            """
            INSERT INTO projects (id, name, description)
            VALUES (%s, %s, %s)
            RETURNING id, name, description, created_at, updated_at
            """,
            (uuid4(), project.name, project.description),
        ).fetchone()

    return Project.model_validate(row)


@app.put("/api/projects/{project_id}", response_model=Project)
def update_project(project_id: UUID, project: ProjectInput) -> Project:
    with get_connection() as connection:
        row = connection.execute(
            """
            UPDATE projects
            SET name = %s,
                description = %s,
                updated_at = CURRENT_TIMESTAMP
            WHERE id = %s
            RETURNING id, name, description, created_at, updated_at
            """,
            (project.name, project.description, project_id),
        ).fetchone()

    if row is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Project not found")

    return Project.model_validate(row)


@app.delete("/api/projects/{project_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_project(project_id: UUID) -> Response:
    with get_connection() as connection:
        row = connection.execute(
            "DELETE FROM projects WHERE id = %s RETURNING id",
            (project_id,),
        ).fetchone()

    if row is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Project not found")

    return Response(status_code=status.HTTP_204_NO_CONTENT)


@app.get(
    "/api/projects/{project_id}/test-cases",
    response_model=list[TestCase],
    tags=["Test Cases"],
)
def list_test_cases(project_id: UUID) -> list[TestCase]:
    with get_connection() as connection:
        project = connection.execute(
            "SELECT id FROM projects WHERE id = %s",
            (project_id,),
        ).fetchone()
        if project is None:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Project not found")

        rows = connection.execute(
            """
            SELECT id, project_id, title, steps, expected_result, priority, created_at, updated_at
            FROM test_cases
            WHERE project_id = %s
            ORDER BY created_at DESC, id
            """,
            (project_id,),
        ).fetchall()

    return [TestCase.model_validate(row) for row in rows]


@app.post(
    "/api/projects/{project_id}/test-cases",
    response_model=TestCase,
    status_code=status.HTTP_201_CREATED,
    tags=["Test Cases"],
)
def create_test_case(project_id: UUID, test_case: TestCaseInput) -> TestCase:
    with get_connection() as connection:
        project = connection.execute(
            "SELECT id FROM projects WHERE id = %s",
            (project_id,),
        ).fetchone()
        if project is None:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Project not found")

        row = connection.execute(
            """
            INSERT INTO test_cases (
                id, project_id, title, steps, expected_result, priority
            )
            VALUES (%s, %s, %s, %s, %s, %s)
            RETURNING id, project_id, title, steps, expected_result, priority, created_at, updated_at
            """,
            (
                uuid4(),
                project_id,
                test_case.title,
                Jsonb(test_case.steps),
                test_case.expected_result,
                test_case.priority,
            ),
        ).fetchone()

    return TestCase.model_validate(row)


@app.put(
    "/api/projects/{project_id}/test-cases/{test_case_id}",
    response_model=TestCase,
    tags=["Test Cases"],
)
def update_test_case(
    project_id: UUID,
    test_case_id: UUID,
    test_case: TestCaseInput,
) -> TestCase:
    with get_connection() as connection:
        row = connection.execute(
            """
            UPDATE test_cases
            SET title = %s,
                steps = %s,
                expected_result = %s,
                priority = %s,
                updated_at = CURRENT_TIMESTAMP
            WHERE project_id = %s AND id = %s
            RETURNING id, project_id, title, steps, expected_result, priority, created_at, updated_at
            """,
            (
                test_case.title,
                Jsonb(test_case.steps),
                test_case.expected_result,
                test_case.priority,
                project_id,
                test_case_id,
            ),
        ).fetchone()

    if row is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Test case not found")

    return TestCase.model_validate(row)


@app.delete(
    "/api/projects/{project_id}/test-cases/{test_case_id}",
    status_code=status.HTTP_204_NO_CONTENT,
    tags=["Test Cases"],
)
def delete_test_case(project_id: UUID, test_case_id: UUID) -> Response:
    with get_connection() as connection:
        row = connection.execute(
            """
            DELETE FROM test_cases
            WHERE project_id = %s AND id = %s
            RETURNING id
            """,
            (project_id, test_case_id),
        ).fetchone()

    if row is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Test case not found")

    return Response(status_code=status.HTTP_204_NO_CONTENT)


def load_run_detail(
    connection: psycopg.Connection,
    project_id: UUID,
    run_id: UUID,
) -> TestRunDetail | None:
    run = connection.execute(
        """
        SELECT
            runs.id,
            runs.project_id,
            runs.status,
            runs.created_at,
            runs.started_at,
            runs.finished_at,
            COUNT(results.id)::int AS total_cases,
            COUNT(results.id) FILTER (WHERE results.status = 'passed')::int AS passed_count,
            COUNT(results.id) FILTER (WHERE results.status = 'failed')::int AS failed_count,
            COUNT(results.id) FILTER (WHERE results.status = 'pending')::int AS pending_count
        FROM test_runs AS runs
        LEFT JOIN test_run_results AS results ON results.run_id = runs.id
        WHERE runs.project_id = %s AND runs.id = %s
        GROUP BY runs.id, runs.project_id, runs.status, runs.created_at,
                 runs.started_at, runs.finished_at
        """,
        (project_id, run_id),
    ).fetchone()
    if run is None:
        return None

    results = connection.execute(
        """
        SELECT id, test_case_id, title, steps, expected_result, priority,
               status, notes, created_at, executed_at
        FROM test_run_results
        WHERE run_id = %s
        ORDER BY created_at, id
        """,
        (run_id,),
    ).fetchall()

    return TestRunDetail.model_validate({**run, "results": results})


@app.post(
    "/api/projects/{project_id}/test-runs",
    response_model=TestRunDetail,
    status_code=status.HTTP_201_CREATED,
    tags=["Test Runs"],
)
def create_test_run(project_id: UUID) -> TestRunDetail:
    with get_connection() as connection:
        project = connection.execute(
            "SELECT id FROM projects WHERE id = %s",
            (project_id,),
        ).fetchone()
        if project is None:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Project not found")

        cases = connection.execute(
            """
            SELECT id, title, steps, expected_result, priority
            FROM test_cases
            WHERE project_id = %s
            ORDER BY created_at, id
            """,
            (project_id,),
        ).fetchall()
        if not cases:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="Add at least one test case before starting a run.",
            )

        run_id = uuid4()
        connection.execute(
            "INSERT INTO test_runs (id, project_id) VALUES (%s, %s)",
            (run_id, project_id),
        )
        connection.executemany(
            """
            INSERT INTO test_run_results (
                id, run_id, test_case_id, title, steps, expected_result, priority
            )
            VALUES (%s, %s, %s, %s, %s, %s, %s)
            """,
            [
                (
                    uuid4(),
                    run_id,
                    case["id"],
                    case["title"],
                    Jsonb(case["steps"]),
                    case["expected_result"],
                    case["priority"],
                )
                for case in cases
            ],
        )
        run_detail = load_run_detail(connection, project_id, run_id)

    if run_detail is None:
        raise HTTPException(status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, detail="Run creation failed")

    return run_detail


@app.get(
    "/api/projects/{project_id}/test-runs",
    response_model=list[TestRunSummary],
    tags=["Test Runs"],
)
def list_test_runs(project_id: UUID) -> list[TestRunSummary]:
    with get_connection() as connection:
        project = connection.execute(
            "SELECT id FROM projects WHERE id = %s",
            (project_id,),
        ).fetchone()
        if project is None:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Project not found")

        rows = connection.execute(
            """
            SELECT
                runs.id,
                runs.project_id,
                runs.status,
                runs.created_at,
                runs.started_at,
                runs.finished_at,
                COUNT(results.id)::int AS total_cases,
                COUNT(results.id) FILTER (WHERE results.status = 'passed')::int AS passed_count,
                COUNT(results.id) FILTER (WHERE results.status = 'failed')::int AS failed_count,
                COUNT(results.id) FILTER (WHERE results.status = 'pending')::int AS pending_count
            FROM test_runs AS runs
            LEFT JOIN test_run_results AS results ON results.run_id = runs.id
            WHERE runs.project_id = %s
            GROUP BY runs.id, runs.project_id, runs.status, runs.created_at,
                     runs.started_at, runs.finished_at
            ORDER BY runs.created_at DESC, runs.id
            """,
            (project_id,),
        ).fetchall()

    return [TestRunSummary.model_validate(row) for row in rows]


@app.get(
    "/api/projects/{project_id}/test-runs/{run_id}",
    response_model=TestRunDetail,
    tags=["Test Runs"],
)
def get_test_run(project_id: UUID, run_id: UUID) -> TestRunDetail:
    with get_connection() as connection:
        run = load_run_detail(connection, project_id, run_id)

    if run is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Test run not found")

    return run


@app.patch(
    "/api/projects/{project_id}/test-runs/{run_id}/results/{result_id}",
    response_model=TestRunDetail,
    tags=["Test Runs"],
)
def update_test_run_result(
    project_id: UUID,
    run_id: UUID,
    result_id: UUID,
    update: TestRunResultUpdate,
) -> TestRunDetail:
    with get_connection() as connection:
        run = connection.execute(
            "SELECT status FROM test_runs WHERE project_id = %s AND id = %s",
            (project_id, run_id),
        ).fetchone()
        if run is None:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Test run not found")
        if run["status"] != "running":
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="This test run is already complete.",
            )

        result = connection.execute(
            """
            UPDATE test_run_results
            SET status = %s, notes = %s, executed_at = CURRENT_TIMESTAMP
            WHERE run_id = %s AND id = %s
            RETURNING id
            """,
            (update.status, update.notes, run_id, result_id),
        ).fetchone()
        if result is None:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Run result not found")

        remaining = connection.execute(
            "SELECT COUNT(*) AS total FROM test_run_results WHERE run_id = %s AND status = 'pending'",
            (run_id,),
        ).fetchone()["total"]
        if remaining == 0:
            failed_count = connection.execute(
                "SELECT COUNT(*) AS total FROM test_run_results WHERE run_id = %s AND status = 'failed'",
                (run_id,),
            ).fetchone()["total"]
            final_status = "failed" if failed_count else "passed"
            connection.execute(
                "UPDATE test_runs SET status = %s, finished_at = CURRENT_TIMESTAMP WHERE id = %s",
                (final_status, run_id),
            )

        run_detail = load_run_detail(connection, project_id, run_id)

    if run_detail is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Test run not found")

    return run_detail


@app.get("/api/dashboard", response_model=DashboardSummary)
def get_dashboard_summary() -> DashboardSummary:
    with get_connection() as connection:
        total_projects = connection.execute(
            "SELECT COUNT(*) AS total FROM projects"
        ).fetchone()["total"]
        total_test_cases = connection.execute(
            "SELECT COUNT(*) AS total FROM test_cases"
        ).fetchone()["total"]
        passed_count = connection.execute(
            "SELECT COUNT(*) AS total FROM test_run_results WHERE status = 'passed'"
        ).fetchone()["total"]
        failed_count = connection.execute(
            "SELECT COUNT(*) AS total FROM test_run_results WHERE status = 'failed'"
        ).fetchone()["total"]
        recent_rows = connection.execute(
            """
            SELECT id, name, description, created_at, updated_at
            FROM projects
            ORDER BY created_at DESC, id
            LIMIT 5
            """
        ).fetchall()
        activity_rows = connection.execute(
            """
            SELECT
                results.id,
                results.title AS test_case_name,
                projects.name AS project_name,
                CASE
                    WHEN results.status = 'pending' AND runs.status = 'running' THEN 'running'
                    ELSE results.status
                END AS status,
                COALESCE(results.executed_at, runs.started_at) AS executed_at
            FROM test_run_results AS results
            JOIN test_runs AS runs ON runs.id = results.run_id
            JOIN projects ON projects.id = runs.project_id
            WHERE results.status IN ('pending', 'passed', 'failed')
            ORDER BY COALESCE(results.executed_at, runs.started_at) DESC
            LIMIT 10
            """
        ).fetchall()

    return DashboardSummary(
        metrics=DashboardMetrics(
            total_projects=total_projects,
            total_test_cases=total_test_cases,
            tests_passed=passed_count,
            tests_failed=failed_count,
        ),
        recent_projects=[Project.model_validate(row) for row in recent_rows],
        recent_activity=[dict(row) for row in activity_rows],
    )
