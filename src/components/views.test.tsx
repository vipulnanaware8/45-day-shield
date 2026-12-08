import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ReactElement } from "react";
import { renderWithStore, seedSampleData } from "@/test/render";
import { ForecastView } from "./forecast/forecast-view";
import { LettersView } from "./letters/letters-view";
import { PlanView } from "./plan/plan-view";
import { ReportView } from "./report/report-view";

const downloadText = vi.hoisted(() => vi.fn());
vi.mock("@/lib/services/download", () => ({ downloadText }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn() }) }));

beforeEach(() => downloadText.mockClear());

describe.each<[string, ReactElement, string]>([
  ["plan", <PlanView key="p" />, "No invoices to plan"],
  ["forecast", <ForecastView key="f" />, "No invoices to forecast"],
  ["letters", <LettersView key="l" />, "No invoices yet"],
  ["report", <ReportView key="r" />, "Nothing to report yet"],
])("%s view without data", (_name, view, title) => {
  it("explains what to do next", async () => {
    renderWithStore(view);
    expect(await screen.findByRole("heading", { name: title })).toBeInTheDocument();
  });
});

describe("<PlanView>", () => {
  it("validates the budget and exports the plan", async () => {
    seedSampleData();
    const user = userEvent.setup();
    renderWithStore(<PlanView />);
    const budget = await screen.findByLabelText("Cash available to pay suppliers (₹)");

    await user.clear(budget);
    await user.type(budget, "abc");
    expect(budget).toHaveAttribute("aria-invalid", "true");
    expect(screen.queryByRole("table")).not.toBeInTheDocument();

    await user.clear(budget);
    await user.type(budget, "10,00,000");
    await user.selectOptions(screen.getByLabelText("Planning horizon"), "60");
    await user.click(screen.getByRole("button", { name: "Export CSV" }));
    expect(downloadText).toHaveBeenCalledWith(
      "pay-first-plan.csv",
      expect.stringContaining("invoiceNo"),
      "text/csv",
    );
  });
});

describe("<ForecastView>", () => {
  it("adds and removes an expected receipt", async () => {
    seedSampleData();
    const user = userEvent.setup();
    renderWithStore(<ForecastView />);
    await user.click(await screen.findByRole("button", { name: "Add receipt" }));
    expect(screen.getByLabelText("Amount (₹)")).toHaveAttribute("aria-invalid", "true");

    await user.type(screen.getByLabelText("Amount (₹)"), "5000");
    await user.type(screen.getByLabelText("From / description"), "Test receipt");
    await user.click(screen.getByRole("button", { name: "Add receipt" }));
    const receipts = screen.getByRole("table", { name: "Expected receipts" });
    expect(within(receipts).getByText("Test receipt")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: /Remove receipt Test receipt/ }));
    expect(screen.queryByText("Test receipt")).not.toBeInTheDocument();
  });

  it("updates the opening balance and horizon", async () => {
    seedSampleData();
    const user = userEvent.setup();
    renderWithStore(<ForecastView />);
    const balance = await screen.findByLabelText("Cash in bank today (₹)");
    await user.clear(balance);
    await user.type(balance, "x");
    await user.click(screen.getByRole("button", { name: "Update balance" }));
    expect(screen.getByText("Enter a positive amount in rupees.")).toBeInTheDocument();

    await user.clear(balance);
    await user.type(balance, "9,00,00,000");
    await user.click(screen.getByRole("button", { name: "Update balance" }));
    await user.click(screen.getByLabelText("90 days"));
    expect(screen.getByText("No shortfall in the next 90 days.")).toBeInTheDocument();
  });
});

describe("<LettersView>", () => {
  it("hides translation when Gemini is not configured", async () => {
    seedSampleData();
    renderWithStore(<LettersView generate={null} />);
    await screen.findByLabelText("Letter text");
    expect(screen.queryByRole("button", { name: "Translate letter" })).not.toBeInTheDocument();
  });

  it("shows a verified translation", async () => {
    seedSampleData();
    // A "translation" that echoes the letter keeps every figure.
    const generate = vi.fn((prompt: string) =>
      Promise.resolve(prompt.split("<letter>\n")[1]!.replace("\n</letter>", "")),
    );
    const user = userEvent.setup();
    renderWithStore(<LettersView generate={generate} />);
    await user.selectOptions(await screen.findByLabelText("Language"), "Marathi");
    await user.click(screen.getByRole("button", { name: "Translate letter" }));
    expect(await screen.findByLabelText("Translated letter")).toHaveTextContent("MSMED Act");
    expect(screen.getByText(/Marathi translation ready/)).toBeInTheDocument();
  });

  it("reports a rejected translation without showing it", async () => {
    seedSampleData();
    const user = userEvent.setup();
    renderWithStore(<LettersView generate={() => Promise.resolve("no figures")} />);
    await user.click(await screen.findByRole("button", { name: "Translate letter" }));
    expect(await screen.findByText(/Translation rejected/)).toBeInTheDocument();
    expect(screen.queryByLabelText("Translated letter")).not.toBeInTheDocument();
  });

  it("copies and downloads the letter in the chosen tone", async () => {
    seedSampleData();
    const user = userEvent.setup();
    renderWithStore(<LettersView />);
    await user.type(await screen.findByLabelText("Your business name"), "Deccan Auto");
    await user.click(screen.getByLabelText(/Legal notice/));
    await user.click(screen.getByRole("button", { name: "Copy" }));
    expect(await screen.findByText("Letter copied to the clipboard.")).toBeInTheDocument();
    await expect(navigator.clipboard.readText()).resolves.toContain("From: Deccan Auto");

    await user.click(screen.getByRole("button", { name: "Download .txt" }));
    expect(downloadText).toHaveBeenCalledWith(
      expect.stringMatching(/^reminder-.*\.txt$/),
      expect.stringContaining("Facilitation Council"),
    );
  });
});

describe("<ReportView>", () => {
  it("shows totals and exports the chosen year", async () => {
    seedSampleData();
    const user = userEvent.setup();
    renderWithStore(<ReportView />);
    const year = await screen.findByLabelText("Financial year of expense");
    expect(screen.getByRole("rowheader", { name: "Total" })).toBeInTheDocument();
    await user.selectOptions(year, within(year).getAllByRole("option").at(-1)!);
    await user.click(screen.getByRole("button", { name: "Export CSV" }));
    expect(downloadText).toHaveBeenCalledWith(
      expect.stringMatching(/^43Bh-report-FY/),
      expect.stringContaining("TOTAL"),
      "text/csv",
    );
  });
});
