import type { Metadata } from "next";

export const metadata: Metadata = {
  alternates: { canonical: "/accessibility" },
  title: "Accessibility statement",
  description:
    "How 45-Day Shield meets WCAG 2.2 AA, how it is tested, and how to report a barrier.",
};

const MEASURES = [
  "Keyboard access to every control, a skip link and a visible focus outline",
  "Semantic landmarks, headings and labelled form fields with linked error messages",
  "Status messages announced to screen readers (aria-live)",
  "A table alternative for every chart, and colours checked for colour-blind readers",
  "Text contrast of at least 4.5:1 in light and dark mode",
  "Layouts that reflow down to 360 px wide without horizontal page scrolling",
  "Animation reduced when the system asks for reduced motion",
  "Translated letters marked with their language (Hindi, Marathi, Gujarati, Tamil)",
];

export default function AccessibilityPage() {
  return (
    <main id="main" className="mx-auto w-full max-w-3xl px-4 py-10 sm:px-6">
      <h1 className="text-3xl font-bold tracking-tight">Accessibility statement</h1>
      <div className="mt-6 flex flex-col gap-6 text-zinc-800 dark:text-zinc-200">
        <section aria-labelledby="standard" className="flex flex-col gap-2">
          <h2 id="standard" className="text-xl font-semibold">
            Standard
          </h2>
          <p>
            45-Day Shield aims to conform to the Web Content Accessibility Guidelines (WCAG) 2.2 at
            level AA.
          </p>
        </section>
        <section aria-labelledby="measures" className="flex flex-col gap-2">
          <h2 id="measures" className="text-xl font-semibold">
            What we do
          </h2>
          <ul className="list-disc pl-6">
            {MEASURES.map((m) => (
              <li key={m}>{m}</li>
            ))}
          </ul>
        </section>
        <section aria-labelledby="testing" className="flex flex-col gap-2">
          <h2 id="testing" className="text-xl font-semibold">
            How it is tested
          </h2>
          <p>
            Every page is checked with axe-core against WCAG 2.2 AA on desktop and on a phone-sized
            screen, with and without data, on every change. Lighthouse accessibility scores are 100.
          </p>
        </section>
        <section aria-labelledby="limits" className="flex flex-col gap-2">
          <h2 id="limits" className="text-xl font-semibold">
            Known limitations
          </h2>
          <p>
            Wide tables (the invoice list and the 43B(h) report) scroll sideways on small screens;
            the scroll area can be focused and scrolled with the arrow keys.
          </p>
        </section>
        <section aria-labelledby="feedback" className="flex flex-col gap-2">
          <h2 id="feedback" className="text-xl font-semibold">
            Report a barrier
          </h2>
          <p>
            If something is hard to use,{" "}
            <a
              href="https://github.com/vipulnanaware8/45-day-shield/issues/new"
              className="underline underline-offset-2"
            >
              open an issue on GitHub
            </a>{" "}
            and describe the page and what happened.
          </p>
        </section>
      </div>
    </main>
  );
}
