"use client";

import { useRouter } from "next/navigation";
import { Suspense, type ReactNode } from "react";

import { PageLoading } from "@/components/page-loading";

/**
 * Wraps every page's content. It does two jobs:
 *
 * 1. Shows the loading placeholder while the page's data is fetched, so
 *    moving to a page feels instant.
 * 2. Starts the page fresh on every visit. Next.js keeps a page you leave
 *    alive in the background and brings it back with its old state, so a form
 *    would reopen showing the item picked or the text typed last time. The
 *    key changes each time a page is opened through a link, which throws the
 *    old copy away. Going back with the browser's Back button still restores
 *    what was there.
 */
export function PageBoundary({ children }: { children: ReactNode }) {
  const { bfcacheId } = useRouter();
  return (
    <Suspense key={bfcacheId} fallback={<PageLoading />}>
      {children}
    </Suspense>
  );
}
