/**
 * CSV / formula-injection guard (OWASP "CSV Injection").
 *
 * Spreadsheet apps execute cells that start with `=`, `+`, `-`, `@`, tab or carriage return.
 * Prefixing such values with a single quote makes them inert text.
 */
const FORMULA_TRIGGER = /^[=+\-@\t\r]/;

export function neutralizeFormula(value: string): string {
  return FORMULA_TRIGGER.test(value) ? `'${value}` : value;
}

/** Strips control characters (except tab/newline) that have no place in invoice text. */
export function stripControlChars(value: string): string {
  return value.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "");
}

/** Sanitises a free-text field on import. */
export function sanitizeText(value: string): string {
  return neutralizeFormula(stripControlChars(value).trim());
}
