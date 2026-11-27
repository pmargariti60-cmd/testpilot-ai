import { describe, expect, it } from "vitest";

import { validateProjectInput } from "@/components/projects/project-form-dialog";

describe("validateProjectInput", () => {
  it("rejects an empty or whitespace-only project name", () => {
    expect(validateProjectInput({ name: "   ", description: "" }).name).toBe(
      "Project name is required.",
    );
  });

  it("rejects a project name shorter than 2 characters", () => {
    expect(validateProjectInput({ name: "A", description: "" }).name).toBe(
      "Project name must be at least 2 characters.",
    );
  });

  it("rejects a description longer than 500 characters", () => {
    expect(
      validateProjectInput({ name: "Checkout API", description: "x".repeat(501) }).description,
    ).toBe("Description must be 500 characters or fewer.");
  });

  it("accepts a valid project name and optional description", () => {
    expect(
      validateProjectInput({ name: "Checkout API", description: "End-to-end payment tests" }),
    ).toEqual({});
  });
});