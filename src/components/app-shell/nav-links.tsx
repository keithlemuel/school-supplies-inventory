"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { cn } from "cn";

import { isCurrent, PHONE_MENU, PHONE_TABS, SIDEBAR_ACTIONS, SIDEBAR_LIST } from "./destinations";

/** How many old deliveries are waiting, beside the Old stock link. Nothing when there are none. */
export function OldStockBadge({ count }: { count: number }) {
  if (count === 0) return null;
  return (
    <span className="tabular ml-auto rounded-full bg-old px-2 py-px text-xs font-bold text-white">
      {count > 99 ? "99+" : count}
      <span className="sr-only"> old {count === 1 ? "delivery" : "deliveries"}</span>
    </span>
  );
}

/** Desktop sidebar: the two everyday actions on top, then the places to look things up. */
export function NavLinks({ oldBatches }: { oldBatches: number }) {
  const pathname = usePathname();
  const focus = "outline-none focus-visible:ring-3 focus-visible:ring-white/60";

  return (
    <nav aria-label="Main" className="flex flex-col gap-6">
      <div className="grid gap-2">
        {SIDEBAR_ACTIONS.map((action, index) => (
          <Link
            key={action.href}
            href={action.href}
            aria-current={isCurrent(action, pathname) ? "page" : undefined}
            className={cn(
              "flex h-11 items-center gap-2.5 rounded-md px-4 font-bold transition-colors",
              // The first one is the main action, so it alone gets the pencil yellow.
              index === 0 ? "bg-pencil text-board-deep hover:bg-pencil-deep" : "border border-white/30 text-white hover:bg-white/10",
              focus,
            )}
          >
            <action.icon className="size-5" />
            {action.label}
          </Link>
        ))}
      </div>

      <ul className="flex flex-col gap-1">
        {SIDEBAR_LIST.map((item) => {
          const active = isCurrent(item, pathname);
          return (
            <li key={item.href}>
              <Link
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex h-10 items-center gap-3 rounded-md px-3 text-[0.95rem] font-medium transition-colors",
                  focus,
                  active ? "bg-white/14 text-white" : "text-white/72 hover:bg-white/8 hover:text-white",
                )}
              >
                <item.icon className="size-4.5 shrink-0" />
                {item.label}
                {item.countsOldStock ? <OldStockBadge count={oldBatches} /> : null}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

/**
 * Phone navigation: a tab bar within thumb reach, with stock in and out in the
 * middle. Old stock lives in the header menu instead, with its count.
 */
export function MobileTabs() {
  const pathname = usePathname();

  return (
    // `data-covers` tells dropdowns and the calendar how much of the bottom of the screen this bar hides.
    <nav
      aria-label="Main"
      data-covers="bottom"
      className="fixed inset-x-0 bottom-0 z-30 border-t bg-white pb-[env(safe-area-inset-bottom)] lg:hidden print:hidden"
    >
      <ul className="mx-auto grid max-w-xl auto-cols-fr grid-flow-col">
        {PHONE_TABS.map((tab) => {
          const active = isCurrent(tab, pathname);
          return (
            <li key={tab.href}>
              <Link
                href={tab.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "relative flex h-16 flex-col items-center justify-center gap-1 text-[0.7rem] font-semibold outline-none transition-colors focus-visible:bg-muted",
                  active ? "text-board" : "text-muted-foreground",
                )}
              >
                {active ? <span aria-hidden className="absolute inset-x-5 top-0 h-0.5 rounded-b bg-board" /> : null}
                <tab.icon className="size-5.5" />
                {tab.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

/**
 * The links in the phone header's menu: the pages that do not fit the tab bar.
 * `oldStock` is the count of old deliveries, passed in ready-made so the links
 * show at once while the count is still being fetched.
 */
export function MenuLinks({ oldStock }: { oldStock: ReactNode }) {
  const pathname = usePathname();

  return PHONE_MENU.map((item) => (
    <Link
      key={item.href}
      href={item.href}
      aria-current={isCurrent(item, pathname) ? "page" : undefined}
      className="flex h-11 items-center gap-3 rounded px-3 font-medium hover:bg-muted"
    >
      <item.icon className="size-4.5" /> {item.label}
      {item.countsOldStock ? oldStock : null}
    </Link>
  ));
}
