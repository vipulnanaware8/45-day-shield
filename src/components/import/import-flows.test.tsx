import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderWithStore } from "@/test/render";
import { ImportView } from "./import-view";

const CSV = `invoice_no,supplier_name,udyam_no,msme_category,enterprise_type,invoice_date,amount
INV-9,Pune Gears,UDYAM-MH-26-0012345,MICRO,MANUFACTURER,2025-05-01,100000
`;

describe("ImportView flows", () => {
  it("imports a CSV file and announces the result", async () => {
    const user = userEvent.setup();
    renderWithStore(<ImportView />);
    const input = await screen.findByLabelText(/choose a csv file|drop a csv/i);
    await user.upload(input, new File([CSV], "invoices.csv", { type: "text/csv" }));
    expect(await screen.findByText("1 invoices imported.")).toBeInTheDocument();
  });

  it("adds a manually entered invoice", async () => {
    const user = userEvent.setup();
    renderWithStore(<ImportView />);
    await user.type(await screen.findByLabelText("Invoice number"), "M-1");
    await user.type(screen.getByLabelText("Supplier name"), "Manual Supplier");
    await user.type(screen.getByLabelText(/Invoice date/), "2025-05-01");
    await user.type(screen.getByLabelText("Invoice amount (₹)"), "5000");
    await user.click(screen.getByRole("button", { name: "Add invoice" }));
    expect(await screen.findByText("Invoice M-1 added.")).toBeInTheDocument();
  });
});
