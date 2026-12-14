import { describe, expect, it } from "vitest";
import { describeConstraints } from "@/lib/schema-constraints";

const labels = (schema: Parameters<typeof describeConstraints>[0]) =>
  describeConstraints(schema).map((d) => d.label);

describe("describeConstraints", () => {
  it("leaves a plain string's type out and states its length", () => {
    expect(labels({ type: "string", maxLength: 50 })).toEqual(["50 caractères max"]);
    expect(labels({ type: "string", minLength: 1 })).toEqual(["1 caractère min"]);
    expect(labels({ type: "string", minLength: 9, maxLength: 100 })).toEqual([
      "9 à 100 caractères",
    ]);
    expect(labels({ type: "string", minLength: 2, maxLength: 2 })).toEqual([
      "exactement 2 caractères",
    ]);
  });

  it("names a format in plain words, without the length its control enforces", () => {
    expect(labels({ type: "string", format: "uuid", minLength: 36, maxLength: 36 })).toEqual([
      "identifiant (UUID)",
    ]);
    expect(labels({ type: "string", format: "date", minLength: 10, maxLength: 10 })).toEqual([
      "date",
    ]);
    expect(labels({ type: "string", format: "email", maxLength: 200 })).toEqual([
      "e-mail",
      "200 caractères max",
    ]);
    expect(labels({ type: "string", format: "iban" })).toEqual(["format iban"]);
  });

  it("hides the regex behind « format imposé »", () => {
    expect(describeConstraints({ type: "string", pattern: "^[A-Z]{2}$" })).toEqual([
      { label: "format imposé", tone: "pattern", detail: "^[A-Z]{2}$" },
    ]);
  });

  it("states a number's kind and bounds, not its storage format", () => {
    expect(
      labels({ type: "integer", format: "int32", minimum: 1, maximum: 100 }),
    ).toEqual(["nombre entier", "entre 1 et 100"]);
    expect(labels({ type: "number", minimum: 0 })).toEqual(["nombre", "0 minimum"]);
    expect(labels({ type: "number", exclusiveMinimum: 0, maximum: 10 })).toEqual([
      "nombre",
      "supérieur à 0, 10 maximum",
    ]);
    expect(labels({ type: "number", multipleOf: 0.01 })).toEqual(["nombre", "multiple de 0.01"]);
  });

  it("counts an array's items", () => {
    expect(labels({ type: "array", maxItems: 10 })).toEqual(["10 éléments max"]);
    expect(labels({ type: "array", minItems: 1, maxItems: 1 })).toEqual([
      "exactement 1 élément",
    ]);
  });

  it("shows nothing for a schema without anything to respect", () => {
    expect(labels({ type: "string" })).toEqual([]);
    expect(labels({ type: "boolean" })).toEqual([]);
    expect(labels({ type: ["string", "null"], nullable: true })).toEqual([]);
    expect(labels(undefined)).toEqual([]);
  });
});
