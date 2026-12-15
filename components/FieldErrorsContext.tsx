"use client";

import { createContext, useContext, useMemo, type ReactNode } from "react";
import { formatPath, parsePath, type PathSeg } from "@/lib/json-path";

// The errors the API returned for the last request, keyed by body json-path
// (see lib/problem-details), and the path of the field being rendered. Both
// default to empty, so a form without a provider renders as before.
const FieldErrorsContext = createContext<ReadonlyMap<string, string>>(new Map());
const FieldPathContext = createContext<readonly PathSeg[]>([]);

export function FieldErrorsProvider({
  errors,
  children,
}: {
  errors: ReadonlyMap<string, string>;
  children: ReactNode;
}) {
  return (
    <FieldErrorsContext.Provider value={errors}>
      {children}
    </FieldErrorsContext.Provider>
  );
}

// Wraps the rendering of one property or array element.
export function FieldPathSegment({
  segment,
  children,
}: {
  segment: PathSeg;
  children: ReactNode;
}) {
  const parent = useContext(FieldPathContext);
  const path = useMemo(() => [...parent, segment], [parent, segment]);
  return (
    <FieldPathContext.Provider value={path}>{children}</FieldPathContext.Provider>
  );
}

/** The json-path of the field being rendered, and the API's error for it. */
export function useFieldError(): { path: string; error?: string } {
  const segs = useContext(FieldPathContext);
  const errors = useContext(FieldErrorsContext);
  const path = formatPath([...segs]);
  return { path, error: path ? errors.get(path) : undefined };
}

// Moves focus to the field the API rejected, within `root`. A field nested in a
// map or a collapsed branch has no own node: fall back to its closest ancestor.
export function focusFieldPath(root: HTMLElement | null, path: string): boolean {
  if (!root) return false;
  const segs = parsePath(path);
  for (let n = segs.length; n > 0; n--) {
    const node = root.querySelector<HTMLElement>(
      `[data-field-path="${CSS.escape(formatPath(segs.slice(0, n)))}"]`,
    );
    if (node) {
      node.scrollIntoView({ block: "center", behavior: "smooth" });
      node
        .querySelector<HTMLElement>("input, textarea, button, [tabindex]")
        ?.focus({ preventScroll: true });
      return true;
    }
  }
  return false;
}
