// StorageProvider against any S3-compatible service we run (MinIO in our own
// container stack). Signed with SigV4 by hand so the service carries no vendor
// SDK, and so the same adapter works against MinIO, Garage, Ceph or S3 itself.
//
// Administrative credentials never leave this process: the frontend only ever
// receives short-lived presigned URLs handed out by the API.

import { createHash, createHmac } from "node:crypto";

import { env } from "../env.js";
import { type StorageProvider, unconfigured } from "./types.js";

type Config = {
  endpoint: string;
  bucket: string;
  region: string;
  accessKey: string;
  secretKey: string;
  publicBaseUrl: string;
};

function config(): Config | null {
  if (!env.storageEndpoint || !env.storageBucket || !env.storageAccessKey || !env.storageSecretKey) return null;
  const endpoint = env.storageEndpoint.replace(/\/+$/, "");
  return {
    endpoint,
    bucket: env.storageBucket,
    region: env.storageRegion,
    accessKey: env.storageAccessKey,
    secretKey: env.storageSecretKey,
    publicBaseUrl: (env.storagePublicBaseUrl ?? endpoint).replace(/\/+$/, ""),
  };
}

const sha256Hex = (input: string | Uint8Array) => createHash("sha256").update(input).digest("hex");
const hmac = (key: Buffer | string, data: string) => createHmac("sha256", key).update(data).digest();

function stamps(now = new Date()) {
  const amz = now.toISOString().replace(/[:-]|\.\d{3}/g, "");
  return { amzDate: amz, dateStamp: amz.slice(0, 8) };
}

function signingKey(cfg: Config, dateStamp: string): Buffer {
  return hmac(hmac(hmac(hmac(`AWS4${cfg.secretKey}`, dateStamp), cfg.region), "s3"), "aws4_request");
}

function encodeKey(key: string): string {
  return key
    .split("/")
    .map((part) => encodeURIComponent(part))
    .join("/");
}

/** Path-style object URL — the form MinIO and every S3 clone accept. */
function objectPath(cfg: Config, key: string): string {
  return `/${cfg.bucket}/${encodeKey(key)}`;
}

function authorizedHeaders(
  cfg: Config,
  method: string,
  path: string,
  payloadHash: string,
  extra: Record<string, string> = {},
): Record<string, string> {
  const { amzDate, dateStamp } = stamps();
  const host = new URL(cfg.endpoint).host;
  const headers: Record<string, string> = {
    host,
    "x-amz-content-sha256": payloadHash,
    "x-amz-date": amzDate,
    ...Object.fromEntries(Object.entries(extra).map(([k, v]) => [k.toLowerCase(), v])),
  };
  const signedHeaders = Object.keys(headers).sort();
  const canonicalHeaders = signedHeaders.map((h) => `${h}:${headers[h]!.trim()}\n`).join("");
  const signedHeaderList = signedHeaders.join(";");

  const canonicalRequest = [method, path, "", canonicalHeaders, signedHeaderList, payloadHash].join("\n");
  const scope = `${dateStamp}/${cfg.region}/s3/aws4_request`;
  const stringToSign = ["AWS4-HMAC-SHA256", amzDate, scope, sha256Hex(canonicalRequest)].join("\n");
  const signature = createHmac("sha256", signingKey(cfg, dateStamp)).update(stringToSign).digest("hex");

  return {
    ...headers,
    Authorization: `AWS4-HMAC-SHA256 Credential=${cfg.accessKey}/${scope}, SignedHeaders=${signedHeaderList}, Signature=${signature}`,
  };
}

export function s3StorageProvider(): StorageProvider {
  const cfg = config();
  if (!cfg) {
    return unconfigured<StorageProvider>(
      "StorageProvider",
      "put(key, body, contentType) / signedUrl(key, ttl) — set APEX_STORAGE_ENDPOINT, APEX_STORAGE_BUCKET, APEX_STORAGE_ACCESS_KEY, APEX_STORAGE_SECRET_KEY",
    );
  }

  const selfHosted = !/\.amazonaws\.com$/i.test(new URL(cfg.endpoint).hostname);

  return {
    name: "StorageProvider",
    implementation: `s3-compatible (${cfg.endpoint}/${cfg.bucket})`,
    selfHosted,

    async health() {
      // HEAD on the bucket: proves credentials AND that the bucket exists.
      const path = `/${cfg.bucket}`;
      try {
        const res = await fetch(`${cfg.endpoint}${path}`, {
          method: "HEAD",
          headers: authorizedHeaders(cfg, "HEAD", path, sha256Hex("")),
        });
        return res.ok
          ? { ok: true, detail: `bucket ${cfg.bucket} reachable` }
          : { ok: false, detail: `bucket check returned ${res.status}` };
      } catch (err) {
        return { ok: false, detail: err instanceof Error ? err.message : String(err) };
      }
    },

    async put(key, body, contentType) {
      const path = objectPath(cfg, key);
      const res = await fetch(`${cfg.endpoint}${path}`, {
        method: "PUT",
        headers: {
          ...authorizedHeaders(cfg, "PUT", path, sha256Hex(body), { "content-type": contentType }),
          "content-type": contentType,
        },
        body,
      });
      if (!res.ok) throw new Error(`storage put ${res.status}: ${(await res.text()).slice(0, 200)}`);
      return { url: `${cfg.publicBaseUrl}${path}` };
    },

    async signedUrl(key, expiresInSeconds) {
      const { amzDate, dateStamp } = stamps();
      const path = objectPath(cfg, key);
      const host = new URL(cfg.endpoint).host;
      const scope = `${dateStamp}/${cfg.region}/s3/aws4_request`;
      const params = new URLSearchParams({
        "X-Amz-Algorithm": "AWS4-HMAC-SHA256",
        "X-Amz-Credential": `${cfg.accessKey}/${scope}`,
        "X-Amz-Date": amzDate,
        "X-Amz-Expires": String(Math.max(1, Math.min(expiresInSeconds, 604800))),
        "X-Amz-SignedHeaders": "host",
      });
      const canonicalRequest = [
        "GET",
        path,
        params.toString(),
        `host:${host}\n`,
        "host",
        "UNSIGNED-PAYLOAD",
      ].join("\n");
      const stringToSign = ["AWS4-HMAC-SHA256", amzDate, scope, sha256Hex(canonicalRequest)].join("\n");
      const signature = createHmac("sha256", signingKey(cfg, dateStamp)).update(stringToSign).digest("hex");
      return `${cfg.publicBaseUrl}${path}?${params.toString()}&X-Amz-Signature=${signature}`;
    },
  };
}
