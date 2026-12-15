// Reads the validation errors of an RFC 9457 problem response, as the synced
// contracts declare them (`ValidationProblemDetails`): `errors[]` of
// `{ code, detail, pointer? }`, `pointer` being an RFC 6901 JSON Pointer into the
// request body. Turned into json-path strings so the form can mark the fields.

import { formatPath, isPlainObject, type PathSeg } from "./json-path";

export interface FieldProblem {
  /** json-path of the request body field (`birth.date_of_birth`, `funds[0].rate`). */
  path: string;
  detail: string;
  code?: string;
}

export interface ProblemErrors {
  /** Errors that point at a request body field. */
  fields: FieldProblem[];
  /** Errors with no usable pointer (business rules, the whole body). */
  general: string[];
}

// An RFC 6901 pointer as json-path segments, or null for the whole document.
// An all-digit segment is read as an array index: a body key made of digits is
// far rarer in these contracts than a list position.
export function pointerToSegments(pointer: string): PathSeg[] | null {
  if (!pointer.startsWith("/")) return null;
  const segs = pointer
    .slice(1)
    .split("/")
    .map((raw) => raw.replace(/~1/g, "/").replace(/~0/g, "~"))
    .map((s): PathSeg => (/^\d+$/.test(s) ? Number(s) : s));
  if (segs.length === 1 && segs[0] === "") return null;
  return segs;
}

// HAL blocks only exist in responses: such a pointer can't name a form field.
function pointsIntoResponse(segs: PathSeg[]): boolean {
  return segs[0] === "_embedded" || segs[0] === "_links";
}

export function problemErrors(body: unknown): ProblemErrors {
  const out: ProblemErrors = { fields: [], general: [] };
  if (!isPlainObject(body) || !Array.isArray(body.errors)) return out;
  for (const e of body.errors) {
    if (!isPlainObject(e)) continue;
    const code = typeof e.code === "string" ? e.code : undefined;
    const detail = typeof e.detail === "string" && e.detail ? e.detail : code;
    if (!detail) continue;
    const segs =
      typeof e.pointer === "string" ? pointerToSegments(e.pointer) : null;
    if (!segs || pointsIntoResponse(segs)) {
      out.general.push(detail);
      continue;
    }
    out.fields.push({ path: formatPath(segs), detail, ...(code ? { code } : {}) });
  }
  return out;
}

// One message per field: the first error the server listed for it.
export function fieldErrorMap(problems: ProblemErrors): Map<string, string> {
  const map = new Map<string, string>();
  for (const f of problems.fields) if (!map.has(f.path)) map.set(f.path, f.detail);
  return map;
}
