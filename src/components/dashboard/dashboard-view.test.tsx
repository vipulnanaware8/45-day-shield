import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderWithStore, seedSampleData } from "@/test/render";
import { DashboardView } from "./dashboard-view";

vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn() }) }));

const table = () => screen.getByRole("table", { name: /Column headers are buttons/ });
const count = () => screen.getByText(/^Showing /).textContent;

describe("<DashboardView>", () => {
  it("offers sample data when there are no invoices", async () => {
    renderWithStore(<DashboardView />);
    expect(await screen.findByRole("heading", { name: "No invoices yet" })).toBeInTheDocument();
  });

  it("shows the tax that can still be saved", async () => {
    seedSampleData();
    renderWithStore(<DashboardView />);
    expect(await screen.findByRole("alert")).toHaveTextContent("of tax can still be saved");
  });

  it("filters, searches, sorts and paginates the invoice table", async () => {
    seedSampleData();
    const user = userEvent.setup();
    renderWithStore(<DashboardView />);
    await screen.findByRole("alert");

    expect(within(table()).getAllByRole("row")).toHaveLength(21);
    await user.click(screen.getByRole("button", { name: "Next" }));
    expect(count()).toContain("page 2");

    await user.selectOptions(screen.getByLabelText("Show"), "OVERDUE");
    expect(count()).not.toContain("page 2");

    await user.type(screen.getByLabelText("Search"), "no such supplier");
    expect(within(table()).getByText("No invoices match these filters.")).toBeInTheDocument();

    await user.click(within(table()).getByRole("button", { name: "Outstanding" }));
    expect(within(table()).getByRole("columnheader", { name: "Outstanding" })).toHaveAttribute(
      "aria-sort",
      "descending",
    );
  });

  it("marks an invoice paid and deletes one, each with undo", async () => {
    const data = seedSampleData();
    const user = userEvent.setup();
    renderWithStore(<DashboardView />);
    await screen.findByRole("alert");
    const total = `of ${data.invoices.length} invoices`;

    await user.click(screen.getAllByRole("button", { name: /as paid$/ })[0]!);
    expect(screen.getByText(/marked as paid\./)).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Undo" }));
    expect(screen.queryByText(/marked as paid\./)).not.toBeInTheDocument();

    await user.click(screen.getAllByRole("button", { name: /^Delete / })[0]!);
    expect(count()).toContain(`of ${data.invoices.length - 1} invoices`);
    await user.click(screen.getByRole("button", { name: "Undo" }));
    expect(count()).toContain(total);
  });

  it("links open deadlines to Google Calendar safely", async () => {
    seedSampleData();
    renderWithStore(<DashboardView />);
    await screen.findByRole("alert");
    await userEvent.selectOptions(screen.getByLabelText("Show"), "DUE_SOON");
    const link = screen.getAllByRole("link", { name: /to Google Calendar/ })[0]!;
    expect(link).toHaveAttribute("href", expect.stringContaining("calendar.google.com"));
    expect(link).toHaveAttribute("rel", "noopener noreferrer");
  });
});
