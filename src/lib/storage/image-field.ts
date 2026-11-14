import "server-only";

import { validateImage } from "./image-rules";
import { deleteImage, putImage } from "./r2";
import type { ImageContentType } from "./image-rules";

export type PreparedImage = {
  url: string | null;
  uploadedUrl: string | null;
};

export async function prepareImage(
  formData: FormData,
  name: string,
  currentUrl: string | null | undefined,
): Promise<PreparedImage | { error: string }> {
  const file = formData.get(`${name}_file`);

  if (file instanceof File && file.size > 0) {
    const bytes = new Uint8Array(await file.arrayBuffer());
    const problem = validateImage(file.type, bytes);
    if (problem) return { error: problem };

    try {
      const url = await putImage(bytes, file.type as ImageContentType);
      return { url, uploadedUrl: url };
    } catch (err) {
      if (err instanceof Error && err.message === "STORAGE_NOT_CONFIGURED") {
        return { error: "Image storage is not configured." };
      }
      console.warn("[image] upload failed:", err instanceof Error ? err.name : err);
      return { error: "Could not upload the image. Please try again." };
    }
  }

  if (formData.get(`${name}_remove`) === "1") return { url: null, uploadedUrl: null };
  return { url: currentUrl ?? null, uploadedUrl: null };
}

export async function undoPreparedImage(image: PreparedImage): Promise<void> {
  if (!image.uploadedUrl) return;
  try {
    await deleteImage(image.uploadedUrl);
  } catch (err) {
    console.warn("[image] could not remove the upload after a failed save:", image.uploadedUrl, err instanceof Error ? err.name : err);
  }
}

export async function finishImage(image: PreparedImage, oldUrl: string | null | undefined, context: string): Promise<void> {
  if (!oldUrl || oldUrl === image.url) return;
  try {
    const result = await deleteImage(oldUrl);
    if (result === "skipped") console.warn(`[${context}] old image skipped (not an image of this environment):`, oldUrl);
  } catch (err) {
    console.warn(`[${context}] could not delete the old image:`, oldUrl, err instanceof Error ? err.name : err);
  }
}
