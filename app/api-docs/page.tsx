"use client";

import { Suspense, useEffect, useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useTheme } from "next-themes";
import { ListTree } from "lucide-react";

import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { loadSpec, SPECS_CHANGED_EVENT } from "@/lib/specs";
import { readSpecFile } from "@/lib/specs-fs";

// Scalar (Vue + ~400 KB of CSS) only loads on this page, and never prerenders.
const ScalarReference = dynamic(() => import("@/components/ScalarReference"), {
  ssr: false,
  loading: () => <ReferenceSkeleton />,
});

interface Loaded {
  title: string;
  content: string;
}

function ReferenceSkeleton() {
  return (
    <div role="status" aria-label="Chargement de la documentation" className="space-y-3">
      <Skeleton className="h-6 w-64" />
      <Skeleton className="h-4 w-full" />
      <Skeleton className="h-4 w-5/6" />
      <Skeleton className="h-64 w-full" />
    </div>
  );
}

async function loadReference(apiId: string): Promise<Loaded | null> {
  const [doc, content] = await Promise.all([loadSpec(apiId), readSpecFile(apiId)]);
  if (!doc || content == null) return null;
  return { title: doc.info.title, content };
}

function ApiDocs() {
  const apiId = useSearchParams().get("id") ?? "";
  const { resolvedTheme } = useTheme();
  const [loaded, setLoaded] = useState<Loaded | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    const load = () => {
      setLoading(true);
      loadReference(apiId)
        .catch(() => null)
        .then((r) => {
          if (cancelled) return;
          setLoaded(r);
          setLoading(false);
        });
    };
    load();
    window.addEventListener(SPECS_CHANGED_EVENT, load);
    return () => {
      cancelled = true;
      window.removeEventListener(SPECS_CHANGED_EVENT, load);
    };
  }, [apiId]);

  const endpointsHref = `/api-view?id=${encodeURIComponent(apiId)}`;

  // resolvedTheme is unknown until next-themes mounts; waiting avoids a remount.
  if (loading || !resolvedTheme) return <ReferenceSkeleton />;
  if (!loaded) {
    return (
      <div className="mx-auto max-w-2xl space-y-3">
        <p className="text-sm">
          API introuvable : <code className="font-mono">{apiId}</code>.
        </p>
        <Link href="/" className="text-primary text-sm underline">
          Retour à l&apos;accueil
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <Breadcrumb>
          <BreadcrumbList>
            <BreadcrumbItem>
              <BreadcrumbLink asChild>
                <Link href="/">Accueil</Link>
              </BreadcrumbLink>
            </BreadcrumbItem>
            <BreadcrumbSeparator />
            <BreadcrumbItem>
              <BreadcrumbLink asChild>
                <Link href={endpointsHref}>{loaded.title}</Link>
              </BreadcrumbLink>
            </BreadcrumbItem>
            <BreadcrumbSeparator />
            <BreadcrumbItem>
              <BreadcrumbPage>Documentation Scalar</BreadcrumbPage>
            </BreadcrumbItem>
          </BreadcrumbList>
        </Breadcrumb>
        <Button asChild variant="outline" size="sm" className="ml-auto">
          <Link href={endpointsHref}>
            <ListTree className="size-4" /> Tester les endpoints
          </Link>
        </Button>
      </div>
      {/* overflow-clip, not -hidden: a scroll container would break Scalar's sticky sidebar. */}
      <div className="bg-card overflow-clip rounded-xl border">
        {/* Scalar reads its colour mode once, at setup: remount on a theme switch. */}
        <ScalarReference
          key={`${apiId}:${resolvedTheme}`}
          content={loaded.content}
          dark={resolvedTheme === "dark"}
        />
      </div>
    </div>
  );
}

export default function ApiDocsPage() {
  return (
    <Suspense>
      <ApiDocs />
    </Suspense>
  );
}
