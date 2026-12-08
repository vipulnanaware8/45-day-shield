/**
 * How long the generated file's object URL stays valid. Revoking it in the same task as
 * `click()` can cancel the download in some browsers, so it is released a moment later.
 */
const REVOKE_DELAY_MS = 1_000;

/** Triggers a client-side download of generated text (CSV, letters). Nothing is uploaded. */
export function downloadText(filename: string, content: string, mime = "text/plain"): void {
  const blob = new Blob([content], { type: `${mime};charset=utf-8` });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), REVOKE_DELAY_MS);
}
