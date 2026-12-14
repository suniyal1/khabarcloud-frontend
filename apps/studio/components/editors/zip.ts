// Tiny read-only ZIP reader for theme import: lists the central directory and inflates one entry with the
// browser's DecompressionStream. Nothing is executed or written anywhere.

export interface ZipEntry { name: string; method: number; compressedSize: number; size: number; offset: number }

export function listZipEntries(buf: ArrayBuffer): ZipEntry[] {
  const v = new DataView(buf);
  let end = -1;
  for (let i = buf.byteLength - 22; i >= Math.max(0, buf.byteLength - 22 - 65535); i--) {
    if (v.getUint32(i, true) === 0x06054b50) { end = i; break; }
  }
  if (end < 0) throw new Error("Not a zip file (no end-of-directory record)");
  const count = v.getUint16(end + 10, true);
  let p = v.getUint32(end + 16, true);
  const dec = new TextDecoder();
  const out: ZipEntry[] = [];
  for (let n = 0; n < count; n++) {
    if (v.getUint32(p, true) !== 0x02014b50) throw new Error("Corrupt central directory");
    const nameLen = v.getUint16(p + 28, true), extraLen = v.getUint16(p + 30, true), commentLen = v.getUint16(p + 32, true);
    out.push({
      method: v.getUint16(p + 10, true), compressedSize: v.getUint32(p + 20, true), size: v.getUint32(p + 24, true), offset: v.getUint32(p + 42, true),
      name: dec.decode(new Uint8Array(buf, p + 46, nameLen)),
    });
    p += 46 + nameLen + extraLen + commentLen;
  }
  return out;
}

export async function readZipText(buf: ArrayBuffer, e: ZipEntry): Promise<string> {
  const v = new DataView(buf);
  const start = e.offset + 30 + v.getUint16(e.offset + 26, true) + v.getUint16(e.offset + 28, true);
  const raw = new Uint8Array(buf, start, e.compressedSize);
  if (e.method === 0) return new TextDecoder().decode(raw);
  if (e.method !== 8) throw new Error(`Unsupported compression method ${e.method}`);
  if (typeof DecompressionStream === "undefined") throw new Error("This browser cannot inflate zip entries");
  const stream = new Blob([raw]).stream().pipeThrough(new DecompressionStream("deflate-raw"));
  return new Response(stream).text();
}

/** Zip-slip: reject absolute paths, drive letters, backslashes and any ".." segment. */
export const unsafeZipPath = (name: string) => name.startsWith("/") || /^[a-zA-Z]:/.test(name) || name.includes("\\") || name.split("/").includes("..");

export const ALLOWED_THEME_FILES = /\.(json|css|png|jpe?g|webp|woff2|svg)$/i;
