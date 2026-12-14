"use client";

import { useEffect, useState, type ReactNode } from "react";
import { Check, Loader2, RefreshCw, Save } from "lucide-react";

import { Card, CardBody, CardHeader } from "@/components/Card";
import CredentialsDialog from "@/components/CredentialsDialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { getGitlabConfigPublic, saveGitlabConfig } from "@/lib/config";
import { latestSyncableRelease, syncFromGitlab } from "@/lib/gitlab";
import { cn } from "@/lib/utils";

// First-run guide on the home page: the three things PACKRest needs before a
// request can succeed, each with its state and the action that completes it.
export default function SetupChecklist({
  hasApis,
  credentialsConfigured,
}: {
  hasApis: boolean;
  credentialsConfigured: boolean;
}) {
  const [hasToken, setHasToken] = useState<boolean | null>(null);
  const [token, setToken] = useState("");
  const [savingToken, setSavingToken] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [credentialsOpen, setCredentialsOpen] = useState(false);

  useEffect(() => {
    if (hasApis) return;
    getGitlabConfigPublic()
      .then((g) => setHasToken(g.hasToken))
      .catch(() => setHasToken(false));
  }, [hasApis]);

  const saveToken = async () => {
    setSavingToken(true);
    setError(null);
    try {
      const g = await saveGitlabConfig({ token });
      setHasToken(g.hasToken);
      setToken("");
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setSavingToken(false);
    }
  };

  // syncFromGitlab fires SPECS_CHANGED_EVENT, which reloads the home page's
  // API list and so completes this step.
  const syncLatest = async () => {
    setSyncing(true);
    setError(null);
    try {
      const latest = await latestSyncableRelease();
      if (!latest) throw new Error("Aucune release avec des contrats d'API.");
      await syncFromGitlab(latest.tag);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setSyncing(false);
    }
  };

  const tokenDone = hasToken === true || hasApis;

  return (
    <Card>
      <CardHeader>
        <span className="font-semibold">Pour commencer</span>
        <span className="text-muted-foreground ml-auto text-xs">
          {[tokenDone, hasApis, credentialsConfigured].filter(Boolean).length}{" "}
          / 3
        </span>
      </CardHeader>
      <CardBody className="p-0">
        <ol className="divide-border divide-y">
          <Step
            n={1}
            done={tokenDone}
            title="Connecter GitLab"
            description="Les contrats d'API sont publiés dans les releases GitLab. Collez un token d'accès personnel avec le scope read_api."
          >
            {!tokenDone && (
              <div className="flex flex-wrap items-center gap-2">
                <Input
                  type="password"
                  value={token}
                  onChange={(e) => setToken(e.target.value)}
                  placeholder="glpat-…"
                  aria-label="Token d'accès GitLab"
                  className="h-8 max-w-xs font-mono text-xs"
                  autoComplete="off"
                  spellCheck={false}
                />
                <Button
                  size="sm"
                  onClick={saveToken}
                  disabled={savingToken || !token.trim()}
                >
                  {savingToken ? (
                    <Loader2 className="size-3.5 animate-spin" />
                  ) : (
                    <Save className="size-3.5" />
                  )}
                  Enregistrer
                </Button>
              </div>
            )}
          </Step>
          <Step
            n={2}
            done={hasApis}
            title="Télécharger les contrats d'API"
            description="Récupère la dernière version publiée. Vous pourrez en choisir une autre, ou un dossier local, dans Paramètres."
          >
            {!hasApis && (
              <Button
                size="sm"
                onClick={syncLatest}
                disabled={!tokenDone || syncing}
              >
                <RefreshCw className={cn("size-3.5", syncing && "animate-spin")} />
                {syncing ? "Synchronisation…" : "Synchroniser"}
              </Button>
            )}
          </Step>
          <Step
            n={3}
            done={credentialsConfigured}
            title="Renseigner vos identifiants"
            description="Le Client ID et le Client Secret de l'environnement choisi en haut à droite servent à obtenir le token de chaque requête."
          >
            {!credentialsConfigured && (
              <Button
                size="sm"
                variant="outline"
                onClick={() => setCredentialsOpen(true)}
              >
                Renseigner les identifiants
              </Button>
            )}
          </Step>
        </ol>
        {error && (
          <p role="alert" className="text-destructive border-t px-4 py-3 text-xs">
            {error}
          </p>
        )}
        <CredentialsDialog
          open={credentialsOpen}
          onOpenChange={setCredentialsOpen}
        />
      </CardBody>
    </Card>
  );
}

function Step({
  n,
  done,
  title,
  description,
  children,
}: {
  n: number;
  done: boolean;
  title: string;
  description: string;
  children?: ReactNode;
}) {
  return (
    <li className="flex gap-3 px-4 py-3">
      <span
        className={cn(
          "inline-flex size-6 shrink-0 items-center justify-center rounded-full text-xs font-semibold",
          done
            ? "bg-emerald-600 text-white"
            : "bg-muted text-muted-foreground",
        )}
        aria-label={done ? "Fait" : `Étape ${n}`}
      >
        {done ? <Check className="size-3.5" /> : n}
      </span>
      <div className="min-w-0 flex-1 space-y-2">
        <div>
          <div className={cn("text-sm font-medium", done && "text-muted-foreground")}>
            {title}
          </div>
          {!done && (
            <p className="text-muted-foreground text-xs">{description}</p>
          )}
        </div>
        {children}
      </div>
    </li>
  );
}
