"use client";

import { useEffect, useState } from "react";
import { ENV_PRESETS, isPreset } from "@/lib/env";
import { envLabel, loadSettings, SETTINGS_CHANGED_EVENT } from "@/lib/storage";

// The active environment's name for running text (« Dev », « Recette », a custom
// env's name), kept live across settings changes; null until read after mount.
export function useActiveEnvName(): string | null {
  const [name, setName] = useState<string | null>(null);
  useEffect(() => {
    const sync = () => {
      const { environment, customEnvs } = loadSettings();
      setName(
        isPreset(environment)
          ? ENV_PRESETS[environment].name
          : envLabel(environment, customEnvs),
      );
    };
    sync();
    window.addEventListener(SETTINGS_CHANGED_EVENT, sync);
    return () => window.removeEventListener(SETTINGS_CHANGED_EVENT, sync);
  }, []);
  return name;
}
