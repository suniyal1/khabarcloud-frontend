// Hand-off from /signup to /onboarding within the same tab. Password is never stored.
const KEY = "kc-signup-draft";

export function saveSignupDraft(d: { name: string; contact: string }) {
  sessionStorage.setItem(KEY, JSON.stringify(d));
}

export function readSignupDraft(): { name: string; contact: string } | null {
  try {
    return JSON.parse(sessionStorage.getItem(KEY) ?? "null");
  } catch {
    return null;
  }
}

export const clearSignupDraft = () => sessionStorage.removeItem(KEY);
