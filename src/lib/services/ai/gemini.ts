import type { AiConfig } from "./config";
import type { TextGenerator } from "./translate";

const APP_NAME = "45-day-shield";

/**
 * Gemini through Firebase AI Logic, protected by App Check (reCAPTCHA Enterprise).
 * The Firebase SDK is imported on first use, so it adds nothing to the initial page load.
 */
export function createGeminiGenerator(config: AiConfig): TextGenerator {
  let modelPromise: Promise<TextGenerator> | undefined;

  async function init(): Promise<TextGenerator> {
    const [{ getApps, initializeApp }, appCheck, ai] = await Promise.all([
      import("@firebase/app"),
      import("@firebase/app-check"),
      import("@firebase/ai"),
    ]);
    const existing = getApps().find((app) => app.name === APP_NAME);
    const app =
      existing ??
      initializeApp(
        { apiKey: config.apiKey, projectId: config.projectId, appId: config.appId },
        APP_NAME,
      );
    if (!existing) {
      appCheck.initializeAppCheck(app, {
        provider: new appCheck.ReCaptchaEnterpriseProvider(config.recaptchaSiteKey),
        isTokenAutoRefreshEnabled: true,
      });
    }
    const model = ai.getGenerativeModel(ai.getAI(app, { backend: new ai.GoogleAIBackend() }), {
      model: config.model,
    });
    return async (prompt) => (await model.generateContent(prompt)).response.text();
  }

  return async (prompt) => {
    modelPromise ??= init();
    const generate = await modelPromise;
    return generate(prompt);
  };
}
