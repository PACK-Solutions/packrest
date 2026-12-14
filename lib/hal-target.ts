// Decides how a HAL link is followed. HAL carries no HTTP method, so a link
// such as `submit` (POST /individuals/{person_id}/submit) used to be fetched
// with GET and fail. The synced contracts say which operation the href names.

import type { EndpointEntry } from "./specs";
import { HTTP_METHODS, type HttpMethodLower } from "./types";

export type LinkEndpoint = Pick<
  EndpointEntry,
  "apiId" | "method" | "path" | "operationId" | "summary" | "scopes" | "operation"
>;

export interface LinkTarget {
  apiId: string;
  operationId: string;
  method: HttpMethodLower;
  path: string;
  summary?: string;
  scopes: string[];
  // Path params from the template, plus the link's query string.
  params: Record<string, string>;
}

export type LinkFollowPlan =
  | { kind: "get" }
  | { kind: "execute"; target: LinkTarget }
  // `missingScopes` non-empty: the token can't run it, so the form (which
  // pre-selects the scopes) is the way, even without a required body.
  | { kind: "form"; target: LinkTarget; missingScopes: string[] };

const ACTION_METHODS = HTTP_METHODS.filter(
  (m) => m !== "get" && m !== "head" && m !== "options",
);

function safeDecode(segment: string): string {
  try {
    return decodeURIComponent(segment);
  } catch {
    return segment;
  }
}

function parseUrl(url: string): URL | null {
  try {
    return new URL(url);
  } catch {
    return null;
  }
}

// Matches `template` against the END of `pathname`: the gateway context path
// in front of it depends on the environment's settings, not on the contract.
export function matchTemplateSuffix(
  template: string,
  pathname: string,
): { params: Record<string, string>; literals: number; segments: number } | null {
  const tpl = template.split("/").filter(Boolean);
  const segs = pathname.split("/").filter(Boolean);
  if (tpl.length === 0 || tpl.length > segs.length) return null;
  const tail = segs.slice(segs.length - tpl.length);
  const params: Record<string, string> = {};
  let literals = 0;
  for (let i = 0; i < tpl.length; i++) {
    const name = /^\{(.+)\}$/.exec(tpl[i])?.[1];
    if (name) {
      params[name] = safeDecode(tail[i]);
      continue;
    }
    if (tpl[i] !== safeDecode(tail[i])) return null;
    literals++;
  }
  // A template made only of params (`/{id}`) would match any URL.
  if (literals === 0) return null;
  return { params, literals, segments: tpl.length };
}

interface Candidate {
  endpoint: LinkEndpoint;
  params: Record<string, string>;
  literals: number;
  segments: number;
}

function isBetter(a: Candidate, b: Candidate, preferApiId?: string): boolean {
  if (a.literals !== b.literals) return a.literals > b.literals;
  if (a.segments !== b.segments) return a.segments > b.segments;
  return a.endpoint.apiId === preferApiId && b.endpoint.apiId !== preferApiId;
}

// `grantedScopes`: the current token's scopes, `[]` without a token, or
// undefined when the token doesn't say (then no scope check is made).
export function planLinkFollow(
  url: string,
  endpoints: readonly LinkEndpoint[],
  preferApiId?: string,
  grantedScopes?: readonly string[],
): LinkFollowPlan {
  const parsed = parseUrl(url);
  if (!parsed) return { kind: "get" };
  const pathname = parsed.pathname;

  let best: Candidate | null = null;
  for (const endpoint of endpoints) {
    const m = matchTemplateSuffix(endpoint.path, pathname);
    if (!m) continue;
    const c = { endpoint, ...m };
    if (!best || isBetter(c, best, preferApiId)) best = c;
  }
  // An href outside every contract keeps the plain GET it always had.
  if (!best) return { kind: "get" };

  const { apiId, path } = best.endpoint;
  const samePath = endpoints.filter((e) => e.apiId === apiId && e.path === path);
  if (samePath.some((e) => e.method === "get")) return { kind: "get" };

  const endpoint = ACTION_METHODS.flatMap((m) =>
    samePath.filter((e) => e.method === m),
  )[0];
  if (!endpoint) return { kind: "get" };

  const target: LinkTarget = {
    apiId: endpoint.apiId,
    operationId: endpoint.operationId,
    method: endpoint.method,
    path: endpoint.path,
    summary: endpoint.summary,
    scopes: endpoint.scopes,
    params: { ...Object.fromEntries(parsed.searchParams), ...best.params },
  };
  const missingScopes = grantedScopes
    ? target.scopes.filter((s) => !grantedScopes.includes(s))
    : [];
  return endpoint.operation.requestBody?.required || missingScopes.length
    ? { kind: "form", target, missingScopes }
    : { kind: "execute", target };
}
