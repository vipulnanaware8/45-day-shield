import Link from "next/link";

export function SiteFooter() {
  return (
    <footer className="mt-16 border-t border-zinc-200 dark:border-zinc-800">
      <div className="mx-auto flex max-w-6xl flex-col gap-2 px-4 py-6 text-xs text-zinc-600 sm:px-6 dark:text-zinc-400">
        <p>
          <strong className="font-semibold">Disclaimer:</strong> 45-Day Shield is decision support
          based on Section 43B(h) of the Income-tax Act, 1961 (Section 37(2)(g) of the Income-tax
          Act, 2025 from 1 April 2026) and Sections 15–16 of the MSMED Act, 2006. It is not legal or
          tax advice. Verify the RBI bank rate and your effective tax rate in Settings, and consult
          your chartered accountant.
        </p>
        <p>
          Privacy: invoice data is processed and stored only in this browser. Data goes to Google
          only if you choose to add a deadline to Google Calendar or translate a letter with Gemini.{" "}
          <a
            href="https://github.com/vipulnanaware8/45-day-shield"
            className="underline underline-offset-2 hover:text-zinc-900 dark:hover:text-zinc-100"
          >
            Source code on GitHub
          </a>{" "}
          ·{" "}
          <Link
            href="/accessibility"
            className="underline underline-offset-2 hover:text-zinc-900 dark:hover:text-zinc-100"
          >
            Accessibility statement
          </Link>
        </p>
      </div>
    </footer>
  );
}
