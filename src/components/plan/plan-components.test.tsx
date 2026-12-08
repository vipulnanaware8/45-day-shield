import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { assessInvoice } from "@/lib/domain/assess";
import type { PaymentPlan } from "@/lib/domain/optimizer";
import { TEST_SETTINGS, makeInvoice } from "@/lib/domain/test-utils";
import { SiteFooter } from "@/components/layout/site-footer";
import { Pagination } from "@/components/ui/pagination";
import { SITE_URL } from "@/lib/site";
import { PlanComparison } from "./plan-comparison";
import { PlanTable } from "./plan-table";

const assessment = assessInvoice(makeInvoice({ amount: 100_000 }), {
  ...TEST_SETTINGS,
  asOf: "2025-07-01",
});

function plan(overrides: Partial<PaymentPlan> = {}): PaymentPlan {
  return {
    budget: 50_000,
    allocated: 40_000,
    unallocated: 10_000,
    taxProtected: 10_000,
    interestAvoided: 500,
    totalBenefit: 10_500,
    lines: [{ assessment, pay: 40_000, taxProtected: 10_000, interestAvoided: 500 }],
    ...overrides,
  };
}

describe("PlanTable", () => {
  it("lists payments, flags partial ones and reports unused budget", () => {
    render(<PlanTable plan={plan()} />);
    expect(screen.getByRole("rowheader", { name: /INV/ })).toBeInTheDocument();
    expect(screen.getByText("partial")).toBeInTheDocument();
    expect(screen.getByText(/not needed for MSE compliance/)).toBeInTheDocument();
  });

  it("shows an empty state and disables export when nothing is due", () => {
    render(<PlanTable plan={plan({ lines: [], allocated: 0, unallocated: 50_000 })} />);
    expect(screen.getByText("Nothing to pay within the selected horizon.")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Export CSV" })).toBeDisabled();
  });
});

describe("PlanComparison", () => {
  it("states the extra benefit over oldest-first", () => {
    render(<PlanComparison smart={plan()} baseline={plan({ totalBenefit: 5_250 })} />);
    expect(screen.getByRole("status")).toHaveTextContent(/more \(\+100%\)/);
  });

  it("says when nothing is at risk", () => {
    const empty = plan({ lines: [], totalBenefit: 0 });
    render(<PlanComparison smart={empty} baseline={empty} />);
    expect(screen.getByRole("status")).toHaveTextContent(/nothing is at risk/);
  });

  it("says when oldest-first is just as good", () => {
    render(<PlanComparison smart={plan()} baseline={plan()} />);
    expect(screen.getByRole("status")).toHaveTextContent(/just as good/);
  });
});

describe("Pagination", () => {
  it("renders nothing for a single page", () => {
    const { container } = render(
      <Pagination label="Pages" page={1} pageCount={1} onChange={() => {}} />,
    );
    expect(container).toBeEmptyDOMElement();
  });

  it("moves between pages and disables the ends", async () => {
    const onChange = vi.fn();
    render(<Pagination label="Pages" page={1} pageCount={3} onChange={onChange} />);
    expect(screen.getByRole("navigation", { name: "Pages" })).toHaveTextContent("Page 1 of 3");
    expect(screen.getByRole("button", { name: "Previous" })).toBeDisabled();
    await userEvent.click(screen.getByRole("button", { name: "Next" }));
    expect(onChange).toHaveBeenCalledWith(2);
  });
});

describe("SiteFooter", () => {
  it("shows the legal disclaimer and the privacy promise", () => {
    render(<SiteFooter />);
    expect(screen.getByRole("contentinfo")).toHaveTextContent(/not legal or tax advice/i);
    expect(SITE_URL).toMatch(/^https:\/\//);
  });
});
