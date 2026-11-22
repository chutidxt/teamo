export const IMAGE_CONTENT_TYPES = ["image/jpeg", "image/png", "image/webp"] as const;
export type ImageContentType = (typeof IMAGE_CONTENT_TYPES)[number];

export const IMAGE_MAX_SIZE_BYTES = 2 * 1024 * 1024;

const EXTENSIONS: Record<ImageContentType, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};

export function isImageContentType(value: string): value is ImageContentType {
  return (IMAGE_CONTENT_TYPES as readonly string[]).includes(value);
}

export function extensionFor(type: ImageContentType): string {
  return EXTENSIONS[type];
}

export const DEFAULT_ENV = "local";
export function isValidEnv(value: string): boolean {
  return /^[a-z0-9][a-z0-9-]{0,29}$/.test(value);
}

const UUID = "[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}";

export function buildKey(env: string, uuid: string, type: ImageContentType): string {
  if (!isValidEnv(env)) throw new Error("INVALID_ENV");
  return `images/${env}/${uuid}.${extensionFor(type)}`;
}

export function normalizeBase(publicUrl: string): string {
  return publicUrl.endsWith("/") ? publicUrl : `${publicUrl}/`;
}

/** True for a photo uploaded to our bucket by any environment (`images/<env>/<uuid>.<ext>`). */
export function isBucketImageUrl(url: string, publicUrl: string): boolean {
  if (!/^https:\/\//.test(publicUrl)) return false;
  const base = normalizeBase(publicUrl);
  if (!url.startsWith(base)) return false;
  return new RegExp(`^images/[a-z0-9][a-z0-9-]{0,29}/${UUID}\\.(jpg|png|webp)$`).test(url.slice(base.length));
}

export function parseOwnImage(url: string, publicUrl: string, env: string): string | null {
  if (!isValidEnv(env)) return null;
  const base = normalizeBase(publicUrl);
  if (!url.startsWith(base)) return null;
  const key = url.slice(base.length);
  return new RegExp(`^images/${env}/${UUID}\\.(jpg|png|webp)$`).test(key) ? key : null;
}

function startsWith(bytes: Uint8Array, prefix: readonly number[], offset = 0): boolean {
  return prefix.every((byte, i) => bytes[offset + i] === byte);
}

export function hasValidImageSignature(type: ImageContentType, bytes: Uint8Array): boolean {
  switch (type) {
    case "image/jpeg":
      return startsWith(bytes, [0xff, 0xd8, 0xff]);
    case "image/png":
      return startsWith(bytes, [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
    case "image/webp":
      return startsWith(bytes, [0x52, 0x49, 0x46, 0x46]) && startsWith(bytes, [0x57, 0x45, 0x42, 0x50], 8);
  }
}

export function validateImage(declaredType: string, bytes: Uint8Array): string | null {
  if (bytes.byteLength === 0) return "Choose an image file.";
  if (bytes.byteLength > IMAGE_MAX_SIZE_BYTES) return "The image must be 2 MB or smaller.";
  if (!isImageContentType(declaredType)) return "Only JPEG, PNG and WebP images are supported.";
  if (!hasValidImageSignature(declaredType, bytes)) return "This file is not a valid image.";
  return null;
}
