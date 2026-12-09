"use client";

import { useEffect, useRef, type ReactNode } from "react";

/**
 * Tells its contents where the mouse is, as --px and --py from -1 to 1, so the
 * chalk drawings can lean away from it. Does nothing on touch screens or when
 * the device asks for less motion.
 */
export function PointerLean({ className, children }: { className?: string; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el || !window.matchMedia("(pointer: fine) and (prefers-reduced-motion: no-preference)").matches) return;

    let frame = 0;
    const onMove = (event: PointerEvent) => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        el.style.setProperty("--px", (0.5 - event.clientX / window.innerWidth).toFixed(3));
        el.style.setProperty("--py", (0.5 - event.clientY / window.innerHeight).toFixed(3));
      });
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("pointermove", onMove);
    };
  }, []);

  return (
    <div ref={ref} className={className}>
      {children}
    </div>
  );
}
