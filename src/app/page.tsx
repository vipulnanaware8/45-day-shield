import {
  CalendarClock,
  FileWarning,
  IndianRupee,
  LineChart,
  ListOrdered,
  Lock,
  Mail,
  Upload,
} from "lucide-react";
import Link from "next/link";
import { SECONDARY_BUTTON } from "@/components/ui/styles";
import { TrySampleButton } from "@/components/ui/try-sample-button";
import { DEFAULT_BANK_RATE, DEFAULT_TAX_RATE } from "@/lib/domain/constants";
import { section16Interest } from "@/lib/domain/interest";
import { formatInr, formatPercent } from "@/lib/domain/money";

/**
 * Worked example: a ₹10 lakh invoice paid 15 days after a 45-day deadline that falls just
 * before 31 March, at the default tax and bank rates. Computed by the same engine as the app.
 */
const EXAMPLE_AMOUNT = 1_000_000;
const EXAMPLE_TAX = EXAMPLE_AMOUNT * DEFAULT_TAX_RATE;
const EXAMPLE_INTEREST = section16Interest(
  EXAMPLE_AMOUNT,
  "2027-03-16",
  "2027-03-31",
  DEFAULT_BANK_RATE,
);

const FEATURES = [
  {
    icon: CalendarClock,
    title: "Every deadline, computed by law",
    body: "15 days without a written agreement, up to 45 days with one — from the day of acceptance (MSMED Act Sec 15).",
  },
  {
    icon: IndianRupee,
    title: "Tax at risk in rupees",
    body: "See exactly how much deduction each late invoice puts at risk when a payment is late, and what is already lost.",
  },
  {
    icon: ListOrdered,
    title: "Pay-First Plan",
    body: "Have ₹5 lakh this week? An optimiser picks which invoices to pay to protect the most tax and stop the most interest.",
  },
  {
    icon: LineChart,
    title: "Cash forecast",
    body: "Daily balance for the next 30–90 days with the first shortfall date flagged before it happens.",
  },
  {
    icon: Mail,
    title: "Reminder letters for suppliers",
    body: "Micro and small suppliers generate polite, firm or legal-notice reminders with Sec 16 interest calculated.",
  },
  {
    icon: Lock,
    title: "Private by design",
    body: "Your invoices stay in your browser. No account, no server. Google features are opt-in.",
  },
] as const;

export default function Home() {
  return (
    <main id="main" className="mx-auto w-full max-w-6xl px-4 py-12 sm:px-6 sm:py-16">
      <section aria-labelledby="hero" className="max-w-3xl">
        <p className="text-sm font-semibold tracking-wide text-emerald-800 uppercase dark:text-emerald-400">
          Section 43B(h), now 37(2)(g) · MSMED Act Sec 15–16
        </p>
        <h1 id="hero" className="mt-3 text-4xl font-bold tracking-tight sm:text-5xl">
          Never lose a tax deduction on a late MSME payment.
        </h1>
        <p className="mt-5 text-lg leading-8 text-zinc-700 dark:text-zinc-300">
          Since FY 2023-24, if you pay a registered micro or small supplier after 45 days, you
          cannot deduct that expense until the year you actually pay. 45-Day Shield tracks every
          deadline, shows the rupee value at risk, and tells you what to pay first.
        </p>
        <div className="mt-8 flex flex-wrap gap-3">
          <TrySampleButton />
          <Link href="/import" className={SECONDARY_BUTTON}>
            <Upload aria-hidden="true" className="h-4 w-4" />
            Upload your invoices (CSV)
          </Link>
        </div>
      </section>

      <section
        aria-labelledby="example"
        className="mt-14 rounded-2xl border border-amber-300 bg-amber-50 p-6 dark:border-amber-800 dark:bg-amber-950"
      >
        <h2 id="example" className="flex items-center gap-2 text-xl font-semibold">
          <FileWarning aria-hidden="true" className="h-5 w-5" />
          What one late invoice costs
        </h2>
        <dl className="mt-4 grid gap-4 text-sm sm:grid-cols-4">
          <div>
            <dt className="text-zinc-700 dark:text-zinc-300">Invoice from a micro supplier</dt>
            <dd className="text-2xl font-semibold tabular-nums">{formatInr(EXAMPLE_AMOUNT)}</dd>
          </div>
          <div>
            <dt className="text-zinc-700 dark:text-zinc-300">Paid 15 days late, after 31 March</dt>
            <dd className="text-2xl font-semibold">Deduction lost this year</dd>
          </div>
          <div>
            <dt className="text-zinc-700 dark:text-zinc-300">
              Extra tax at {formatPercent(DEFAULT_TAX_RATE, 2)}
            </dt>
            <dd className="text-2xl font-semibold tabular-nums">{formatInr(EXAMPLE_TAX)}</dd>
          </div>
          <div>
            <dt className="text-zinc-700 dark:text-zinc-300">
              Plus Sec 16 interest (never deductible)
            </dt>
            <dd className="text-2xl font-semibold tabular-nums">≈ {formatInr(EXAMPLE_INTEREST)}</dd>
          </div>
        </dl>
      </section>

      <section aria-labelledby="features" className="mt-14">
        <h2 id="features" className="text-2xl font-bold tracking-tight">
          Built for accounts teams, CAs and MSE suppliers
        </h2>
        <ul className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map(({ icon: Icon, title, body }) => (
            <li key={title} className="rounded-xl border border-zinc-200 p-5 dark:border-zinc-800">
              <Icon aria-hidden="true" className="h-6 w-6 text-emerald-700 dark:text-emerald-400" />
              <h3 className="mt-3 font-semibold">{title}</h3>
              <p className="mt-1 text-sm text-zinc-700 dark:text-zinc-300">{body}</p>
            </li>
          ))}
        </ul>
      </section>
    </main>
  );
}
