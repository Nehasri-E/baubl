import type { Dot } from "@/lib/generate";
import { TIERS, TREE_TOP } from "@/lib/tree-geometry";
import { cn } from "@/lib/utils";

/**
 * Flat front-on picture of a tree. Used wherever we need a thumbnail without rendering WebGL
 * (profile cards, vendor portfolios, order cards).
 */
export function TreeThumb({
  dots,
  className,
  night = true,
}: {
  dots: Dot[];
  className?: string;
  night?: boolean;
}) {
  // world units → svg units (x ∈ [-2,2], y ∈ [0,4.4])
  const sx = (x: number) => 50 + x * 22;
  const sy = (y: number) => 92 - y * 19;
  return (
    <svg
      viewBox="0 0 100 100"
      preserveAspectRatio="xMidYMid slice"
      className={cn("h-full w-full", className)}
      role="img"
      aria-label="Tree preview"
    >
      <rect width="100" height="100" fill={night ? "#0d1830" : "#e8f0f3"} />
      <ellipse cx="50" cy="112" rx="80" ry="26" fill="#e3eef6" />
      <rect x="47" y={sy(0.6)} width="6" height={sy(0.2) - sy(0.6)} fill="#5b3a26" />
      {TIERS.map((t, i) => (
        <polygon
          key={i}
          points={`${sx(0)},${sy(t.base + t.height)} ${sx(-t.radius)},${sy(t.base)} ${sx(t.radius)},${sy(t.base)}`}
          fill={["#27704f", "#2f7f5c", "#379069"][i]}
          stroke="#0f2b2e"
          strokeWidth="0.8"
          strokeLinejoin="round"
        />
      ))}
      {dots.map((d, i) =>
        d.kind === "star" ? (
          <polygon
            key={i}
            fill={d.color}
            stroke="#0f2b2e"
            strokeWidth="0.5"
            points={starPoints(sx(d.x), sy(Math.min(d.y, TREE_TOP + 0.2)), 5)}
          />
        ) : (
          <circle
            key={i}
            cx={sx(d.x)}
            cy={sy(d.y)}
            r={d.kind === "lights" ? 1.1 : 2.1}
            fill={d.color}
            stroke="#0f2b2e"
            strokeWidth="0.4"
          />
        ),
      )}
    </svg>
  );
}

function starPoints(cx: number, cy: number, r: number) {
  const pts: string[] = [];
  for (let i = 0; i < 10; i++) {
    const rad = i % 2 === 0 ? r : r * 0.45;
    const a = (i / 10) * Math.PI * 2 - Math.PI / 2;
    pts.push(`${(cx + Math.cos(a) * rad).toFixed(2)},${(cy + Math.sin(a) * rad).toFixed(2)}`);
  }
  return pts.join(" ");
}
