from datetime import datetime
from typing import Literal
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field, field_validator


class ProjectInput(BaseModel):
    name: str = Field(min_length=2, max_length=100)
    description: str = Field(default="", max_length=500)

    @field_validator("name", "description", mode="before")
    @classmethod
    def trim_strings(cls, value: object) -> object:
        return value.strip() if isinstance(value, str) else value


class Project(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    name: str
    description: str
    created_at: datetime
    updated_at: datetime


class TestCaseInput(BaseModel):
    title: str = Field(min_length=2, max_length=160)
    steps: list[str] = Field(min_length=1, max_length=50)
    expected_result: str = Field(min_length=2, max_length=2000)
    priority: Literal["low", "medium", "high"] = "medium"

    @field_validator("title", "expected_result", mode="before")
    @classmethod
    def trim_text(cls, value: object) -> object:
        return value.strip() if isinstance(value, str) else value

    @field_validator("steps")
    @classmethod
    def trim_steps(cls, steps: list[str]) -> list[str]:
        cleaned_steps = [step.strip() for step in steps]
        if any(not step for step in cleaned_steps):
            raise ValueError("Each step must contain text.")
        return cleaned_steps


class TestCase(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    project_id: UUID
    title: str
    steps: list[str]
    expected_result: str
    priority: Literal["low", "medium", "high"]
    created_at: datetime
    updated_at: datetime


class TestRunResultUpdate(BaseModel):
    status: Literal["passed", "failed", "skipped"]
    notes: str | None = Field(default=None, max_length=2000)

    @field_validator("notes", mode="before")
    @classmethod
    def trim_notes(cls, value: object) -> object:
        return value.strip() if isinstance(value, str) else value


class TestRunResult(BaseModel):
    id: UUID
    test_case_id: UUID | None
    title: str
    steps: list[str]
    expected_result: str
    priority: Literal["low", "medium", "high"]
    status: Literal["pending", "passed", "failed", "skipped"]
    notes: str | None
    created_at: datetime
    executed_at: datetime | None


class TestRunSummary(BaseModel):
    id: UUID
    project_id: UUID
    status: Literal["running", "passed", "failed"]
    created_at: datetime
    started_at: datetime
    finished_at: datetime | None
    total_cases: int
    passed_count: int
    failed_count: int
    pending_count: int


class TestRunDetail(TestRunSummary):
    results: list[TestRunResult]


class DashboardMetrics(BaseModel):
    total_projects: int
    total_test_cases: int
    tests_passed: int = 0
    tests_failed: int = 0


class DashboardSummary(BaseModel):
    metrics: DashboardMetrics
    recent_projects: list[Project]
    recent_activity: list[dict[str, object]] = Field(default_factory=list)
