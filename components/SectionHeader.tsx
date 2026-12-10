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
    <div className={cn("mb-4 flex items-end justify-between gap-5", className)}>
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
          className="link inline-flex shrink-0 items-center gap-0.5 pb-0.5 text-[13px]"
        >
          {action.label}
          <ArrowUpRight size={13} strokeWidth={1.9} />
        </Link>
      ) : null}
    </div>
  );
}
