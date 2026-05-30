/** Optional app URLs — add EXPO_PUBLIC_* in `.env` when you have real endpoints. */

export function getSupportMailto(): string | undefined {
  const raw = process.env.EXPO_PUBLIC_SUPPORT_MAILTO?.trim();
  if (!raw) return undefined;
  return raw.startsWith("mailto:") ? raw : `mailto:${raw}`;
}

export function getPublicWebsiteUrl(): string | undefined {
  const url = process.env.EXPO_PUBLIC_WEBSITE_URL?.trim();
  if (!url) return undefined;
  try {
    new URL(url);
    return url;
  } catch {
    return undefined;
  }
}
