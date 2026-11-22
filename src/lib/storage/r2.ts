import "server-only";

import { randomUUID } from "node:crypto";
import { DeleteObjectCommand, PutObjectCommand, S3Client } from "@aws-sdk/client-s3";
import {
  buildKey,
  DEFAULT_ENV,
  isBucketImageUrl,
  isValidEnv,
  normalizeBase,
  parseOwnImage,
  type ImageContentType,
} from "./image-rules";

type R2Config = {
  accountId: string;
  accessKeyId: string;
  secretAccessKey: string;
  bucketName: string;
  publicUrl: string;
  env: string;
};

function readConfig(): R2Config {
  const config = {
    accountId: process.env.R2_ACCOUNT_ID,
    accessKeyId: process.env.R2_ACCESS_KEY_ID,
    secretAccessKey: process.env.R2_SECRET_ACCESS_KEY,
    bucketName: process.env.R2_BUCKET_NAME,
    publicUrl: process.env.R2_PUBLIC_URL,
  };
  if (Object.values(config).some((v) => !v)) {
    throw new Error("STORAGE_NOT_CONFIGURED");
  }
  const env = process.env.R2_ENV?.trim() || DEFAULT_ENV;
  if (!isValidEnv(env)) throw new Error("STORAGE_NOT_CONFIGURED");
  return { ...(config as Omit<R2Config, "env">), env };
}

let client: S3Client | undefined;

function getClient(config: R2Config): S3Client {
  client ??= new S3Client({
    region: "auto",
    endpoint: `https://${config.accountId}.r2.cloudflarestorage.com`,
    credentials: {
      accessKeyId: config.accessKeyId,
      secretAccessKey: config.secretAccessKey,
    },
    requestChecksumCalculation: "WHEN_REQUIRED",
  });
  return client;
}

function publicUrlFor(config: R2Config, key: string): string {
  return new URL(key, normalizeBase(config.publicUrl)).toString();
}

export async function putImage(body: Uint8Array, type: ImageContentType): Promise<string> {
  const config = readConfig();
  const key = buildKey(config.env, randomUUID(), type);

  await getClient(config).send(
    new PutObjectCommand({
      Bucket: config.bucketName,
      Key: key,
      Body: body,
      ContentType: type,
    }),
  );

  return publicUrlFor(config, key);
}

export async function deleteImage(url: string): Promise<"deleted" | "skipped"> {
  const config = readConfig();
  const key = parseOwnImage(url, config.publicUrl, config.env);
  if (!key) return "skipped";

  await getClient(config).send(new DeleteObjectCommand({ Bucket: config.bucketName, Key: key }));
  return "deleted";
}

/**
 * The URL to render for a stored photo, or null when it is not in our bucket.
 * Pages show other people's photos with a plain <img>, so a URL set through the API to
 * another server would tell that server the viewer's IP address.
 */
export function trustedImageUrl(url: string | null | undefined): string | null {
  const publicUrl = process.env.R2_PUBLIC_URL?.trim();
  return url && publicUrl && isBucketImageUrl(url, publicUrl) ? url : null;
}

export function isOwnImageUrl(url: string): boolean {
  try {
    const config = readConfig();
    return parseOwnImage(url, config.publicUrl, config.env) !== null;
  } catch {
    return false;
  }
}
