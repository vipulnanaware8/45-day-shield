import { render, screen, within } from "@testing-library/react";
import { NameCell, TableHeader } from "./table";

describe("table building blocks", () => {
  it("renders column headers with scope and numeric alignment", () => {
    render(
      <table>
        <TableHeader columns={[{ label: "Supplier" }, { label: "Amount", numeric: true }]} />
      </table>,
    );
    const headers = screen.getAllByRole("columnheader");
    expect(headers.map((h) => h.textContent)).toEqual(["Supplier", "Amount"]);
    expect(headers[0]).toHaveAttribute("scope", "col");
    expect(headers[1]!.className).toContain("text-right");
  });

  it("renders a row header with an optional detail line", () => {
    render(
      <table>
        <tbody>
          <tr>
            <NameCell name="Deccan Auto" detail="INV-1" />
          </tr>
          <tr>
            <NameCell name="No detail" />
          </tr>
        </tbody>
      </table>,
    );
    const [first, second] = screen.getAllByRole("rowheader");
    expect(within(first!).getByText("INV-1")).toBeInTheDocument();
    expect(second!.querySelectorAll("span")).toHaveLength(1);
  });
});
