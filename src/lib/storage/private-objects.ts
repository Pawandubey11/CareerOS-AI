import { DeleteObjectCommand, GetObjectCommand, PutObjectCommand, S3Client } from "@aws-sdk/client-s3";

function getStorageConfig() {
  const endpoint = process.env.OBJECT_STORAGE_ENDPOINT;
  const bucket = process.env.OBJECT_STORAGE_BUCKET;
  const accessKeyId = process.env.OBJECT_STORAGE_ACCESS_KEY;
  const secretAccessKey = process.env.OBJECT_STORAGE_SECRET_KEY;
  if (!endpoint || !bucket || !accessKeyId || !secretAccessKey) {
    throw new Error("Private object storage is not configured.");
  }
  const url = new URL(endpoint);
  if (url.protocol !== "https:" && process.env.NODE_ENV === "production") {
    throw new Error("Production object storage must use HTTPS.");
  }
  return { endpoint, bucket, accessKeyId, secretAccessKey };
}

let client: S3Client | undefined;
function getClient() {
  const config = getStorageConfig();
  client ??= new S3Client({
    region: process.env.OBJECT_STORAGE_REGION || "auto",
    endpoint: config.endpoint,
    forcePathStyle: true,
    credentials: { accessKeyId: config.accessKeyId, secretAccessKey: config.secretAccessKey },
  });
  return client;
}

export async function putPrivateObject(key: string, body: Buffer, contentType: string) {
  const config = getStorageConfig();
  await getClient().send(new PutObjectCommand({
    Bucket: config.bucket, Key: key, Body: body, ContentLength: body.byteLength,
    ContentType: contentType, ServerSideEncryption: "AES256",
    Metadata: { classification: "private-user-document" },
  }));
}

export async function getPrivateObject(key: string) {
  const config = getStorageConfig();
  return getClient().send(new GetObjectCommand({ Bucket: config.bucket, Key: key }));
}

export async function deletePrivateObject(key: string) {
  const config = getStorageConfig();
  await getClient().send(new DeleteObjectCommand({ Bucket: config.bucket, Key: key }));
}