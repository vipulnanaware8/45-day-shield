import { INTEREST_RATE_MULTIPLIER, LAW } from "./constants";
import { formatInr, formatPercent, roundMoney } from "./money";
import { provisionFor } from "./provision";
import type { Assessment, IsoDate } from "./types";

export type LetterTone = "POLITE" | "FIRM" | "LEGAL";

export interface LetterInput {
  tone: LetterTone;
  /** The MSE supplier sending the letter. */
  fromName: string;
  /** The buyer who owes the money. */
  toName: string;
  /**
   * Candidate invoices. Only covered invoices with an outstanding balance are used, and a
   * firm reminder or legal notice uses only those already past their deadline (see
   * {@link letterItems}).
   */
  assessments: readonly Assessment[];
  bankRate: number;
  date: IsoDate;
}

export interface Letter {
  subject: string;
  body: string;
  totalOutstanding: number;
  totalInterest: number;
  invoiceCount: number;
}

const SUBJECT: Record<LetterTone, string> = {
  POLITE: "Friendly reminder: payment due under the MSMED Act",
  FIRM: "Overdue payment — interest accruing under Section 16, MSMED Act",
  LEGAL: "Notice of delayed payment under Sections 15, 16 and 18 of the MSMED Act, 2006",
};

function opening(tone: LetterTone, count: number): string {
  const invoices = count === 1 ? "the invoice listed below" : `the ${count} invoices listed below`;
  switch (tone) {
    case "POLITE":
      return `We hope this finds you well. This is a gentle reminder that payment for ${invoices} is due or has passed the time limit allowed under ${LAW.sec15}.`;
    case "FIRM":
      return `Payment for ${invoices} has passed the time limit allowed under ${LAW.sec15}. Interest is now accruing on the outstanding amount.`;
    case "LEGAL":
      return `This is formal notice that payment for ${invoices} remains outstanding beyond the period permitted by ${LAW.sec15}, which cannot exceed 45 days from the day of acceptance.`;
  }
}

function closing(tone: LetterTone): string {
  switch (tone) {
    case "POLITE":
      return "We value our relationship and would be grateful if you could arrange payment at the earliest. Please ignore this note if payment has already been made.";
    case "FIRM":
      return "We request payment of the outstanding amount, together with the interest due, within 7 days of this letter.";
    case "LEGAL":
      return `If the amount, with interest, is not received within 15 days of this notice, we will refer the matter to the Micro and Small Enterprises Facilitation Council under ${LAW.sec18} through the MSME Samadhaan portal (${LAW.samadhaan}), without further notice.`;
  }
}

function invoiceLine(a: Assessment): string {
  const daysOverdue = Math.max(0, -a.daysRemaining);
  const overdueText = daysOverdue > 0 ? `${daysOverdue} days overdue` : `due ${a.deadline}`;
  return `- Invoice ${a.invoice.invoiceNo} dated ${a.invoice.invoiceDate}: outstanding ${formatInr(a.outstanding)}, deadline ${a.deadline} (${overdueText}), interest accrued ${formatInr(a.interestAccrued)}`;
}

/**
 * Invoices a letter of this tone may list. A polite reminder can mention invoices that are
 * merely due; firm and legal letters state that the Sec 15 limit has passed, so they list
 * only invoices that are actually overdue.
 */
export function letterItems(
  assessments: readonly Assessment[],
  tone: LetterTone,
): readonly Assessment[] {
  const outstanding = assessments.filter((a) => a.covered && a.outstanding > 0);
  return tone === "POLITE" ? outstanding : outstanding.filter((a) => a.daysRemaining < 0);
}

/**
 * Builds a payment reminder that an MSE supplier can send to a buyer, citing the
 * MSMED Act and the buyer's own incentive under income-tax law.
 * Returns null when no invoice qualifies for the chosen tone.
 */
export function buildReminderLetter(input: LetterInput): Letter | null {
  const items = letterItems(input.assessments, input.tone);
  if (items.length === 0) return null;

  const totalOutstanding = roundMoney(items.reduce((s, a) => s + a.outstanding, 0));
  const totalInterest = roundMoney(items.reduce((s, a) => s + a.interestAccrued, 0));
  const interestRate = formatPercent(INTEREST_RATE_MULTIPLIER * input.bankRate, 2);
  const openFyEnds = [...new Set(items.map((a) => a.expenseFyEnd))]
    .filter((fyEnd) => fyEnd >= input.date)
    .sort();
  const deductionNote =
    openFyEnds.length > 0
      ? `Paying before ${openFyEnds.join(", ")} helps protect your deduction for the current financial year.`
      : "Prompt payment lets you claim the deduction in the current year.";

  const provisions = [
    ...new Set(items.map((a) => provisionFor(a.invoice.invoiceDate).citation)),
  ].join(" and ");

  const body = [
    `Date: ${input.date}`,
    `To: ${input.toName}`,
    `From: ${input.fromName}`,
    "",
    `Subject: ${SUBJECT[input.tone]}`,
    "",
    "Dear Sir/Madam,",
    "",
    opening(input.tone, items.length),
    "",
    ...items.map(invoiceLine),
    "",
    `Total outstanding: ${formatInr(totalOutstanding)}`,
    `Interest accrued to date: ${formatInr(totalInterest)}`,
    "",
    `Under ${LAW.sec16}, delayed payments attract compound interest with monthly rests at three times the bank rate notified by the Reserve Bank of India (currently ${interestRate} a year). Under ${LAW.sec23}, this interest is not deductible for income tax.`,
    "",
    `Please also note that under ${provisions}, payments to Micro and Small enterprises made after this time limit are deductible only in the year they are actually paid. ${deductionNote}`,
    "",
    closing(input.tone),
    "",
    "Yours faithfully,",
    input.fromName,
  ].join("\n");

  return {
    subject: SUBJECT[input.tone],
    body,
    totalOutstanding,
    totalInterest,
    invoiceCount: items.length,
  };
}
