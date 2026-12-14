"use client";

import { planByCode } from "@khabarcloud/config";
import { newId, storageLimitMb, NOW, type MediaAsset, type Tenant } from "@khabarcloud/mock-data";
import { request, ApiError } from "@khabarcloud/api-client";
import { setPreview } from "@/components/content/media-src";

// Media module service (simulated). Nothing is uploaded to R2: files stay in this browser session.
const MB = 1_048_576;

/** Bilingual message pair so the UI can pick the right language. */
export type Msg = { en: string; hi: string };

const DOC_MIMES = ["application/pdf", "application/msword", "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "application/vnd.ms-excel", "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", "text/plain", "text/csv"];

export function kindOf(mime: string): MediaAsset["kind"] | null {
  if (/^image\/(jpeg|png|webp|gif|avif|svg\+xml)$/.test(mime)) return "image";
  if (mime.startsWith("video/")) return "video";
  if (mime.startsWith("audio/")) return "audio";
  if (DOC_MIMES.includes(mime)) return "document";
  return null;
}

/** Plan and quota check done before "upload" (mirrors /media/upload-url in PDF §16.3). Returns an error or null. */
export function checkUpload(tenant: Tenant, mime: string, bytes: number, freedBytes = 0): Msg | null {
  const kind = kindOf(mime);
  const plan = planByCode(tenant.plan);
  const mb = bytes / MB;
  if (!kind) return { en: `File type ${mime || "unknown"} is not allowed. Use images, video, audio, PDF or Office files.`, hi: `फ़ाइल प्रकार ${mime || "अज्ञात"} की अनुमति नहीं है। चित्र, वीडियो, ऑडियो, PDF या ऑफ़िस फ़ाइलें दें।` };
  if (kind === "video") {
    if (plan.maxVideoMb === null) return { en: `Video hosting is not part of the ${plan.name} plan. Embed a YouTube link in the story instead, or upgrade to Pro.`, hi: `${plan.name} प्लान में वीडियो होस्टिंग नहीं है। ख़बर में YouTube लिंक जोड़ें या Pro में अपग्रेड करें।` };
    if (mb > plan.maxVideoMb) return { en: `Video is ${mb.toFixed(1)} MB; the ${plan.name} plan allows up to ${plan.maxVideoMb} MB.`, hi: `वीडियो ${mb.toFixed(1)} MB है; ${plan.name} प्लान में अधिकतम ${plan.maxVideoMb} MB।` };
  } else if (mb > plan.maxFileMb) {
    return { en: `File is ${mb.toFixed(1)} MB; the ${plan.name} plan allows up to ${plan.maxFileMb} MB per file.`, hi: `फ़ाइल ${mb.toFixed(1)} MB है; ${plan.name} प्लान में प्रति फ़ाइल अधिकतम ${plan.maxFileMb} MB।` };
  }
  if (tenant.storageUsedMb + (bytes - freedBytes) / MB > storageLimitMb(tenant.plan)) {
    return { en: "Storage is full for your plan. Delete files or add +50 GB storage. Nothing is deleted automatically.", hi: "आपके प्लान का स्टोरेज भर गया है। फ़ाइलें हटाएँ या +50 GB स्टोरेज जोड़ें। कुछ भी अपने-आप नहीं हटता।" };
  }
  return null;
}

export interface UploadMeta { name: string; mime: string; bytes: number; width: number | null; height: number | null; durationSec: number | null; folder: string }

function tenantOf(db: { tenants: Tenant[] }, id: string) {
  const t = db.tenants.find((x) => x.id === id);
  if (!t) throw new ApiError(404, "Tenant not found");
  return t;
}

export function uploadAsset(tenantId: string, by: string, meta: UploadMeta, previewUrl: string) {
  return request("media.upload", (db) => {
    const t = tenantOf(db, tenantId);
    const err = checkUpload(t, meta.mime, meta.bytes);
    if (err) throw new ApiError(413, err.en, { hi: err.hi });
    const id = newId("m");
    const seed = `upload-${id}`;
    setPreview(seed, previewUrl);
    const asset: MediaAsset = { id, tenantId, kind: kindOf(meta.mime)!, name: meta.name, folder: meta.folder, seed, mime: meta.mime, bytes: meta.bytes,
      width: meta.width, height: meta.height, durationSec: meta.durationSec, alt: "", credit: "", uploadedAt: new Date(NOW).toISOString(), uploadedBy: by };
    db.media.unshift(asset);
    t.storageUsedMb += meta.bytes / MB;
    return asset;
  }, 250);
}

export function updateAsset(id: string, patch: Partial<Pick<MediaAsset, "alt" | "credit" | "folder" | "name">>) {
  return request("media.update", (db) => {
    const a = db.media.find((m) => m.id === id);
    if (!a) throw new ApiError(404, "File not found");
    Object.assign(a, patch);
  }, 300);
}

export function deleteAsset(id: string) {
  return request("media.delete", (db) => {
    const a = db.media.find((m) => m.id === id);
    if (!a) return;
    const t = db.tenants.find((x) => x.id === a.tenantId);
    if (t) t.storageUsedMb = Math.max(0, t.storageUsedMb - a.bytes / MB);
    db.media = db.media.filter((m) => m.id !== id);
  }, 350);
}

/** Replace the file behind an asset: same id (links keep working), new bytes, dimensions and preview. */
export function replaceAsset(id: string, meta: Omit<UploadMeta, "folder">, previewUrl: string) {
  return request("media.replace", (db) => {
    const a = db.media.find((m) => m.id === id);
    if (!a) throw new ApiError(404, "File not found");
    const t = tenantOf(db, a.tenantId);
    if (kindOf(meta.mime) !== a.kind) throw new ApiError(422, `Replace with the same kind of file (${a.kind}).`);
    const err = checkUpload(t, meta.mime, meta.bytes, a.bytes);
    if (err) throw new ApiError(413, err.en, { hi: err.hi });
    const seed = `upload-${newId("r")}`;
    setPreview(seed, previewUrl);
    t.storageUsedMb = Math.max(0, t.storageUsedMb + (meta.bytes - a.bytes) / MB);
    Object.assign(a, { ...meta, seed, uploadedAt: new Date(NOW).toISOString() });
  }, 500);
}

/** Save an edited (cropped/resized) image as a new asset next to the original. */
export function saveImageCopy(sourceId: string, by: string, dataUrl: string, width: number, height: number) {
  return request("media.copy", (db) => {
    const src = db.media.find((m) => m.id === sourceId);
    if (!src) throw new ApiError(404, "File not found");
    const t = tenantOf(db, src.tenantId);
    const bytes = Math.round(((dataUrl.length - dataUrl.indexOf(",") - 1) * 3) / 4);
    const err = checkUpload(t, "image/jpeg", bytes);
    if (err) throw new ApiError(413, err.en, { hi: err.hi });
    const id = newId("m");
    const seed = `upload-${id}`;
    setPreview(seed, dataUrl);
    const name = src.name.replace(/(\.[a-z0-9]+)?$/i, `-${width}x${height}.jpg`);
    const asset: MediaAsset = { ...src, id, seed, name, mime: "image/jpeg", bytes, width, height, uploadedAt: new Date(NOW).toISOString(), uploadedBy: by };
    db.media.unshift(asset);
    t.storageUsedMb += bytes / MB;
    return asset;
  }, 400);
}

// ---- Folders: derived from asset.folder; empty folders created this session are kept in localStorage. ----
const folderKey = (tenantId: string) => `kc-media-folders-${tenantId}`;

export function savedFolders(tenantId: string): string[] {
  if (typeof window === "undefined") return [];
  try { return JSON.parse(window.localStorage.getItem(folderKey(tenantId)) ?? "[]") as string[]; } catch { return []; }
}
function writeFolders(tenantId: string, list: string[]) {
  window.localStorage.setItem(folderKey(tenantId), JSON.stringify([...new Set(list)]));
}

export async function createFolder(tenantId: string, name: string) {
  writeFolders(tenantId, [...savedFolders(tenantId), name]);
  return request("media.folder.create", () => undefined, 200);
}

export function renameFolder(tenantId: string, from: string, to: string) {
  writeFolders(tenantId, savedFolders(tenantId).map((f) => (f === from ? to : f)));
  return request("media.folder.rename", (db) => {
    db.media.forEach((m) => { if (m.tenantId === tenantId && m.folder === from) m.folder = to; });
  }, 300);
}

/** Deletes the folder; any files in it move to the library root (never deleted). */
export function deleteFolder(tenantId: string, name: string) {
  writeFolders(tenantId, savedFolders(tenantId).filter((f) => f !== name));
  return request("media.folder.delete", (db) => {
    db.media.forEach((m) => { if (m.tenantId === tenantId && m.folder === name) m.folder = ""; });
  }, 300);
}

/** Error text in the UI language (service errors carry a Hindi copy in `fields.hi`). */
export const errText = (e: unknown, lang: "en" | "hi") =>
  lang === "hi" && e instanceof ApiError && e.fields?.hi ? e.fields.hi : (e as Error).message;
