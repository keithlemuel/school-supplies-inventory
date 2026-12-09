import Link from "next/link";
import { cache, Suspense } from "react";
import { LogOut, Menu } from "lucide-react";

import { MobileMenu } from "@/components/app-shell/mobile-menu";
import { MenuLinks, MobileTabs, NavLinks, OldStockBadge } from "@/components/app-shell/nav-links";
import { SignOutForm } from "@/components/app-shell/sign-out-form";
import { getCurrentUser } from "@/features/auth/session";
import { countOpenBatches } from "@/features/inventory/queries";
import { Brand } from "@/components/brand";

export default function AppLayout({ children }: LayoutProps<"/">) {
  return (
    <div className="min-h-dvh lg:grid lg:grid-cols-[15.5rem_minmax(0,1fr)] print:block print:min-h-0">
      <aside className="hidden bg-board text-white lg:sticky lg:top-0 lg:flex lg:h-dvh lg:flex-col lg:overflow-y-auto lg:px-4 lg:py-6 print:hidden">
        <Link href="/" className="mb-7 block rounded-md px-1 outline-none focus-visible:ring-3 focus-visible:ring-white/60">
          <Brand detail="Inventory" onDark />
        </Link>
        <Suspense fallback={<div className="h-24 rounded-md bg-white/10" />}>
          <Sidebar />
        </Suspense>
        <div className="mt-auto border-t border-white/12 pt-4">
          <Suspense fallback={<div className="h-10" />}>
            <Account />
          </Suspense>
        </div>
      </aside>

      <div className="flex min-w-0 flex-col">
        {/*
          Phone only: a slim bar with the name and the less-used pages.
          `data-covers` tells dropdowns and the calendar how much of the top of the screen it hides.
        */}
        <header
          data-covers="top"
          className="sticky top-0 z-30 flex h-14 items-center justify-between bg-board pr-2 pl-4 text-white lg:hidden print:hidden"
        >
          <Link href="/" className="min-w-0 rounded-md outline-none focus-visible:ring-3 focus-visible:ring-white/60">
            <Brand markClassName="size-8" onDark />
          </Link>
          <MobileMenu
            button={
              <>
                <span className="relative">
                  <Menu className="size-5.5" />
                  <Suspense>
                    <OldStockDot />
                  </Suspense>
                </span>
                <span className="sr-only">More pages</span>
              </>
            }
          >
            {/*
              The links mark the page you are on. For an item's or an order's page the address is only known
              when someone visits, so that part waits in a Suspense, the same as the tab bar below.
            */}
            <Suspense>
              <MenuLinks
                oldStock={
                  <Suspense>
                    <OldStockCount />
                  </Suspense>
                }
              />
            </Suspense>
            <SignOutForm>
              <button className="flex h-11 w-full items-center gap-3 rounded px-3 font-medium hover:bg-muted">
                <LogOut className="size-4.5" /> Sign out
              </button>
            </SignOutForm>
          </MobileMenu>
        </header>

        <main className="mx-auto w-full max-w-[76rem] flex-1 px-4 pt-5 pb-[calc(5.5rem+env(safe-area-inset-bottom))] lg:px-10 lg:py-9 print:max-w-none print:p-0">
          {children}
        </main>
      </div>

      <Suspense>
        <MobileTabs />
      </Suspense>
    </div>
  );
}

/** How many deliveries count as old. Shown in three places, asked for once per page load. */
const countOldBatches = cache(async () => {
  await getCurrentUser();
  return countOpenBatches("old");
});

async function Sidebar() {
  return <NavLinks oldBatches={await countOldBatches()} />;
}

/** A red dot on the phone menu button while there is old stock to clear, since Old stock is inside that menu. */
async function OldStockDot() {
  const old = await countOldBatches();
  if (old === 0) return null;
  return (
    <span aria-hidden className="absolute -top-0.5 -right-1 size-2.5 rounded-full bg-old-on-board ring-2 ring-board" />
  );
}

/** The count beside Old stock in the phone menu. */
async function OldStockCount() {
  return <OldStockBadge count={await countOldBatches()} />;
}

async function Account() {
  const user = await getCurrentUser();
  return (
    <div className="flex items-center gap-2 px-1">
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-semibold">{user.fullName}</p>
        <p className="truncate text-xs text-white/60">{user.username}</p>
      </div>
      <SignOutForm>
        <button
          title="Sign out"
          className="flex size-9 items-center justify-center rounded-md text-white/75 outline-none hover:bg-white/10 hover:text-white focus-visible:ring-3 focus-visible:ring-white/60"
        >
          <LogOut className="size-4.5" />
          <span className="sr-only">Sign out</span>
        </button>
      </SignOutForm>
    </div>
  );
}
