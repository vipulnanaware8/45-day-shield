import { neutralizeFormula, sanitizeText, stripControlChars } from "./sanitize";

describe("neutralizeFormula", () => {
  it.each(["=SUM(A1:A9)", "+1+1", "-2+3", "@cmd", "\tdata", "\rdata"])("neutralises %j", (v) => {
    expect(neutralizeFormula(v)).toBe(`'${v}`);
  });
  it.each(["Shree Ganesh", "INV-001", "100", ""])("leaves %j unchanged", (v) => {
    expect(neutralizeFormula(v)).toBe(v);
  });
});

describe("sanitizeText", () => {
  it("strips control characters, trims and neutralises", () => {
    expect(stripControlChars("a\u0000b\u0007c\td")).toBe("abc\td");
    expect(sanitizeText('  =HYPERLINK("evil")\u0000 ')).toBe('\'=HYPERLINK("evil")');
    expect(sanitizeText("  Bhosari Tool & Die  ")).toBe("Bhosari Tool & Die");
  });
});
