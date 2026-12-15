import { describe, expect, it } from "vitest";

import {
  fieldErrorMap,
  pointerToSegments,
  problemErrors,
} from "@/lib/problem-details";

describe("pointerToSegments", () => {
  it("reads nested keys and array indices", () => {
    expect(pointerToSegments("/birth/date_of_birth")).toEqual([
      "birth",
      "date_of_birth",
    ]);
    expect(pointerToSegments("/funds/0/rate")).toEqual(["funds", 0, "rate"]);
  });

  it("decodes the RFC 6901 escapes", () => {
    expect(pointerToSegments("/a~1b/c~0d")).toEqual(["a/b", "c~d"]);
  });

  it("returns null for the whole document or a malformed pointer", () => {
    expect(pointerToSegments("")).toBeNull();
    expect(pointerToSegments("/")).toBeNull();
    expect(pointerToSegments("birth")).toBeNull();
  });
});

describe("problemErrors", () => {
  it("splits field errors from errors without a pointer", () => {
    const body = {
      type: "https://pack-solutions.com/probs/validation",
      status: 422,
      errors: [
        { code: "INVALID_FORMAT", detail: "must be a past date", pointer: "/birth/date_of_birth" },
        { code: "REQUIRED", detail: "is required", pointer: "/funds/1/fund_id" },
        { code: "INVALID_STATE", detail: "Person status `SUBMITTED` does not permit this operation." },
      ],
    };
    expect(problemErrors(body)).toEqual({
      fields: [
        { path: "birth.date_of_birth", detail: "must be a past date", code: "INVALID_FORMAT" },
        { path: "funds[1].fund_id", detail: "is required", code: "REQUIRED" },
      ],
      general: ["Person status `SUBMITTED` does not permit this operation."],
    });
  });

  it("treats a pointer into a HAL block as general: it names no form field", () => {
    const body = {
      errors: [
        { code: "ALREADY_EXISTS", detail: "duplicate", pointer: "/_embedded/individuals/0/last_name" },
      ],
    };
    expect(problemErrors(body)).toEqual({ fields: [], general: ["duplicate"] });
  });

  it("falls back to the code when the detail is missing", () => {
    expect(problemErrors({ errors: [{ code: "REQUIRED", pointer: "/last_name" }] }).fields).toEqual([
      { path: "last_name", detail: "REQUIRED", code: "REQUIRED" },
    ]);
  });

  it("ignores bodies that are not validation problems", () => {
    expect(problemErrors("<html>500</html>")).toEqual({ fields: [], general: [] });
    expect(problemErrors({ errors: "nope" })).toEqual({ fields: [], general: [] });
    expect(problemErrors(null)).toEqual({ fields: [], general: [] });
  });
});

describe("fieldErrorMap", () => {
  it("keeps the first message per field", () => {
    const map = fieldErrorMap({
      fields: [
        { path: "last_name", detail: "is required" },
        { path: "last_name", detail: "too long" },
      ],
      general: [],
    });
    expect([...map]).toEqual([["last_name", "is required"]]);
  });
});
