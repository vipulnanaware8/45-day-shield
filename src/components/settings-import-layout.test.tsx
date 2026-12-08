import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { STORAGE_KEY } from "@/lib/services/storage";
import { renderWithStore, seedSampleData } from "@/test/render";
import { ImportView } from "./import/import-view";
import { SaveWarning } from "./layout/save-warning";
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
    expect(screen.getByRole("group", { name: /Delete all \d+ invoices/ })).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Delete everything" }));
    expect(screen.getByText("You have 0 invoices loaded.")).toBeInTheDocument();
  });

  it("asks before clearing data and keeps it when cancelled", async () => {
    seedSampleData();
    const user = userEvent.setup();
    renderWithStore(<ImportView />);
    const clear = await screen.findByRole("button", { name: "Clear all data" });
    await user.click(clear);
    const cancel = screen.getByRole("button", { name: "Cancel" });
    expect(cancel).toHaveFocus();
    await user.click(cancel);
    expect(screen.getByText(/You have [1-9]\d* invoices loaded/)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Clear all data" })).toHaveFocus();
  });

  it("asks before sample data replaces the user's own invoices", async () => {
    seedSampleData();
    const user = userEvent.setup();
    renderWithStore(<ImportView />);
    await user.click(await screen.findByRole("button", { name: "Load sample data" }));
    expect(
      screen.getByRole("group", { name: /Replace your \d+ invoices with the sample data/ }),
    ).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Replace with sample" }));
    expect(screen.getByText("Sample data loaded.")).toBeInTheDocument();
  });
});

describe("<SaveWarning>", () => {
  it("stays hidden while saving works", async () => {
    renderWithStore(<SaveWarning />);
    await waitFor(() => expect(window.localStorage.getItem(STORAGE_KEY)).not.toBeNull());
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  it("warns that changes will be lost when the browser refuses to save", async () => {
    const setItem = vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new DOMException("Quota exceeded", "QuotaExceededError");
    });
    renderWithStore(<SaveWarning />);
    expect(await screen.findByRole("alert")).toHaveTextContent(/could not be saved/);
    expect(screen.getByRole("link", { name: "Export your invoices" })).toHaveAttribute(
      "href",
      "/import",
    );
    setItem.mockRestore();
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

  it("does not overwrite existing invoices with sample data without asking", async () => {
    seedSampleData();
    navigation.push.mockClear();
    const user = userEvent.setup();
    renderWithStore(<TrySampleButton />);
    await user.click(await screen.findByRole("button", { name: "Try with sample data" }));
    expect(navigation.push).not.toHaveBeenCalled();
    await user.click(screen.getByRole("button", { name: "Replace with sample" }));
    expect(navigation.push).toHaveBeenCalledWith("/dashboard");
  });
});
