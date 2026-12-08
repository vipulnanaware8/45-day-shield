/** Public Firebase web configuration for the optional Gemini features. */
export interface AiConfig {
  apiKey: string;
  projectId: string;
  appId: string;
  /** reCAPTCHA Enterprise site key used by Firebase App Check. */
  recaptchaSiteKey: string;
  model: string;
}

export const DEFAULT_GEMINI_MODEL = "gemini-3.8-flash";

type Env = Readonly<Record<string, string | undefined>>;

/** Next.js inlines `NEXT_PUBLIC_*` only when each name is written out in full. */
const buildEnv: Env = {
  NEXT_PUBLIC_FIREBASE_API_KEY: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
  NEXT_PUBLIC_FIREBASE_PROJECT_ID: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  NEXT_PUBLIC_FIREBASE_APP_ID: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
  NEXT_PUBLIC_RECAPTCHA_SITE_KEY: process.env.NEXT_PUBLIC_RECAPTCHA_SITE_KEY,
  NEXT_PUBLIC_GEMINI_MODEL: process.env.NEXT_PUBLIC_GEMINI_MODEL,
};

/**
 * Returns the configuration only when it is complete, so the AI controls stay hidden on a
 * build without it. App Check is mandatory: without it any site could spend the quota.
 */
export function readAiConfig(env: Env = buildEnv): AiConfig | null {
  const apiKey = env.NEXT_PUBLIC_FIREBASE_API_KEY;
  const projectId = env.NEXT_PUBLIC_FIREBASE_PROJECT_ID;
  const appId = env.NEXT_PUBLIC_FIREBASE_APP_ID;
  const recaptchaSiteKey = env.NEXT_PUBLIC_RECAPTCHA_SITE_KEY;
  if (!apiKey || !projectId || !appId || !recaptchaSiteKey) return null;
  return {
    apiKey,
    projectId,
    appId,
    recaptchaSiteKey,
    model: env.NEXT_PUBLIC_GEMINI_MODEL || DEFAULT_GEMINI_MODEL,
  };
}
