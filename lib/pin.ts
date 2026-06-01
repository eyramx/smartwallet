import * as Crypto from "expo-crypto";

/** Stored in Supabase `user.user_metadata` after hashing (never store raw PIN). */
export const APP_PIN_METADATA_KEY = "app_pin_sha256";

export async function hashAppPin(pin: string, userId: string): Promise<string> {
  const payload = `${userId}:${pin}:smart-wallet-pin-v1`;
  return Crypto.digestStringAsync(Crypto.CryptoDigestAlgorithm.SHA256, payload, {
    encoding: Crypto.CryptoEncoding.HEX,
  });
}

export function getStoredPinHash(
  metadata: Record<string, unknown> | undefined | null,
): string | undefined {
  const v = metadata?.[APP_PIN_METADATA_KEY];
  return typeof v === "string" && v.length > 0 ? v : undefined;
}
