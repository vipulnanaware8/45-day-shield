import {
  AlertOctagon,
  CheckCircle2,
  CircleDashed,
  Clock,
  type LucideIcon,
  MinusCircle,
  TimerOff,
} from "lucide-react";
import type { Status } from "@/lib/domain/types";

interface StatusMeta {
  label: string;
  icon: LucideIcon;
  className: string;
}

/** Status is always conveyed by icon + text, never colour alone (WCAG 1.4.1). */
export const STATUS_META: Record<Status, StatusMeta> = {
  OVERDUE: {
    label: "Overdue",
    icon: AlertOctagon,
    className:
      "bg-red-100 text-red-900 ring-red-300 dark:bg-red-950 dark:text-red-100 dark:ring-red-800",
  },
  DUE_SOON: {
    label: "Due soon",
    icon: Clock,
    className:
      "bg-amber-100 text-amber-900 ring-amber-300 dark:bg-amber-950 dark:text-amber-100 dark:ring-amber-800",
  },
  OPEN: {
    label: "Open",
    icon: CircleDashed,
    className:
      "bg-sky-100 text-sky-900 ring-sky-300 dark:bg-sky-950 dark:text-sky-100 dark:ring-sky-800",
  },
  PAID_ON_TIME: {
    label: "Paid on time",
    icon: CheckCircle2,
    className:
      "bg-emerald-100 text-emerald-900 ring-emerald-300 dark:bg-emerald-950 dark:text-emerald-100 dark:ring-emerald-800",
  },
  PAID_LATE: {
    label: "Paid late",
    icon: TimerOff,
    className:
      "bg-orange-100 text-orange-900 ring-orange-300 dark:bg-orange-950 dark:text-orange-100 dark:ring-orange-800",
  },
  NOT_APPLICABLE: {
    label: "Not covered",
    icon: MinusCircle,
    className:
      "bg-zinc-100 text-zinc-800 ring-zinc-300 dark:bg-zinc-800 dark:text-zinc-100 dark:ring-zinc-600",
  },
};

export function StatusBadge({ status }: { status: Status }) {
  const meta = STATUS_META[status];
  const Icon = meta.icon;
  return (
    <span
      className={`inline-flex items-center gap-1 whitespace-nowrap rounded-full px-2 py-0.5 text-xs font-semibold ring-1 ring-inset ${meta.className}`}
    >
      <Icon aria-hidden="true" className="h-3.5 w-3.5" />
      {meta.label}
    </span>
  );
}
