import type { DecorKind } from "@/lib/types";

/** Flat sticker-style icon for each decoration kind (tray tiles, summary rows). */
export function DecorIcon({
  kind,
  color,
  className,
}: {
  kind: DecorKind;
  color: string;
  className?: string;
}) {
  const stroke = "#0f2b2e";
  const common = { stroke, strokeWidth: 2.2, strokeLinejoin: "round" as const, strokeLinecap: "round" as const };
  return (
    <svg viewBox="0 0 48 48" className={className} aria-hidden>
      {kind === "star" && (
        <polygon
          {...common}
          fill={color}
          points="24,5 29,18 43,18.5 32,27 36,41 24,33 12,41 16,27 5,18.5 19,18"
        />
      )}
      {kind === "bauble" && (
        <>
          <rect {...common} x="20" y="5" width="8" height="7" rx="1.5" fill="#d9a437" />
          <circle {...common} cx="24" cy="29" r="15" fill={color} />
          <path d="M15 24a10 10 0 0 1 7-7" fill="none" stroke="#fff" strokeOpacity=".7" strokeWidth="2.4" strokeLinecap="round" />
        </>
      )}
      {kind === "lights" && (
        <>
          <path {...common} d="M4 14 Q14 26 24 14 T44 14" fill="none" />
          {[9, 24, 39].map((x, i) => (
            <circle key={x} {...common} cx={x} cy={i === 1 ? 17 : 24} r="5.5" fill={color} />
          ))}
          {[16, 32].map((x) => (
            <circle key={x} {...common} cx={x} cy="33" r="5.5" fill={color} />
          ))}
        </>
      )}
      {kind === "candycane" && (
        <>
          <path {...common} d="M17 42V19a8 8 0 0 1 16 0" fill="none" strokeWidth="7" stroke={stroke} />
          <path d="M17 42V19a8 8 0 0 1 16 0" fill="none" stroke="#fbfdfd" strokeWidth="4" strokeLinecap="round" />
          <path d="M17 42V19a8 8 0 0 1 16 0" fill="none" stroke={color} strokeWidth="4" strokeDasharray="4 5" />
        </>
      )}
      {kind === "gift" && (
        <>
          <rect {...common} x="8" y="18" width="32" height="24" rx="2" fill={color} />
          <rect {...common} x="21" y="18" width="6" height="24" fill="#f2b63c" />
          <rect {...common} x="8" y="26" width="32" height="6" fill="#f2b63c" />
          <path {...common} d="M24 18c-6-9-13-4-8 0M24 18c6-9 13-4 8 0" fill="none" />
        </>
      )}
      {kind === "bell" && (
        <>
          <path {...common} d="M10 36c4-3 4-9 4-14a10 10 0 0 1 20 0c0 5 0 11 4 14z" fill={color} />
          <circle {...common} cx="24" cy="39" r="3.5" fill="#b8861f" />
          <circle {...common} cx="24" cy="9" r="2.5" fill="none" />
        </>
      )}
    </svg>
  );
}
