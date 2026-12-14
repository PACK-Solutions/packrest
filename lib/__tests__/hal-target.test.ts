import { describe, expect, it } from "vitest";
import {
  matchTemplateSuffix,
  planLinkFollow,
  type LinkEndpoint,
} from "@/lib/hal-target";
import type { HttpMethodLower } from "@/lib/types";

const ep = (
  apiId: string,
  method: HttpMethodLower,
  path: string,
  operationId: string,
  bodyRequired = false,
): LinkEndpoint => ({
  apiId,
  method,
  path,
  operationId,
  scopes: [`${apiId}:write`],
  operation: bodyRequired ? { requestBody: { required: true } } : {},
});

const endpoints: LinkEndpoint[] = [
  ep("person", "get", "/individuals", "listPersons"),
  ep("person", "post", "/individuals", "createPerson", true),
  ep("person", "get", "/individuals/{person_id}", "getPerson"),
  ep("person", "patch", "/individuals/{person_id}", "updatePerson", true),
  ep("person", "post", "/individuals/{person_id}/submit", "submitPerson"),
  ep("contract", "post", "/contracts/{contract_id}/beneficiaries", "addBeneficiary", true),
];

const GW = "https://dev.gw.example.com";

describe("matchTemplateSuffix", () => {
  it("matches behind a gateway context path and decodes params", () => {
    expect(
      matchTemplateSuffix("/individuals/{person_id}/submit", "/person/individuals/a%20b/submit"),
    ).toEqual({ params: { person_id: "a b" }, literals: 2, segments: 3 });
  });

  it("rejects a template longer than the path or with a different literal", () => {
    expect(matchTemplateSuffix("/individuals/{id}/submit", "/submit")).toBeNull();
    expect(matchTemplateSuffix("/individuals/{id}/submit", "/individuals/1/cancel")).toBeNull();
  });

  it("rejects a template made only of params", () => {
    expect(matchTemplateSuffix("/{id}", "/anything")).toBeNull();
  });
});

describe("planLinkFollow", () => {
  it("executes a bodiless POST link with its path params", () => {
    expect(planLinkFollow(`${GW}/person/individuals/p-1/submit`, endpoints, "person")).toEqual({
      kind: "execute",
      target: {
        apiId: "person",
        operationId: "submitPerson",
        method: "post",
        path: "/individuals/{person_id}/submit",
        summary: undefined,
        scopes: ["person:write"],
        params: { person_id: "p-1" },
      },
    });
  });

  it("executes when the token holds the scope, opens the form when it lacks it", () => {
    const url = `${GW}/individuals/p-1/submit`;
    expect(planLinkFollow(url, endpoints, "person", ["person:write"]).kind).toBe("execute");
    expect(planLinkFollow(url, endpoints, "person", ["person:read"])).toMatchObject({
      kind: "form",
      missingScopes: ["person:write"],
    });
    expect(planLinkFollow(url, endpoints, "person", [])).toMatchObject({ kind: "form" });
  });

  it("keeps GET when the path has a GET operation", () => {
    expect(planLinkFollow(`${GW}/individuals/p-1`, endpoints).kind).toBe("get");
    expect(planLinkFollow(`${GW}/individuals?page=2`, endpoints).kind).toBe("get");
  });

  it("opens the form when the action requires a body", () => {
    const plan = planLinkFollow(`${GW}/contracts/c-1/beneficiaries?token=abc`, endpoints);
    expect(plan).toMatchObject({
      kind: "form",
      missingScopes: [],
      target: {
        operationId: "addBeneficiary",
        params: { contract_id: "c-1", token: "abc" },
      },
    });
  });

  it("keeps GET for an href no contract describes, or an unparsable URL", () => {
    expect(planLinkFollow(`${GW}/unknown/thing`, endpoints).kind).toBe("get");
    expect(planLinkFollow("/individuals/p-1/submit", endpoints).kind).toBe("get");
  });

  it("prefers the most literal template, then the current API", () => {
    const shared = [
      ep("a", "post", "/items/{id}/submit", "submitA"),
      ep("b", "post", "/items/{id}/submit", "submitB"),
      ep("b", "get", "/items/{id}/{action}", "genericB"),
    ];
    const plan = planLinkFollow(`${GW}/items/1/submit`, shared, "b");
    expect(plan).toMatchObject({ kind: "execute", target: { operationId: "submitB" } });
  });
});
