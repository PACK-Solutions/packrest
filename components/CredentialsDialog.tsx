"use client";

import { useState } from "react";

import Field from "@/components/Field";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  credentialsFor,
  envLabel,
  loadSettings,
  saveSettings,
  withCredentials,
} from "@/lib/storage";

// Client ID / Client Secret of the active environment, editable where the
// missing pair is noticed (a token error, the home checklist) so the user
// neither leaves the page nor loses a form in progress.
export default function CredentialsDialog({
  open,
  onOpenChange,
  onSaved,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSaved?: () => void;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <CredentialsForm
          onSaved={() => {
            onOpenChange(false);
            onSaved?.();
          }}
        />
      </DialogContent>
    </Dialog>
  );
}

// Mounted only while the dialog is open, so it reads the settings afresh.
function CredentialsForm({ onSaved }: { onSaved: () => void }) {
  const [settings] = useState(loadSettings);
  const [clientId, setClientId] = useState(
    () => credentialsFor(settings).clientId,
  );
  const [clientSecret, setClientSecret] = useState(
    () => credentialsFor(settings).clientSecret,
  );

  const save = () => {
    saveSettings(
      withCredentials(loadSettings(), {
        clientId: clientId.trim(),
        clientSecret: clientSecret.trim(),
      }),
    );
    onSaved();
  };

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        save();
      }}
      className="space-y-4"
    >
      <DialogHeader>
        <DialogTitle>
          Identifiants — {envLabel(settings.environment, settings.customEnvs)}
        </DialogTitle>
        <DialogDescription>
          Ils servent à obtenir le token de chaque requête sur cet
          environnement. Ils restent sur cette machine. Si vous ne les avez
          pas, demandez-les à la personne qui gère vos accès à l&apos;API
          Gateway.
        </DialogDescription>
      </DialogHeader>
      <Field label="Client ID" required>
        <Input
          value={clientId}
          onChange={(e) => setClientId(e.target.value)}
          className="font-mono"
          autoComplete="off"
          autoFocus
        />
      </Field>
      <Field label="Client Secret" required>
        <Input
          type="password"
          value={clientSecret}
          onChange={(e) => setClientSecret(e.target.value)}
          className="font-mono"
          autoComplete="off"
        />
      </Field>
      <DialogFooter>
        <DialogClose asChild>
          <Button type="button" variant="outline">
            Annuler
          </Button>
        </DialogClose>
        <Button type="submit" disabled={!clientId.trim() || !clientSecret.trim()}>
          Enregistrer
        </Button>
      </DialogFooter>
    </form>
  );
}
