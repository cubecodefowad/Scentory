import { ribbonSegments } from "@/lib/accords";
import type { Accord } from "@/lib/types";
import { cn } from "@/lib/ui";

type Props = {
  accords: Accord[];
  count?: number;
  height?: "sm" | "md" | "lg";
  labels?: boolean;
  className?: string;
};

export function AccordRibbon({
  accords,
  count = 5,
  height = "sm",
  labels = false,
  className,
}: Props) {
  const segments = ribbonSegments(accords, count);
  const heights = { sm: "h-[4px]", md: "h-[6px]", lg: "h-[8px]" };

  return (
    <div className={className}>
      <div
        className={cn("flex w-full overflow-hidden rounded-[1px]", heights[height])}
        role="img"
        aria-label={`Accords: ${segments.map((s) => `${s.name} ${s.weight}%`).join(", ")}`}
      >
        {segments.map((segment) => (
          <span
            key={segment.name}
            title={`${segment.name} — ${segment.weight}`}
            style={{
              backgroundColor: segment.colour,
              width: `${segment.weight}%`,
              minWidth: 4,
            }}
            className="block h-full opacity-80"
          />
        ))}
      </div>
      {labels ? (
        <div className="mt-2.5 flex flex-wrap gap-x-4 gap-y-1.5">
          {segments.map((segment) => (
            <span
              key={segment.name}
              className="inline-flex items-center gap-1.5 text-[12px] text-ink-soft"
            >
              <span
                className="inline-block h-1.5 w-1.5 rounded-[1px]"
                style={{ backgroundColor: segment.colour }}
              />
              {segment.name}
              <span className="num text-ink-soft/70">{segment.weight}</span>
            </span>
          ))}
        </div>
      ) : null}
    </div>
  );
}
