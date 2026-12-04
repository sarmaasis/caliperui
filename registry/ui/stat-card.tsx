import type { ComponentProps, ReactNode } from "react";
import { cn } from "./lib/cn";

export type StatCardProps = Omit<ComponentProps<"div">, "children"> & {
  label: string;
  value: string | number;
  description?: string;
  change?: ReactNode;
};

export function StatCard({
  label,
  value,
  description,
  change,
  className,
  ...props
}: StatCardProps) {
  return (
    <div
      data-slot="stat-card"
      className={cn("min-w-0 py-4 [overflow-wrap:anywhere]", className)}
      {...props}
    >
      <dl>
        <dt className="text-[13px] leading-5 text-muted-foreground">{label}</dt>
        {/* The change sits on the value's baseline: the number and how it moved read as one line. */}
        <dd className="mt-1.5 flex flex-wrap items-baseline gap-x-2.5 gap-y-1">
          <span className="text-[32px] leading-10 font-semibold tracking-[-0.02em] tabular-nums">{value}</span>
          {change != null && <span data-slot="stat-change" className="text-[13px] leading-5 font-medium tabular-nums">{change}</span>}
        </dd>
      </dl>
      {description && (
        <p className="mt-1 text-xs leading-5 text-muted-foreground">
          {description}
        </p>
      )}
    </div>
  );
}
