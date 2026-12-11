import type { Accord } from "@/lib/types";
import { cn } from "@/lib/ui";

type Props = {
  accords?: Accord[];
  className?: string;
  variant?: "flacon" | "dropper";
  /** Alt text. Pass the fragrance name where the card shows one. */
  label?: string;
};

/**
 * A quiet, monochrome bottle drawing. It is not product photography and it
 * carries no accord colour; that stays in the ribbon.
 */
export function Bottle({ className, label = "Bottle illustration" }: Props) {
  return (
    <svg
      viewBox="0 0 120 160"
      role="img"
      aria-label={label}
      focusable="false"
      className={cn("h-full w-auto", className)}
    >
      <rect x="48" y="10" width="24" height="13" rx="3" fill="var(--ink-3)" opacity="0.65" />
      <rect x="54" y="23" width="12" height="15" rx="1" fill="var(--line-strong)" />
      <rect
        x="29"
        y="38"
        width="62"
        height="110"
        rx="14"
        fill="var(--bottle)"
        stroke="var(--line-strong)"
        strokeWidth="1.2"
      />
      <path
        d="M37 52c0-5 4-9 9-9"
        fill="none"
        stroke="var(--line)"
        strokeWidth="2"
        strokeLinecap="round"
      />
      <rect x="40" y="94" width="40" height="32" rx="3" fill="var(--fill)" />
      <line
        x1="47"
        y1="105"
        x2="73"
        y2="105"
        stroke="var(--ink-3)"
        strokeWidth="1.2"
        opacity="0.5"
      />
      <line
        x1="47"
        y1="111"
        x2="65"
        y2="111"
        stroke="var(--ink-3)"
        strokeWidth="1"
        opacity="0.3"
      />
      <line
        x1="47"
        y1="116"
        x2="69"
        y2="116"
        stroke="var(--ink-3)"
        strokeWidth="1"
        opacity="0.3"
      />
    </svg>
  );
}
