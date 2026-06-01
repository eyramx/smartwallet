import { supabase } from "./supabase";

function extFromUri(uri: string): string {
  const lower = uri.toLowerCase();
  if (lower.endsWith(".png")) return "png";
  if (lower.endsWith(".webp")) return "webp";
  return "jpg";
}

export async function uploadAvatarToStorage(
  userId: string,
  localUri: string,
): Promise<string> {
  const ext = extFromUri(localUri);
  const objectPath = `${userId}/${Date.now()}.${ext}`;

  const res = await fetch(localUri);
  const blob = await res.blob();

  const { error: uploadError } = await supabase.storage
    .from("avatars")
    .upload(objectPath, blob, {
      contentType: blob.type || `image/${ext}`,
      upsert: true,
    });

  if (uploadError) throw uploadError;

  const { data } = supabase.storage.from("avatars").getPublicUrl(objectPath);
  return data.publicUrl;
}
