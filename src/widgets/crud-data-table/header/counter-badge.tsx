import { cn } from "@/shared/libs";

/** Small blue counter pinned to the top-right corner of a toolbar button. */
export function CounterBadge({
  value,
  className,
}: {
  value: number;
  className?: string;
}) {
  if (value <= 0) return null;

  return (
    <span
      aria-hidden="true"
      className={cn(
        "bg-brand-500 pointer-events-none absolute -top-[9px] -right-[9px] flex h-[18px] min-w-[18px] items-center justify-center rounded-full px-1 text-[11px] leading-none font-medium text-white tabular-nums",
        className
      )}
    >
      {value > 99 ? "99+" : value}
    </span>
  );
}
