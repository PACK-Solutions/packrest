"use client";

import { useEffect, useState } from "react";
import {
  credentialsFor,
  hasCredentials,
  loadSettings,
  SETTINGS_CHANGED_EVENT,
} from "@/lib/storage";

// Whether the active environment has its client credentials, kept live across
// settings changes; null until read after mount.
export function useCredentialsConfigured(): boolean | null {
  const [configured, setConfigured] = useState<boolean | null>(null);
  useEffect(() => {
    const sync = () => setConfigured(hasCredentials(credentialsFor(loadSettings())));
    sync();
    window.addEventListener(SETTINGS_CHANGED_EVENT, sync);
    return () => window.removeEventListener(SETTINGS_CHANGED_EVENT, sync);
  }, []);
  return configured;
}
