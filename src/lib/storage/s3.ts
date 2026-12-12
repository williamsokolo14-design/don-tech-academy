import "server-only";
import { randomUUID } from "node:crypto";
import { GetObjectCommand, HeadObjectCommand, PutObjectCommand, S3Client } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";

let client: S3Client | null = null;

function storageConfig() {
  const bucket = process.env.STORAGE_BUCKET;
  const accessKeyId = process.env.STORAGE_ACCESS_KEY;
  const secretAccessKey = process.env.STORAGE_SECRET_KEY;
  if (!bucket || !accessKeyId || !secretAccessKey) {
    throw new Error("Object storage is not configured.");
  }
  return { bucket, accessKeyId, secretAccessKey };
}

function getClient() {
  if (client) return client;
  const { accessKeyId, secretAccessKey } = storageConfig();
  client = new S3Client({
    region: process.env.STORAGE_REGION || "auto",
    endpoint: process.env.STORAGE_ENDPOINT || undefined,
    forcePathStyle: Boolean(process.env.STORAGE_ENDPOINT),
    credentials: { accessKeyId, secretAccessKey }
  });
  return client;
}

export function createResourceObjectKey(courseId: string, fileName: string) {
  const safeName = fileName.normalize("NFKC").replace(/[^a-zA-Z0-9._-]/g, "_").slice(-120) || "resource";
  return `academy/courses/${courseId}/${randomUUID()}/${safeName}`;
}

export async function createResourceUploadUrl(input: {
  objectKey: string;
  contentType: string;
}) {
  const { bucket } = storageConfig();
  const command = new PutObjectCommand({
    Bucket: bucket,
    Key: input.objectKey,
    ContentType: input.contentType,
    ServerSideEncryption: "AES256"
  });
  const uploadUrl = await getSignedUrl(getClient(), command, { expiresIn: 900 });
  return { uploadUrl, headers: { "Content-Type": input.contentType } };
}

export async function verifyResourceObject(objectKey: string, expectedSize: number, expectedType: string) {
  const { bucket } = storageConfig();
  const result = await getClient().send(new HeadObjectCommand({ Bucket: bucket, Key: objectKey }));
  if (Number(result.ContentLength || 0) !== expectedSize || result.ContentType !== expectedType) {
    throw new Error("Uploaded resource metadata does not match the expected file.");
  }
  return true;
}

export async function createResourceDownloadUrl(objectKey: string, fileName: string, contentType: string) {
  const { bucket } = storageConfig();
  const safeName = fileName.replace(/[\r\n"]/g, "_").slice(0, 200) || "download";
  const command = new GetObjectCommand({
    Bucket: bucket,
    Key: objectKey,
    ResponseContentDisposition: `attachment; filename="${safeName}"`,
    ResponseContentType: contentType
  });
  return getSignedUrl(getClient(), command, { expiresIn: 300 });
}
