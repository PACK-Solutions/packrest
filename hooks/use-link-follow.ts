// Routes a HAL "follow" through the contract: a link whose href names a
// non-GET operation (e.g. `submit`, a POST) is confirmed first, then either
// sent with its own method or, when it needs a body, opened in its form.

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";

import { stashImportSeed } from "@/lib/bruno";
import {
  planLinkFollow,
  type LinkFollowPlan,
  type LinkTarget,
} from "@/lib/hal-target";
import {
  listAllEndpoints,
  SPECS_CHANGED_EVENT,
  type EndpointEntry,
} from "@/lib/specs";

interface PendingLinkAction {
  url: string;
  label: string;
  plan: Exclude<LinkFollowPlan, { kind: "get" }>;
}

export function useLinkFollow(params: {
  apiId: string;
  operationId: string;
  followLink: (url: string, label: string, method?: string) => Promise<void>;
  grantedScopes?: readonly string[];
  fillFromLink: (params: Record<string, string>, scopes: string[]) => void;
}) {
  const { apiId, operationId, followLink, grantedScopes, fillFromLink } = params;
  const isCurrent = (target: LinkTarget) =>
    target.apiId === apiId && target.operationId === operationId;
  const router = useRouter();
  const [endpoints, setEndpoints] = useState<EndpointEntry[]>([]);
  const [pending, setPending] = useState<PendingLinkAction | null>(null);

  useEffect(() => {
    let cancelled = false;
    const load = () => {
      listAllEndpoints().then(
        (all) => !cancelled && setEndpoints(all),
        () => !cancelled && setEndpoints([]),
      );
    };
    load();
    window.addEventListener(SPECS_CHANGED_EVENT, load);
    return () => {
      cancelled = true;
      window.removeEventListener(SPECS_CHANGED_EVENT, load);
    };
  }, []);

  const planFor = useCallback(
    (url: string) => planLinkFollow(url, endpoints, apiId, grantedScopes),
    [endpoints, apiId, grantedScopes],
  );

  const requestFollow = useCallback(
    (url: string, label: string) => {
      const plan = planFor(url);
      if (plan.kind === "get") {
        void followLink(url, label);
        return;
      }
      setPending({ url, label, plan });
    },
    [planFor, followLink],
  );

  const confirm = () => {
    if (!pending) return;
    const { url, label, plan } = pending;
    setPending(null);
    if (plan.kind === "execute") {
      void followLink(url, label, plan.target.method.toUpperCase());
      return;
    }
    if (isCurrent(plan.target)) {
      fillFromLink(plan.target.params, plan.target.scopes);
      toast.success("Formulaire rempli avec les paramètres du lien");
      return;
    }
    stashImportSeed({
      apiId: plan.target.apiId,
      operationId: plan.target.operationId,
      params: plan.target.params,
      scopes: plan.target.scopes.length ? plan.target.scopes : undefined,
    });
    router.push(
      `/endpoint?api=${encodeURIComponent(plan.target.apiId)}&op=${encodeURIComponent(plan.target.operationId)}`,
    );
  };

  const dialog = {
    open: pending !== null,
    ...(pending ? dialogText(pending, isCurrent(pending.plan.target)) : { title: "" }),
    onConfirm: confirm,
    onCancel: () => setPending(null),
  };

  return { planFor, requestFollow, dialog };
}

function describeOperation(target: LinkTarget, method: string): string {
  const summary = target.summary ? ` — ${target.summary}` : "";
  return `${target.operationId} (${method} ${target.path})${summary}`;
}

function dialogText(
  action: PendingLinkAction,
  currentOperation: boolean,
): {
  title: string;
  description: string;
  confirmLabel: string;
} {
  const { target } = action.plan;
  const method = target.method.toUpperCase();
  const operation = describeOperation(target, method);
  if (action.plan.kind === "execute") {
    const scopes = target.scopes.length
      ? ` Le jeton doit porter le scope ${target.scopes.join(" ou ")}.`
      : "";
    return {
      title: `Exécuter le lien « ${action.label} » en ${method} ?`,
      description:
        `Ce lien désigne l'opération ${operation}. Ce n'est pas une lecture : ` +
        `un GET échouerait, PACKRest l'envoie donc en ${method}, sans corps, ` +
        `avec le jeton courant.${scopes}`,
      confirmLabel: `Exécuter ${method}`,
    };
  }
  const reason = action.plan.missingScopes.length
    ? `le jeton courant n'a pas le scope ${action.plan.missingScopes.join(", ")}`
    : "elle attend un corps de requête";
  const intro =
    `Ce lien désigne l'opération ${operation}. Il ne peut pas être suivi ` +
    `directement : ${reason}.`;
  if (currentOperation) {
    return {
      title: `Remplir le formulaire de ${target.operationId} ?`,
      description:
        `${intro} C'est l'opération de cette page : son formulaire reçoit les ` +
        `paramètres du lien (ils remplacent ceux saisis) et ses scopes.`,
      confirmLabel: "Remplir le formulaire",
    };
  }
  return {
    title: `Ouvrir le formulaire de ${target.operationId} ?`,
    description:
      `${intro} Son formulaire s'ouvre avec les paramètres du lien déjà ` +
      `remplis et ses scopes pré-cochés.`,
    confirmLabel: "Ouvrir le formulaire",
  };
}
