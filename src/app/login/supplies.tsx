import type { CSSProperties, ReactNode } from "react";
import { Caveat } from "next/font/google";
import { cn } from "cn";

/*
  The things that float around the sign-in page, drawn flat in the same three
  tones per surface as the pencil (light edge, face, dark edge), plus the
  chalk drawings behind them. All decoration: every one is hidden from screen
  readers by the layer it sits in.
*/

// Handwriting, for the stock card only.
const hand = Caveat({ subsets: ["latin"], weight: "700" });

/**
 * Places one thing. `className` positions and sizes it; `depth` is how far it
 * leans away from the mouse (nearer things move more); `delay` staggers its
 * arrival and `pace` its drifting, so no two move together.
 */
export function Float({
  className,
  turn = 0,
  depth,
  delay,
  pace,
  children,
}: {
  className: string;
  turn?: number;
  depth: number;
  delay: number;
  pace: number;
  children: ReactNode;
}) {
  return (
    <div className={cn("signin-spot", className)} style={{ "--depth": depth, "--delay": `${delay}s`, "--pace": `${pace}s` } as CSSProperties}>
      <div className="signin-drift">
        <div style={{ rotate: `${turn}deg` }}>{children}</div>
      </div>
    </div>
  );
}

export function Notebook() {
  return (
    <svg viewBox="0 0 120 150" className="signin-thing block w-full">
      {/* The pages show along the right and bottom. */}
      <rect x="12" y="10" width="102" height="136" rx="8" fill="#e6ebe8" />
      <rect x="9" y="7" width="102" height="136" rx="8" fill="#fdfdfa" />
      <rect x="4" y="4" width="102" height="136" rx="8" fill="#2f5fb3" />
      <path d="M12 4h12v136H12a8 8 0 0 1-8-8V12a8 8 0 0 1 8-8Z" fill="#234a91" />
      <path d="M24 4h74a8 8 0 0 1 8 8v6H24Z" fill="#4675c4" />
      <rect x="40" y="30" width="52" height="40" rx="4" fill="#fff" />
      <path d="M48 44h36M48 55h22" stroke="#a9c6e4" strokeWidth="3.5" strokeLinecap="round" />
    </svg>
  );
}

export function Eraser() {
  return (
    <svg viewBox="0 0 120 60" className="signin-thing block w-full">
      <rect x="2" y="6" width="116" height="48" rx="9" fill="#e58b8b" />
      <path d="M11 6h98a9 9 0 0 1 9 9v3H2v-3a9 9 0 0 1 9-9Z" fill="#f0a9a9" />
      <path d="M2 42h116v3a9 9 0 0 1-9 9H11a9 9 0 0 1-9-9Z" fill="#cf7474" />
      {/* The paper sleeve */}
      <rect x="30" y="3" width="62" height="54" rx="2" fill="#fdfdfa" />
      <rect x="30" y="3" width="62" height="13" rx="2" fill="#fff" />
      <rect x="30" y="45" width="62" height="12" rx="2" fill="#e6ebe8" />
      <rect x="30" y="24" width="62" height="12" fill="#27509f" />
    </svg>
  );
}

export function Ruler() {
  return (
    <svg viewBox="0 0 300 46" className="signin-thing block w-full">
      <rect x="2" y="3" width="296" height="40" rx="4" fill="#e7c88c" />
      <rect x="2" y="3" width="296" height="9" rx="4" fill="#f2dcae" />
      <rect x="2" y="34" width="296" height="9" rx="4" fill="#cfab68" />
      {/* A long mark every centimetre, a short one between. */}
      <g stroke="#6b4e1e" strokeWidth="2" strokeLinecap="round">
        {Array.from({ length: 27 }, (_, i) => (
          <path key={i} d={`M${20 + i * 10} 4v${i % 2 === 0 ? 15 : 8}`} />
        ))}
      </g>
      <circle cx="282" cy="30" r="4" fill="#6b4e1e" fillOpacity="0.5" />
    </svg>
  );
}

export function Crayon({ colour, shade, tint }: { colour: string; shade: string; tint: string }) {
  return (
    <svg viewBox="0 0 160 30" className="signin-thing block w-full">
      <rect x="2" y="3" width="120" height="24" rx="3" fill={colour} />
      <path d="M122 6h7l29 9-29 9h-7Z" fill={colour} />
      <path d="M122 15h36l-29 9h-7Z" fill={shade} />
      {/* The paper wrapper */}
      <rect x="20" y="3" width="84" height="24" fill={tint} />
      <path d="M29 3v24M95 3v24" stroke={colour} strokeWidth="3.5" />
      <rect x="2" y="3" width="120" height="6" rx="3" fill="#fff" fillOpacity="0.28" />
      <rect x="2" y="20" width="120" height="7" rx="3" fill={shade} fillOpacity="0.55" />
    </svg>
  );
}

export function PaperClip({ colour }: { colour: string }) {
  return (
    <svg viewBox="26 6 48 88" className="signin-thing block w-full" fill="none" stroke={colour} strokeWidth="5" strokeLinecap="round">
      <path d="M38 30v40a12 12 0 0 0 24 0V26a8 8 0 0 0-16 0v40a4 4 0 0 0 8 0V34" />
    </svg>
  );
}

/**
 * A stock card, the kind kept with a box on the shelf, filled in by hand. It
 * is the sum the whole app exists to answer: how much is old, how much is new.
 */
export function StockCard() {
  const rows = [
    ["Old stock", "20"],
    ["New delivery", "50"],
    ["On the shelf", "70"],
  ];
  return (
    <div className={cn("signin-thing rounded-md bg-[#fdfdfa] px-3.5 pt-2 pb-3 text-[#1f3f8f]", hand.className)}>
      <p className="signin-written border-b-2 border-[#e0685e]/70 text-[1.55rem] leading-8" style={{ "--row": 0 } as CSSProperties}>
        Ballpens
      </p>
      {rows.map(([what, count], i) => (
        <p key={what} className="flex justify-between gap-4 border-b border-[#a9c6e4] text-[1.3rem] leading-7">
          <span className="signin-written" style={{ "--row": i + 1 } as CSSProperties}>
            {what}
          </span>
          <span className="signin-written" style={{ "--row": i + 1.4 } as CSSProperties}>
            {count}
          </span>
        </p>
      ))}
    </div>
  );
}

const CHALK_DRAWINGS = {
  star: <path pathLength={1} d="M50 12 59.4 37.1 86.1 38.3 65.2 54.9 72.3 80.7 50 66 27.7 80.7 34.8 54.9 13.9 38.3 40.6 37.1Z" />,
  setSquare: (
    <>
      <path pathLength={1} d="M14 84h72L14 16Z" />
      <path pathLength={1} d="M28 72h27L28 46Z" />
    </>
  ),
};

/** A drawing in chalk that sketches itself. Needs <ChalkEdge /> somewhere on the page. */
export function Chalk({ drawing, className }: { drawing: keyof typeof CHALK_DRAWINGS; className?: string }) {
  return (
    <svg viewBox="0 0 100 100" className={cn("signin-chalk", className)} filter="url(#chalk-edge)">
      {CHALK_DRAWINGS[drawing]}
    </svg>
  );
}

/** Roughens chalk strokes so they do not look ruled. */
export function ChalkEdge() {
  return (
    <svg aria-hidden className="absolute size-0">
      <filter id="chalk-edge">
        <feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="2" seed="4" result="grain" />
        <feDisplacementMap in="SourceGraphic" in2="grain" scale="1.8" />
      </filter>
    </svg>
  );
}
