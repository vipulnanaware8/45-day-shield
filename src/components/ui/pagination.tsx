import { SECONDARY_BUTTON } from "./styles";

interface PaginationProps {
  /** Accessible name of the navigation landmark. */
  label: string;
  page: number;
  pageCount: number;
  onChange: (page: number) => void;
}

/** Previous / next pager; renders nothing when everything fits on one page. */
export function Pagination({ label, page, pageCount, onChange }: PaginationProps) {
  if (pageCount <= 1) return null;
  return (
    <nav aria-label={label} className="flex items-center gap-3">
      <button
        type="button"
        className={SECONDARY_BUTTON}
        disabled={page <= 1}
        onClick={() => onChange(page - 1)}
      >
        Previous
      </button>
      <span className="text-sm tabular-nums">
        Page {page} of {pageCount}
      </span>
      <button
        type="button"
        className={SECONDARY_BUTTON}
        disabled={page >= pageCount}
        onClick={() => onChange(page + 1)}
      >
        Next
      </button>
    </nav>
  );
}
