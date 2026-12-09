import type { Metadata } from "next";

import { SHOP_NAME } from "@/lib/shop";
import { Board } from "./board";
import { LoginForm } from "./login-form";
import { Pencil } from "./pencil";
import { PointerLean } from "./pointer-lean";
import { Crayon, Float, PaperClip } from "./supplies";
import "./login.css";

export const metadata: Metadata = { title: "Sign in" };

/*
  The sign-in page is a spiral notebook lying open on a desk: the left page is
  the chalkboard (the store, what the app is for, floating supplies), the right
  page is the form, and wire rings bind the two. The pencil ties it together:
  it underlines "Sign in" when the page opens, then lies across both pages.
  On a phone the notebook fills the screen, bound along the top like a pad.
  The motion lives in login.css.
*/
export default function LoginPage() {
  return (
    <main>
      <PointerLean className="relative flex min-h-dvh overflow-clip bg-[#fdfdfa] lg:items-center lg:justify-center lg:bg-[#e7ede9] lg:bg-[radial-gradient(#c3cec8_1.2px,transparent_1.2px)] lg:bg-size-[1.4rem_1.4rem] lg:p-10">
        <div className="relative grid w-full grid-rows-[auto_1fr] lg:max-w-[68rem] lg:grid-cols-[minmax(0,1.04fr)_minmax(0,1fr)] lg:grid-rows-1">
          {/* A yellow sheet under the notebook, askew, and loose things on the desk around it. */}
          <div aria-hidden className="absolute -inset-x-6 inset-y-5 hidden -rotate-2 rounded-[2.5rem] bg-pencil lg:block" />
          <div aria-hidden className="absolute inset-0 hidden rounded-[2rem] shadow-[0_32px_60px_-18px_rgb(20_48_38/0.45)] lg:block" />
          <div aria-hidden className="pointer-events-none absolute inset-0 z-20 hidden lg:block">
            <Float className="-top-7 left-[30%] w-40" turn={-14} depth={34} delay={1} pace={7}>
              <Crayon colour="#d5483b" shade="#b23328" tint="#f3b2aa" />
            </Float>
            <Float className="-right-24 -bottom-3 w-44" turn={62} depth={40} delay={1.15} pace={8}>
              <Crayon colour="#2f7fc4" shade="#2264a0" tint="#b4d6f1" />
            </Float>
            <Float className="-top-6 right-[9%] w-7" turn={28} depth={26} delay={1.3} pace={6}>
              <PaperClip colour="#8d9a94" />
            </Float>
            <Float className="-bottom-9 left-[38%] w-6" turn={-64} depth={30} delay={1.4} pace={6.5}>
              <PaperClip colour="#d5483b" />
            </Float>
          </div>

          <Board />

          <div className="relative z-10 flex justify-center bg-[#fdfdfa] px-6 pt-24 pb-10 lg:items-center lg:rounded-r-[2rem] lg:px-12 lg:py-12">
            <div aria-hidden className="signin-rings" />

            {/* A size container, so the pencil can measure the column it rests above. */}
            <div className="@container w-full max-w-sm lg:max-w-[22rem]">
              {/* Room above the heading for the pencil to lie in. */}
              <div className="hidden h-20 lg:block" />

              <h1 className="text-[2.75rem] leading-none font-bold tracking-tight lg:text-[3.25rem]">
                Sign in
                <span className="sr-only"> to the {SHOP_NAME} inventory</span>
              </h1>
              <div aria-hidden className="signin-stroke mt-1.5">
                <svg viewBox="0 0 160 12" preserveAspectRatio="none" className="signin-line">
                  <path
                    d="M2 7C22 3 40 9 60 6s38-3 58 1 28 1 40-2"
                    fill="none"
                    stroke="#33373a"
                    strokeWidth="3"
                    strokeLinecap="round"
                    vectorEffect="non-scaling-stroke"
                  />
                </svg>
                <div className="signin-pencil">
                  <Pencil />
                </div>
              </div>

              <p className="mt-5 text-muted-foreground">Use the account that was set up for you.</p>
              <LoginForm />
              <p className="mt-7 text-sm text-muted-foreground">For store staff only.</p>
            </div>
          </div>
        </div>
      </PointerLean>
    </main>
  );
}
