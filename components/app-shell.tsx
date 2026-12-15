"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import {
  FolderOpen,
  HelpCircle,
  Menu,
  Route,
  Settings as SettingsIcon,
  type LucideIcon,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Sheet,
  SheetContent,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { Separator } from "@/components/ui/separator";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import ThemeToggle from "@/components/ThemeToggle";
import { EnvSwitcher } from "@/components/EnvSwitcher";
import { IdCollector } from "@/components/IdCollector";
import { UuidGenerator } from "@/components/UuidGenerator";
import { FieldGenerator } from "@/components/FieldGenerator";
import { apiTheme } from "@/lib/design";
import { listApiSummaries, SPECS_CHANGED_EVENT } from "@/lib/specs";
import {
  useAppVersion,
  useHasSpecs,
  useSpecsTag,
  specsTagLabel,
} from "@/hooks/use-app-info";
import {
  useUpdateNotifier,
  type UpdateAvailability,
} from "@/hooks/use-update-notifier";
import { cn } from "@/lib/utils";

export interface NavApiSummary {
  id: string;
  title: string;
}

// Two-tier shell:
//   • sticky top bar     — brand, global actions (sync, theme), mobile hamburger
//   • desktop sidebar    — APIs + Tools navigation
// The API list is loaded client-side from the spec store and refreshed on
// SPECS_CHANGED_EVENT (fired after any sync busts the cache).
export function AppShell({ children }: { children: React.ReactNode }) {
  const [open, setOpen] = React.useState(false);
  const [apis, setApis] = React.useState<NavApiSummary[]>([]);
  // Startup update check (app + specs); drives the dot on « Paramètres ».
  const updates = useUpdateNotifier();

  React.useEffect(() => {
    let cancelled = false;
    const load = () => {
      listApiSummaries().then((list) => {
        if (!cancelled) setApis(list.map((a) => ({ id: a.id, title: a.title })));
      });
    };
    load();
    window.addEventListener(SPECS_CHANGED_EVENT, load);
    return () => {
      cancelled = true;
      window.removeEventListener(SPECS_CHANGED_EVENT, load);
    };
  }, []);

  return (
    <TooltipProvider delayDuration={200}>
      <div className="flex min-h-screen flex-col">
        <TopBar
          apis={apis}
          updates={updates}
          mobileOpen={open}
          onMobileOpenChange={setOpen}
        />
        <div className="flex flex-1 flex-col md:flex-row">
          <aside className="bg-sidebar text-sidebar-foreground border-sidebar-border hidden w-64 shrink-0 flex-col border-r md:flex md:sticky md:top-14 md:h-[calc(100vh-3.5rem)] md:self-start">
            <NavBody apis={apis} updates={updates} />
          </aside>
          {/* @container: pages lay out against this content area's width, not
              the viewport. A viewport media query flips when a Radix overlay
              (Select/DropdownMenu/Sheet) locks body scroll and the scrollbar
              disappears; the container width stays constant (react-remove-scroll
              pads the body to compensate), so container queries don't flip. */}
          <main className="@container min-w-0 flex-1 p-4 md:p-6">{children}</main>
        </div>
      </div>
    </TooltipProvider>
  );
}

function TopBar({
  apis,
  updates,
  mobileOpen,
  onMobileOpenChange,
}: {
  apis: NavApiSummary[];
  updates: UpdateAvailability;
  mobileOpen: boolean;
  onMobileOpenChange: (v: boolean) => void;
}) {
  return (
    <header className="bg-background border-border sticky top-0 z-40 flex h-14 items-center gap-2 border-b px-3 md:px-4">
      <Sheet open={mobileOpen} onOpenChange={onMobileOpenChange}>
        <SheetTrigger asChild>
          <Button
            variant="ghost"
            size="icon"
            aria-label="Ouvrir le menu"
            className="md:hidden"
          >
            <Menu className="size-5" />
          </Button>
        </SheetTrigger>
        <SheetContent
          side="left"
          className="bg-sidebar text-sidebar-foreground w-72 p-0"
        >
          <SheetTitle className="sr-only">Navigation</SheetTitle>
          <NavBody
            apis={apis}
            updates={updates}
            onNavigate={() => onMobileOpenChange(false)}
          />
        </SheetContent>
      </Sheet>
      <Brand />
      <div className="ml-auto flex items-center gap-1">
        <EnvSwitcher />
        <UuidGenerator />
        <FieldGenerator />
        <IdCollector />
        <ThemeToggle variant="icon" />
      </div>
    </header>
  );
}

function NavBody({
  apis,
  updates,
  onNavigate,
}: {
  apis: NavApiSummary[];
  updates: UpdateAvailability;
  onNavigate?: () => void;
}) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [apiFilter, setApiFilter] = React.useState("");
  // An API is "active" while viewing its endpoint list, its Scalar
  // documentation or one of its endpoints.
  const activeApiId =
    pathname === "/api-view" || pathname === "/api-docs"
      ? searchParams.get("id")
      : pathname === "/endpoint"
        ? searchParams.get("api")
        : null;

  // Typing beats scanning only once the list gets long; below that the
  // input is just chrome.
  const filterable = apis.length > 8;
  const q = apiFilter.trim().toLowerCase();
  const visibleApis =
    filterable && q
      ? apis.filter(
          (api) =>
            api.title.toLowerCase().includes(q) ||
            api.id.toLowerCase().includes(q),
        )
      : apis;

  return (
    <div className="flex h-full min-h-0 flex-col">
      <nav className="scrollbar-thin min-h-0 flex-1 overflow-y-auto px-3 pt-4 pb-3">
        <Section title="APIs">
          {filterable && (
            <Input
              value={apiFilter}
              onChange={(e) => setApiFilter(e.target.value)}
              placeholder="Filtrer les APIs…"
              aria-label="Filtrer les APIs"
              className="mb-2 h-8 text-xs"
            />
          )}
          {apis.length === 0 ? (
            <p className="text-muted-foreground px-2 py-1 text-xs">
              Aucune spec trouvée. Suivez les étapes de l&apos;
              <Link href="/" className="underline">
                accueil
              </Link>
              .
            </p>
          ) : visibleApis.length === 0 ? (
            <p className="text-muted-foreground px-2 py-1 text-xs">
              Aucune API ne correspond.
            </p>
          ) : (
            visibleApis.map((api) => {
              const theme = apiTheme(api.id);
              return (
                <NavLink
                  key={api.id}
                  href={`/api-view?id=${encodeURIComponent(api.id)}`}
                  label={api.title}
                  icon={theme.icon}
                  iconBg={cn(theme.bg, theme.text)}
                  active={activeApiId === api.id}
                  onNavigate={onNavigate}
                />
              );
            })
          )}
        </Section>
        <Separator className="my-3" />
        <Section title="Parcours">
          <NavLink
            href="/parcours"
            label="Souscription"
            icon={Route}
            active={pathname === "/parcours"}
            onNavigate={onNavigate}
          />
        </Section>
        <Separator className="my-3" />
        <Section title="Outils">
          <NavLink
            href="/collections"
            label="Import Bruno"
            icon={FolderOpen}
            active={pathname === "/collections"}
            onNavigate={onNavigate}
          />
          <NavLink
            href="/settings"
            label="Paramètres"
            icon={SettingsIcon}
            active={pathname === "/settings"}
            onNavigate={onNavigate}
            badge={updates.app || updates.specs}
          />
          <NavLink
            href="/help"
            label="Aide & diagnostic"
            icon={HelpCircle}
            active={pathname === "/help"}
            onNavigate={onNavigate}
          />
        </Section>
      </nav>
      <div className="border-sidebar-border shrink-0 border-t px-3 pt-2 pb-3">
        <NavFooter appUpdate={updates.app} specsUpdate={updates.specs} />
      </div>
    </div>
  );
}

// App version + which GitLab release the loaded specs came from ("locales" for
// a local-directory sync), pinned at the bottom of the sidebar.
function NavFooter({
  appUpdate,
  specsUpdate,
}: {
  appUpdate: boolean;
  specsUpdate: boolean;
}) {
  const version = useAppVersion();
  const specsTag = useSpecsTag();
  const hasSpecs = useHasSpecs();

  return (
    <div className="text-muted-foreground px-2 pb-2 text-[11px] leading-tight">
      <div className="font-medium">PACKRest{version ? ` v${version}` : ""}</div>
      {appUpdate && (
        <Link
          href="/settings"
          className="mt-0.5 block font-medium whitespace-nowrap text-amber-600 hover:underline dark:text-amber-400"
        >
          Mise à jour disponible
        </Link>
      )}
      <div className="mt-0.5">APIs : {specsTagLabel(specsTag, hasSpecs)}</div>
      {specsUpdate && (
        <Link
          href="/settings"
          className="mt-0.5 block font-medium whitespace-nowrap text-amber-600 hover:underline dark:text-amber-400"
        >
          Mise à jour disponible
        </Link>
      )}
    </div>
  );
}

function Brand() {
  return (
    <Link
      href="/"
      className="group flex items-center gap-2.5 rounded-md leading-tight outline-none focus-visible:ring-2 focus-visible:ring-ring"
    >
      <PACKRestMark className="size-8 shrink-0 transition-transform group-hover:scale-[1.05]" />
      <span className="text-foreground text-base font-semibold tracking-tight">
        PACKRest
      </span>
    </Link>
  );
}

// Brand mark — same daisy as the corner watermark (white petals, gold outline
// and a two-tone amber centre) so the logo, favicon and filigrane all match.
function PACKRestMark({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 200 200"
      className={className}
      aria-hidden
      focusable="false"
    >
      <g fill="#fcd34d" stroke="#b45309" strokeWidth={4} strokeLinejoin="round">
        {Array.from({ length: 18 }).map((_, i) => (
          <ellipse
            key={i}
            cx="100"
            cy="50"
            rx="11"
            ry="37"
            transform={`rotate(${i * 20} 100 100)`}
          />
        ))}
      </g>
      <circle cx="100" cy="100" r="27" fill="#92400e" />
      <circle cx="100" cy="100" r="14" fill="#fcd34d" />
    </svg>
  );
}

function Section({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <div className="space-y-0.5">
      <div className="text-muted-foreground px-2 pt-1 pb-1 text-[10px] font-semibold uppercase tracking-wider">
        {title}
      </div>
      {children}
    </div>
  );
}

function NavLink({
  href,
  label,
  icon: Icon,
  iconBg,
  active,
  onNavigate,
  badge,
}: {
  href: string;
  label: string;
  icon: LucideIcon;
  iconBg?: string;
  active: boolean;
  onNavigate?: () => void;
  /** Show an “update available” dot after the label. */
  badge?: boolean;
}) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <Link
          href={href}
          onClick={onNavigate}
          className={cn(
            "group flex items-center gap-2 rounded-md px-2 py-1.5 text-sm transition-colors",
            active
              ? "bg-sidebar-accent text-sidebar-accent-foreground font-medium"
              : "text-sidebar-foreground hover:bg-sidebar-accent/60",
          )}
        >
          <span
            className={cn(
              "inline-flex h-6 w-6 shrink-0 items-center justify-center rounded",
              iconBg ?? "text-muted-foreground",
            )}
          >
            <Icon size={13} />
          </span>
          <span className="truncate">{label}</span>
          {badge && (
            <span
              className="ml-auto size-1.5 shrink-0 rounded-full bg-amber-500"
              aria-label="Mise à jour disponible"
            />
          )}
        </Link>
      </TooltipTrigger>
      <TooltipContent side="right" className="md:hidden">
        {label}
      </TooltipContent>
    </Tooltip>
  );
}
