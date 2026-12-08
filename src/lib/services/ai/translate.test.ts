import { DEFAULT_GEMINI_MODEL, readAiConfig } from "./config";
import {
  LANGUAGE_CODES,
  LETTER_LANGUAGES,
  TranslationError,
  missingFacts,
  translateLetter,
  translationPrompt,
} from "./translate";

const LETTER =
  "Invoice SG/25-26/014 dated 2026-05-01: outstanding ₹1,00,000, interest 18.75% a year. See https://samadhaan.msme.gov.in.";

describe("translateLetter", () => {
  it("returns a translation that keeps every figure", async () => {
    const generate = vi.fn().mockResolvedValue(`  अनुवाद: ${LETTER}  `);
    await expect(translateLetter(LETTER, "Hindi", generate)).resolves.toBe(`अनुवाद: ${LETTER}`);
    expect(generate).toHaveBeenCalledWith(translationPrompt(LETTER, "Hindi"));
  });

  it("rejects a translation that changes an amount", async () => {
    const generate = () => Promise.resolve(LETTER.replace("₹1,00,000", "₹10,000"));
    await expect(translateLetter(LETTER, "Marathi", generate)).rejects.toThrow("₹1,00,000");
  });

  it("rejects an empty reply", async () => {
    await expect(translateLetter(LETTER, "Tamil", () => Promise.resolve(" "))).rejects.toThrow(
      "empty",
    );
  });

  it("hides service internals behind a user-facing message but keeps the cause", async () => {
    const failure = new Error('FirebaseError: AI: fetch failed (ai/fetch-error) {"code":503}');
    const result = translateLetter(LETTER, "Gujarati", () => Promise.reject(failure));
    await expect(result).rejects.toBeInstanceOf(TranslationError);
    await expect(result).rejects.toThrow(/could not translate the letter right now/);
    await expect(result).rejects.not.toThrow(/FirebaseError/);
    await expect(result).rejects.toHaveProperty("cause", failure);
  });

  it("lists each missing fact once", () => {
    expect(missingFacts("₹5 and ₹5 on 2026-05-01", "nothing")).toEqual(["₹5", "2026-05-01"]);
  });
});

describe("readAiConfig", () => {
  const env = {
    NEXT_PUBLIC_FIREBASE_API_KEY: "key",
    NEXT_PUBLIC_FIREBASE_PROJECT_ID: "project",
    NEXT_PUBLIC_FIREBASE_APP_ID: "app",
    NEXT_PUBLIC_RECAPTCHA_SITE_KEY: "site",
  };

  it("is null unless every value, including App Check, is present", () => {
    expect(readAiConfig({})).toBeNull();
    expect(readAiConfig({ ...env, NEXT_PUBLIC_RECAPTCHA_SITE_KEY: "" })).toBeNull();
  });

  it("uses the default model unless one is set", () => {
    expect(readAiConfig(env)?.model).toBe(DEFAULT_GEMINI_MODEL);
    expect(readAiConfig({ ...env, NEXT_PUBLIC_GEMINI_MODEL: "other" })?.model).toBe("other");
  });
});

describe("LANGUAGE_CODES", () => {
  it("maps every supported language to a BCP 47 code", () => {
    for (const name of LETTER_LANGUAGES) expect(LANGUAGE_CODES[name]).toMatch(/^[a-z]{2}$/);
  });
});
