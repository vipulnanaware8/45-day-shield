import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { FileImport } from "./file-import";

const VALID =
  "invoiceNo,supplierName,invoiceDate,amount\nINV-1,Shree Ganesh,2025-05-01,1000\nINV-2,Bad,2025-02-30,5";

function csvFile(content: string, name = "invoices.csv") {
  return new File([content], name, { type: "text/csv" });
}

describe("<FileImport>", () => {
  it("imports valid rows and lists row errors", async () => {
    const onImport = vi.fn();
    render(<FileImport onImport={onImport} />);
    await userEvent.upload(screen.getByLabelText(/choose a csv file/i), csvFile(VALID));

    await waitFor(() => expect(onImport).toHaveBeenCalledTimes(1));
    expect(onImport.mock.calls[0]![0]).toHaveLength(1);
    expect(onImport.mock.calls[0]![1]).toBe("replace");
    expect(screen.getByRole("status")).toHaveTextContent(
      "Imported 1 of 2 rows — 1 problem(s) found.",
    );
    expect(screen.getByRole("table", { name: /1 problem found/i })).toBeInTheDocument();
    expect(screen.getByRole("cell", { name: "invoiceDate" })).toBeInTheDocument();
  });

  it("passes the chosen append mode", async () => {
    const onImport = vi.fn();
    render(<FileImport onImport={onImport} />);
    await userEvent.click(screen.getByLabelText(/add to current invoices/i));
    await userEvent.upload(screen.getByLabelText(/choose a csv file/i), csvFile(VALID));
    await waitFor(() => expect(onImport).toHaveBeenCalledWith(expect.any(Array), "append"));
  });

  it("rejects non-CSV files without importing", async () => {
    const onImport = vi.fn();
    render(<FileImport onImport={onImport} />);
    const input = screen.getByLabelText(/choose a csv file/i);
    await userEvent.upload(
      input,
      new File(["x"], "sheet.xlsx", { type: "application/vnd.ms-excel" }),
      {
        applyAccept: false,
      },
    );
    expect(
      await screen.findByText("Please choose a .csv file or a Tally .xml export"),
    ).toBeInTheDocument();
    expect(onImport).not.toHaveBeenCalled();
  });

  it("does not call onImport when no row is valid", async () => {
    const onImport = vi.fn();
    render(<FileImport onImport={onImport} />);
    await userEvent.upload(screen.getByLabelText(/choose a csv file/i), csvFile("foo,bar\n1,2"));
    expect(await screen.findByText(/Imported 0 of 1 row/)).toBeInTheDocument();
    expect(onImport).not.toHaveBeenCalled();
  });
});
