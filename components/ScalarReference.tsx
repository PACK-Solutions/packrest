"use client";

import { useMemo } from "react";
import {
  ApiReferenceReact,
  type AnyApiReferenceConfiguration,
} from "@scalar/api-reference-react";
import "@scalar/api-reference-react/style.css";

interface Props {
  // The raw synced YAML, so Scalar shows the contract's own schema names.
  content: string;
  dark: boolean;
}

// Read-only on purpose: requests stay on PACKRest's tester, which applies the
// URL policy, the env base URLs and the token flow (Scalar's client would not).
// Everything that would reach a network (fonts, telemetry, MCP, AI agent) is
// off: the webview CSP allows only 'self'.
export default function ScalarReference({ content, dark }: Props) {
  const configuration = useMemo<AnyApiReferenceConfiguration>(
    () => ({
      content,
      forceDarkModeState: dark ? "dark" : "light",
      hideDarkModeToggle: true,
      hideTestRequestButton: true,
      hideClientButton: true,
      documentDownloadType: "none",
      withDefaultFonts: false,
      telemetry: false,
      showDeveloperTools: "never",
      showToolbar: "never",
      mcp: { disabled: true },
      agent: { disabled: true },
      localization: { locale: "fr" },
      // The app's sticky top bar is h-14; Scalar's sticky sidebar sits below it.
      customCss: ".scalar-app { --scalar-custom-header-height: 3.5rem; }",
    }),
    [content, dark],
  );
  return <ApiReferenceReact configuration={configuration} />;
}
