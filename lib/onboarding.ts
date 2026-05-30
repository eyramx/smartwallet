import AsyncStorage from "@react-native-async-storage/async-storage";

const HAS_SEEN_ONBOARDING_KEY = "hasSeenOnboarding";

export async function getHasSeenOnboarding(): Promise<boolean> {
  try {
    return (await AsyncStorage.getItem(HAS_SEEN_ONBOARDING_KEY)) === "true";
  } catch {
    return false;
  }
}

/** Call when the user skips or completes onboarding so cold starts skip to Welcome (or Tabs when logged in). */
export async function markOnboardingSeen(): Promise<void> {
  try {
    await AsyncStorage.setItem(HAS_SEEN_ONBOARDING_KEY, "true");
  } catch {
    /* best effort */
  }
}
