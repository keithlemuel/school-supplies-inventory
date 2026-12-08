import { ImageResponse } from "next/og";

export const size = { width: 180, height: 180 };
export const contentType = "image/png";

/** The icon a phone shows when the inventory is added to the home screen: the yellow notebook on chalkboard green. */
export default function AppleIcon() {
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "center", background: "#1e4638" }}>
        <svg width="136" height="136" viewBox="0 0 48 48">
          <rect x="8" y="3" width="32" height="42" rx="4" fill="#f4bf2d" />
          <path d="M12 3h3.5v42H12a4 4 0 0 1-4-4V7a4 4 0 0 1 4-4Z" fill="#dba312" />
          <rect x="19.5" y="9.5" width="16.5" height="17" rx="2" fill="#ffffff" />
          <path
            d="M18.5 34V14h7.25a6 6 0 0 1 0 12H18.5m7 0 6 8"
            transform="translate(14 4.8) scale(0.55)"
            fill="none"
            stroke="#143026"
            strokeWidth="5.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </div>
    ),
    size,
  );
}
