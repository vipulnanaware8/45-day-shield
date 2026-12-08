import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderWithStore, seedSampleData } from "@/test/render";
import { ImportView } from "./import/import-view";
import { SiteHeader } from "./layout/site-header";
import { SettingsForm } from "./settings/settings-form";
import { TrySampleButton } from "./ui/try-sample-button";

const navigation = vi.hoisted(() => ({ push: vi.fn(), pathname: "/plan" }));
vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: navigation.push }),
  usePathname: () => navigation.pathname,
}));

const downloadText = vi.hoisted(() => vi.fn());
vi.mock("@/lib/services/download", () => ({ downloadText }));

describe("<SettingsForm>", () => {
  it("rejects an impossible rate and saves a preset", async () => {
    seedSampleData();
    const user = userEvent.setup();
    renderWithStore(<SettingsForm />);
    const tax = await screen.findByLabelText("Effective tax rate (%)");
    await user.clear(tax);
    await user.type(tax, "150");
    await user.click(screen.getByRole("button", { name: "Save settings" }));
    expect(tax).toHaveAttribute("aria-invalid", "true");

    await user.click(screen.getByRole("button", { name: /Firm \/ LLP, income ≤/ }));
    await user.click(screen.getByRole("button", { name: "Today" }));
    await user.click(screen.getByRole("button", { name: "Save settings" }));
    expect(screen.getByText(/Settings saved/)).toBeInTheDocument();
    expect(screen.getByLabelText("Effective tax rate (%)")).toHaveValue("31.2");
  });
});

describe("<ImportView>", () => {
  it("loads, exports and clears data", async () => {
    const user = userEvent.setup();
    renderWithStore(<ImportView />);
    await user.click(await screen.findByRole("button", { name: "Load sample data" }));
    await user.click(screen.getByRole("button", { name: "Export invoices" }));
    expect(downloadText).toHaveBeenCalledWith("invoices.csv", expect.any(String), "text/csv");
    await user.click(screen.getByRole("button", { name: "Clear all data" }));
    expect(screen.getByText("You have 0 invoices loaded.")).toBeInTheDocument();
  });
});

describe("navigation", () => {
  it("marks the current page for assistive technology", () => {
    renderWithStore(<SiteHeader />);
    expect(screen.getByRole("link", { name: "Pay-First Plan" })).toHaveAttribute(
      "aria-current",
      "page",
    );
    expect(screen.getByRole("link", { name: "Dashboard" })).not.toHaveAttribute("aria-current");
  });

  it("opens the dashboard after loading sample data", async () => {
    renderWithStore(<TrySampleButton />);
    await userEvent.click(await screen.findByRole("button", { name: "Try with sample data" }));
    expect(navigation.push).toHaveBeenCalledWith("/dashboard");
  });
});
