export const CONSENT_VERSION = 1;
export function preferenceConsent() {
  if (typeof document === "undefined") return false;
  try {
    const value = document.cookie
      .split("; ")
      .find((c) => c.startsWith("anonify_consent="));
    const parsed = JSON.parse(decodeURIComponent(value?.split("=")[1] || ""));
    return parsed.version === CONSENT_VERSION && parsed.preferences === true;
  } catch {
    return false;
  }
}
export function hasConsentChoice() {
  try {
    const value = document.cookie
      .split("; ")
      .find((c) => c.startsWith("anonify_consent="));
    return (
      JSON.parse(decodeURIComponent(value?.split("=")[1] || "")).version ===
      CONSENT_VERSION
    );
  } catch {
    return false;
  }
}
export function saveConsent(preferences: boolean) {
  document.cookie = `anonify_consent=${encodeURIComponent(JSON.stringify({ version: CONSENT_VERSION, preferences, updatedAt: new Date().toISOString() }))}; Max-Age=15552000; Path=/; SameSite=Lax${location.protocol === "https:" ? "; Secure" : ""}`;
  if (!preferences) clearSavedPreferences();
  window.dispatchEvent(new Event("anonify-consent-change"));
}
export function clearSavedPreferences() {
  document.cookie = "anonify_preferences=; Max-Age=0; Path=/; SameSite=Lax";
  try {
    localStorage.removeItem("anonify_music");
  } catch {}
}
