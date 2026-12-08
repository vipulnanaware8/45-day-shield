import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { makeInvoice } from "@/lib/domain/test-utils";
import { InvoiceForm } from "./invoice-form";

describe("<InvoiceForm>", () => {
  it("shows accessible errors and focuses the first invalid field", async () => {
    const onSubmit = vi.fn();
    render(<InvoiceForm onSubmit={onSubmit} />);
    await userEvent.click(screen.getByRole("button", { name: "Add invoice" }));

    const invoiceNo = screen.getByLabelText("Invoice number");
    expect(invoiceNo).toHaveAttribute("aria-invalid", "true");
    expect(invoiceNo).toHaveAccessibleDescription("Required");
    expect(invoiceNo).toHaveFocus();
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it("submits a valid, sanitised invoice and resets", async () => {
    const onSubmit = vi.fn();
    render(<InvoiceForm onSubmit={onSubmit} />);
    await userEvent.type(screen.getByLabelText("Invoice number"), "INV-77");
    await userEvent.type(screen.getByLabelText("Supplier name"), "=Evil Works");
    await userEvent.type(screen.getByLabelText("Udyam registration number"), "udyam-mh-26-0012345");
    await userEvent.type(screen.getByLabelText("Invoice amount (₹)"), "1,50,000");
    await userEvent.type(screen.getByLabelText("Invoice date"), "2025-05-01");
    await userEvent.selectOptions(screen.getByLabelText("MSME category"), "SMALL");
    await userEvent.click(screen.getByRole("button", { name: "Add invoice" }));

    expect(onSubmit).toHaveBeenCalledWith(
      expect.objectContaining({
        invoiceNo: "INV-77",
        supplierName: "'=Evil Works",
        udyamNo: "UDYAM-MH-26-0012345",
        msmeCategory: "SMALL",
        amount: 150_000,
        paidAmount: 0,
        hasWrittenAgreement: true,
        agreedCreditDays: 45,
      }),
    );
    expect(screen.getByLabelText("Invoice number")).toHaveValue("");
  });

  it("hides credit days without a written agreement", async () => {
    render(<InvoiceForm onSubmit={vi.fn()} />);
    expect(screen.getByLabelText("Agreed credit days")).toBeInTheDocument();
    await userEvent.click(screen.getByLabelText(/written agreement/i));
    expect(screen.queryByLabelText("Agreed credit days")).not.toBeInTheDocument();
  });

  it("requires a payment date when an amount is paid", async () => {
    const onSubmit = vi.fn();
    render(<InvoiceForm initial={makeInvoice()} onSubmit={onSubmit} />);
    await userEvent.type(screen.getByLabelText("Amount paid (₹)"), "500");
    await userEvent.click(screen.getByRole("button", { name: "Save changes" }));
    expect(screen.getByLabelText("Payment date")).toHaveAccessibleDescription(
      "Required if an amount is paid. Required when an amount is paid",
    );
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it("edits an existing invoice keeping its id", async () => {
    const onSubmit = vi.fn();
    const onCancel = vi.fn();
    const inv = makeInvoice({ id: "keep-me", paidAmount: 10, paidDate: "2025-05-02" });
    render(<InvoiceForm initial={inv} onSubmit={onSubmit} onCancel={onCancel} />);
    await userEvent.click(screen.getByRole("button", { name: "Save changes" }));
    expect(onSubmit).toHaveBeenCalledWith(
      expect.objectContaining({ id: "keep-me", paidAmount: 10 }),
    );
    await userEvent.click(screen.getByRole("button", { name: "Cancel" }));
    expect(onCancel).toHaveBeenCalled();
  });
});
