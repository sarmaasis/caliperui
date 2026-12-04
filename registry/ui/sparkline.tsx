import { useId, type ComponentProps } from "react";
import { cn } from "./lib/cn";
import "./sparkline.css";

export type SparklineProps = Omit<ComponentProps<"svg">, "values"> & {
  values: readonly number[];
  label: string;
};

export function Sparkline({
  values,
  label,
  className,
  ...props
}: SparklineProps) {
  const width = 100;
  const height = 36;
  const min = Math.min(...values);
  const max = Math.max(...values);
  const span = max - min || 1;
  const points = values.map((value, index) => {
    const x =
      values.length === 1 ? width / 2 : (index / (values.length - 1)) * width;
    const y = height - ((value - min) / span) * (height - 4) - 2;
    return [x, y] as const;
  });
  const line = points
    .map(([x, y], index) => `${index === 0 ? "M" : "L"}${x},${y}`)
    .join(" ");
  const fill = `${line} L${width},${height} L0,${height} Z`;
  const washId = useId();
  const [endX, endY] = points.at(-1) ?? [0, 0];

  return (
    <svg
      data-slot="sparkline"
      viewBox={`0 0 ${width} ${height}`}
      preserveAspectRatio="none"
      role="img"
      aria-label={label}
      className={cn("h-9 w-full overflow-visible text-[var(--chart-1)]", className)}
      {...props}
    >
      <defs>
        <linearGradient id={washId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="currentColor" stopOpacity="0.16" />
          <stop offset="1" stopColor="currentColor" stopOpacity="0" />
        </linearGradient>
      </defs>
      <path key={`wash-${values.join(",")}`} data-slot="sparkline-wash" d={fill} fill={`url(#${washId})`} />
      <path
        key={values.join(",")}
        data-slot="sparkline-line"
        d={line}
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
        vectorEffect="non-scaling-stroke"
        pathLength={100}
      />
      {/* The latest value as a dot. A zero-length stroke with a round cap stays a circle however the box is stretched. */}
      <path
        key={`end-${values.join(",")}`}
        data-slot="sparkline-end"
        d={`M${endX},${endY}h0`}
        stroke="currentColor"
        strokeWidth="5"
        strokeLinecap="round"
        vectorEffect="non-scaling-stroke"
      />
    </svg>
  );
}
