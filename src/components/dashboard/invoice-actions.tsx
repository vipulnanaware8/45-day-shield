import { CalendarPlus, CheckCircle2, Trash2 } from "lucide-react";
import type { Assessment } from "@/lib/domain/types";
import { googleCalendarUrl, upcomingDeadlines } from "@/lib/services/calendar";

const ICON_BUTTON =
  "inline-flex h-8 w-8 items-center justify-center rounded-md text-zinc-700 hover:bg-zinc-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 dark:text-zinc-300 dark:hover:bg-zinc-800";

interface InvoiceActionsProps {
  assessment: Assessment;
  onMarkPaid: (assessment: Assessment) => void;
  onDelete: (assessment: Assessment) => void;
}

/** Per-row actions: record a payment, add the deadline to Google Calendar, or delete. */
export function InvoiceActions({ assessment, onMarkPaid, onDelete }: InvoiceActionsProps) {
  const { invoiceNo, supplierName } = assessment.invoice;
  const name = `${invoiceNo} from ${supplierName}`;

  return (
    <div className="flex gap-1">
      {assessment.outstanding > 0 && (
        <button
          type="button"
          className={ICON_BUTTON}
          aria-label={`Mark ${name} as paid`}
          title="Mark as paid"
          onClick={() => onMarkPaid(assessment)}
        >
          <CheckCircle2 aria-hidden="true" className="h-4 w-4" />
        </button>
      )}
      {upcomingDeadlines([assessment]).length > 0 && (
        <a
          className={ICON_BUTTON}
          href={googleCalendarUrl(assessment)}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={`Add the deadline of ${name} to Google Calendar (opens in a new tab)`}
          title="Add to Google Calendar"
        >
          <CalendarPlus aria-hidden="true" className="h-4 w-4" />
        </a>
      )}
      <button
        type="button"
        className={ICON_BUTTON}
        aria-label={`Delete ${name}`}
        title="Delete"
        onClick={() => onDelete(assessment)}
      >
        <Trash2 aria-hidden="true" className="h-4 w-4" />
      </button>
    </div>
  );
}
