import { provisionFor } from "./provision";

describe("provisionFor", () => {
  it.each([
    ["2024-04-01", "Section 43B(h)", "1961"],
    ["2026-03-31", "Section 43B(h)", "1961"],
    ["2026-04-01", "Section 37(2)(g)", "2025"],
    ["2027-01-15", "Section 37(2)(g)", "2025"],
  ])("cites the Act in force for an expense on %s", (date, section, year) => {
    const provision = provisionFor(date);
    expect(provision.section).toBe(section);
    expect(provision.citation).toContain(`Income-tax Act ${year}`);
  });
});
