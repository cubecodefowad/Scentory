import Link from "next/link";
import type { ReactNode } from "react";
import { ArrowUpRight } from "lucide-react";
import { cn } from "@/lib/ui";

type Props = {
  title: string;
  eyebrow?: string;
  action?: { label: string; href: string };
  children?: ReactNode;
  className?: string;
};

export function SectionHeader({ title, eyebrow, action, children, className }: Props) {
  return (
    <div
      className={cn(
        "mb-4 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between sm:gap-5",
        className,
      )}
    >
      <div className="min-w-0">
        {eyebrow ? <p className="mb-1 text-[12px] text-ink-soft">{eyebrow}</p> : null}
        <h2 className="text-[20px] font-semibold tracking-[-0.02em]">{title}</h2>
        {children ? (
          <div className="mt-1 max-w-[62ch] text-[13px] leading-relaxed text-ink-soft">
            {children}
          </div>
        ) : null}
      </div>
      {action ? (
        <Link
          href={action.href}
          className="link inline-flex shrink-0 items-center gap-0.5 self-start text-[13px] sm:self-auto sm:pb-0.5"
        >
          {action.label}
          <ArrowUpRight size={13} strokeWidth={1.9} />
        </Link>
      ) : null}
    </div>
  );
}
