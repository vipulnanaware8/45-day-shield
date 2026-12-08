import { NEW_TAX_ACT_START } from "./constants";
import type { IsoDate } from "./types";

/** The income-tax provision that defers the deduction for a late payment to an MSE. */
export interface Provision {
  /** e.g. "Section 37(2)(g)". */
  section: string;
  /** Section plus the Act, for formal documents. */
  citation: string;
}

const ACT_1961: Provision = {
  section: "Section 43B(h)",
  citation: "Section 43B(h), Income-tax Act 1961",
};

const ACT_2025: Provision = {
  section: "Section 37(2)(g)",
  citation: "Section 37(2)(g), Income-tax Act 2025",
};

/**
 * The rule is the same in substance in both Acts; only the numbering changed.
 * Expenses up to 31 March 2026 stay under the 1961 Act.
 */
export function provisionFor(expenseDate: IsoDate): Provision {
  return expenseDate >= NEW_TAX_ACT_START ? ACT_2025 : ACT_1961;
}
