import { cloneElement, isValidElement, useId, type ReactNode } from "react";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import Markdown from "@/components/Markdown";
import { useFieldError } from "@/components/FieldErrorsContext";
import {
  describeConstraints,
  type ConstraintTone,
} from "@/lib/schema-constraints";
import type { JsonSchema } from "@/lib/types";
import { cn } from "@/lib/utils";

interface Props {
  label: ReactNode;
  hint?: ReactNode;
  required?: boolean;
  // Extra metadata rendered on the label row, aligned right (e.g.
  // <ConstraintBadges />).
  meta?: ReactNode;
  children: ReactNode;
  className?: string;
  /** Leave the API's error to a nested field at the same path (a oneOf
   *  branch selector wraps the chosen branch's own field). */
  ignoreApiError?: boolean;
}

// Props the wrapped control may already carry that we need to preserve when
// injecting the generated id / description link.
type ControlProps = {
  id?: string;
  "aria-describedby"?: string;
  "aria-invalid"?: boolean;
};

export default function Field({
  label,
  hint,
  required,
  meta,
  children,
  className = "",
  ignoreApiError,
}: Props) {
  // Set inside a SchemaField body: its json-path, the target of « Aller au
  // champ », and the API's error for it after the last request.
  const { path: fieldPath, error: apiError } = useFieldError();
  const error = ignoreApiError ? undefined : apiError;
  // Tie the label to its control programmatically (screen readers, `getByLabel`)
  // rather than relying on visual proximity. We inject the generated id into a
  // single element child, preserving any id/aria-describedby it already sets.
  const generatedId = useId();
  const hasHint = hint != null && hint !== "";
  const hintId = hasHint ? `${generatedId}-hint` : undefined;
  const errorId = error ? `${generatedId}-error` : undefined;

  let control = children;
  let controlId = generatedId;
  if (isValidElement<ControlProps>(children)) {
    const existing = children.props;
    controlId = existing.id ?? generatedId;
    control = cloneElement(children, {
      id: controlId,
      "aria-describedby":
        [existing["aria-describedby"], errorId, hintId]
          .filter(Boolean)
          .join(" ") || undefined,
      ...(error ? { "aria-invalid": true } : {}),
    });
  }

  return (
    <div
      className={cn("space-y-1", className)}
      data-field-path={fieldPath || undefined}
    >
      <div className="flex items-start justify-between gap-2">
        <Label htmlFor={controlId} className="shrink-0 text-xs font-semibold">
          {label}
          {required && (
            <span className="text-destructive ml-0.5" aria-hidden>
              *
            </span>
          )}
        </Label>
        {meta}
      </div>
      <div
        className={cn(
          error &&
            "[&_[role=combobox]]:border-destructive [&_input]:border-destructive",
        )}
      >
        {control}
      </div>
      {error && <FieldError id={errorId} message={error} />}
      <FieldHint hint={hint} id={hintId} />
    </div>
  );
}

export function FieldError({ id, message }: { id?: string; message: string }) {
  return (
    <p id={id} className="text-destructive text-xs">
      Refusé par l&apos;API : {message}
    </p>
  );
}

// Pastel badge colour per constraint category.
const TONE_VARIANT: Record<
  ConstraintTone,
  "info" | "success" | "warn" | "neutral"
> = {
  type: "info",
  format: "success",
  constraint: "warn",
  pattern: "neutral",
};

// Renders the type + constraints of a schema as compact, pastel-coloured
// plain-language badges next to a field's label. Returns null when the schema
// carries nothing worth showing, so it can be passed liberally without
// producing empty rows.
export function ConstraintBadges({ schema }: { schema?: JsonSchema }) {
  const parts = describeConstraints(schema);
  if (parts.length === 0) return null;
  return (
    <div className="flex min-w-0 flex-1 flex-wrap justify-end gap-1">
      {parts.map((p) =>
        p.detail ? (
          <PatternBadge key={p.label} label={p.label} detail={p.detail} />
        ) : (
          <Badge
            key={p.label}
            variant={TONE_VARIANT[p.tone]}
            className={CONSTRAINT_BADGE_CLASS}
          >
            {p.label}
          </Badge>
        ),
      )}
    </div>
  );
}

const CONSTRAINT_BADGE_CLASS = "px-1.5 py-0 text-[10px] font-normal";

function PatternBadge({ label, detail }: { label: string; detail: string }) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <Badge
          variant={TONE_VARIANT.pattern}
          className={cn(CONSTRAINT_BADGE_CLASS, "max-w-full justify-start")}
        >
          <span className="truncate">{label}</span>
        </Badge>
      </TooltipTrigger>
      <TooltipContent side="bottom" className="max-w-md break-all">
        Expression attendue : <span className="font-mono">{detail}</span>
      </TooltipContent>
    </Tooltip>
  );
}

// Renders a field description. OpenAPI `description`s are Markdown: multi-line
// docs (headings, bullet lists, code spans from a block scalar) get full
// block rendering — collapsible and at the compact "dense" scale so they stay
// subtle. Single-line strings that still carry Markdown syntax (inline code,
// bold, links) render inline so the markup isn't shown literally. Plain
// one-liners keep the tiny hint style. Non-string nodes pass through as-is.
export function FieldHint({ hint, id }: { hint?: ReactNode; id?: string }) {
  if (hint == null || hint === "") return null;
  if (typeof hint === "string" && looksLikeMarkdown(hint)) {
    if (hint.includes("\n")) {
      return (
        <div id={id} className="mt-1">
          <Markdown content={hint} collapsible dense />
        </div>
      );
    }
    return (
      <p id={id} className="text-muted-foreground text-[10px]">
        <Markdown content={hint} inline />
      </p>
    );
  }
  return (
    <p id={id} className="text-muted-foreground text-[10px]">
      {hint}
    </p>
  );
}

// Heuristic: does this string contain Markdown worth rendering rather than
// showing verbatim? Multi-line text, inline `code`, **bold**, or [links](…).
function looksLikeMarkdown(s: string): boolean {
  return (
    s.includes("\n") ||
    /`[^`]+`/.test(s) ||
    /\*\*[^*]+\*\*/.test(s) ||
    /\[[^\]]+\]\([^)]+\)/.test(s)
  );
}
