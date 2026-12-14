import type { JsonSchema } from "@/lib/types";

// Semantic category of a descriptor, mapped to a pastel badge colour by the
// renderer (ConstraintBadges). Keeps the colour choice out of this pure module.
export type ConstraintTone = "type" | "format" | "constraint" | "pattern";

export interface ConstraintDescriptor {
  label: string;
  tone: ConstraintTone;
  detail?: string; // shown on hover: the raw regex behind « format imposé »
}

// Plain-language labels for the formats a user has to type by hand. A numeric
// format (int32, double…) is left out: the number input already constrains it.
const FORMAT_LABELS: Record<string, string> = {
  uuid: "identifiant (UUID)",
  date: "date",
  "date-time": "date et heure",
  time: "heure",
  email: "e-mail",
  uri: "adresse web",
  url: "adresse web",
  binary: "fichier",
  ipv4: "adresse IPv4",
  ipv6: "adresse IPv6",
};

const NUMERIC_FORMATS = new Set(["int32", "int64", "float", "double"]);

// These formats imply their length (a uuid is 36 characters, a date or time
// follows its pattern), so a length badge would only repeat the format.
const FIXED_LENGTH_FORMATS = new Set(["uuid", "date", "date-time", "time"]);

function plural(n: number, word: string): string {
  return `${n} ${word}${n > 1 ? "s" : ""}`;
}

// « 2 à 50 caractères », « 50 caractères max », « exactement 2 caractères ».
function range(min: number | undefined, max: number | undefined, word: string): string | undefined {
  if (min != null && max != null)
    return min === max ? `exactement ${plural(max, word)}` : `${min} à ${plural(max, word)}`;
  if (max != null) return `${plural(max, word)} max`;
  if (min != null) return `${plural(min, word)} min`;
  return undefined;
}

function bound(schema: JsonSchema): string | undefined {
  const low =
    schema.exclusiveMinimum != null
      ? { n: schema.exclusiveMinimum, strict: true }
      : schema.minimum != null
        ? { n: schema.minimum, strict: false }
        : undefined;
  const high =
    schema.exclusiveMaximum != null
      ? { n: schema.exclusiveMaximum, strict: true }
      : schema.maximum != null
        ? { n: schema.maximum, strict: false }
        : undefined;
  if (low && high && !low.strict && !high.strict) return `entre ${low.n} et ${high.n}`;
  const parts = [
    low && (low.strict ? `supérieur à ${low.n}` : `${low.n} minimum`),
    high && (high.strict ? `inférieur à ${high.n}` : `${high.n} maximum`),
  ].filter(Boolean);
  return parts.length ? parts.join(", ") : undefined;
}

// Turns a JSON Schema into short, plain-language descriptors shown next to a
// field: what to type and within which limits. Pure — no React — so both the
// body form (SchemaField) and the query/path params (ParamGroup) can reuse it.
//
// Left out: `enum` and `boolean`/`array`/`object` (the control shows them), a
// plain string's type, `required` (the label's asterisk) and `nullable`.
export function describeConstraints(
  schema: JsonSchema | undefined,
): ConstraintDescriptor[] {
  if (!schema) return [];
  const parts: ConstraintDescriptor[] = [];
  const push = (label: string | undefined, tone: ConstraintTone, detail?: string) => {
    if (label) parts.push({ label, tone, detail });
  };

  const type = normalizeType(schema.type);
  if (type === "integer") push("nombre entier", "type");
  if (type === "number") push("nombre", "type");

  const format = schema.format;
  if (format && !NUMERIC_FORMATS.has(format))
    push(FORMAT_LABELS[format] ?? `format ${format}`, "format");

  if (!format || !FIXED_LENGTH_FORMATS.has(format))
    push(range(schema.minLength, schema.maxLength, "caractère"), "constraint");
  if (schema.pattern) push("format imposé", "pattern", schema.pattern);

  push(bound(schema), "constraint");
  if (schema.multipleOf != null) push(`multiple de ${schema.multipleOf}`, "constraint");

  push(range(schema.minItems, schema.maxItems, "élément"), "constraint");

  return parts;
}

// Pick the first non-null type when `type` is an array (e.g. ["string","null"]).
function normalizeType(type: JsonSchema["type"]): string | undefined {
  if (Array.isArray(type)) return type.find((t) => t !== "null");
  return type || undefined;
}
