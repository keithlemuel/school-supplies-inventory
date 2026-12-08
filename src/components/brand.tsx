import { cn } from "cn";

import { SHOP_NAME } from "@/lib/shop";

/*
  The store's logo: a notebook with a taped spine and a name label on its
  cover, labelled R for Rhum's, the way a student labels theirs.

  It comes in two colourings. The usual one is a green cover with a yellow
  spine, for light backgrounds. `onDark` swaps to a yellow cover, for the green
  sidebar and header where a green notebook would disappear.

  The same drawing is the browser tab icon (src/app/icon.svg) and the phone
  home-screen icon (src/app/apple-icon.tsx); change all three together.
*/
export const LOGO_COLOURS = {
  light: { cover: "#1e4638", spine: "#f4bf2d" },
  dark: { cover: "#f4bf2d", spine: "#dba312" },
  label: "#ffffff",
  ink: "#143026",
};

export function BrandMark({ className, onDark = false }: { className?: string; onDark?: boolean }) {
  const { cover, spine } = onDark ? LOGO_COLOURS.dark : LOGO_COLOURS.light;
  return (
    <svg viewBox="0 0 48 48" aria-hidden className={cn("shrink-0", className)}>
      <rect x="8" y="3" width="32" height="42" rx="4" fill={cover} />
      <path d="M12 3h3.5v42H12a4 4 0 0 1-4-4V7a4 4 0 0 1 4-4Z" fill={spine} />
      <rect x="19.5" y="9.5" width="16.5" height="17" rx="2" fill={LOGO_COLOURS.label} />
      <path
        d="M18.5 34V14h7.25a6 6 0 0 1 0 12H18.5m7 0 6 8"
        transform="translate(14 4.8) scale(0.55)"
        fill="none"
        stroke={LOGO_COLOURS.ink}
        strokeWidth="5.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/** The logo with the store's name beside it. `detail` is the small second line. */
export function Brand({
  detail,
  className,
  onDark = false,
  markClassName = "size-10",
  detailClassName = "text-white/65",
}: {
  detail?: string;
  className?: string;
  /** Set on the green sidebar and header. */
  onDark?: boolean;
  markClassName?: string;
  detailClassName?: string;
}) {
  return (
    <span className={cn("flex min-w-0 items-center gap-2.5", className)}>
      <BrandMark className={markClassName} onDark={onDark} />
      <span className="min-w-0 leading-tight">
        <span className="block font-heading text-[1.05rem] leading-[1.15] font-bold">{SHOP_NAME}</span>
        {detail ? <span className={cn("mt-0.5 block text-sm", detailClassName)}>{detail}</span> : null}
      </span>
    </span>
  );
}
