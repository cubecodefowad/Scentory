import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "@/lib/ui";

type Props = {
  icon: LucideIcon;
  title: string;
  body: string;
  action?: ReactNode;
  className?: string;
  compact?: boolean;
};

export function EmptyState({ icon: Icon, title, body, action, className, compact }: Props) {
  return (
    <div
      className={cn(
        "flex flex-col items-start rounded-2xl border border-line bg-surface p-6",
        compact ? "" : "sm:p-8",
        className,
      )}
    >
      <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-surface-2 text-ink-soft">
        <Icon size={18} strokeWidth={1.7} />
      </span>
      <h3 className="mt-4 text-[17px] font-semibold tracking-[-0.02em]">{title}</h3>
      <p className="mt-1 max-w-[52ch] text-[13px] leading-relaxed text-ink-soft">{body}</p>
      {action ? <div className="mt-4">{action}</div> : null}
    </div>
  );
}
