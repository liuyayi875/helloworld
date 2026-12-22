import { query } from "@/lib/db";

const MAX_IMAGE_BYTES = 10 * 1024 * 1024;
const ALLOWED_IMAGE_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/gif",
  "image/webp",
  "image/avif",
  "image/heic",
  "image/heif",
]);

export type StoredImage = {
  id: string;
  contentType: string;
  bytes: Buffer;
};

/**
 * 校验上传文件是否为允许的图片类型与大小。
 */
export function validateImageFile(file: File): string | null {
  if (!ALLOWED_IMAGE_TYPES.has(file.type)) {
    return "不是支持的图片格式（支持 JPG / PNG / GIF / WebP / AVIF / HEIC）";
  }
  if (file.size > MAX_IMAGE_BYTES) {
    return "超过 10MB，已跳过";
  }
  return null;
}

/**
 * 将图片字节写入数据库，返回新图片 id。
 */
export async function saveImage(ownerSub: string, contentType: string, bytes: Buffer): Promise<string> {
  const rows = await query<{ id: string }>(
    `insert into diary_images (owner_sub, content_type, bytes)
     values ($1, $2, $3)
     returning id`,
    [ownerSub, contentType, bytes],
  );
  return rows[0].id;
}

/**
 * 读取属于当前主人的图片。
 */
export async function getImage(ownerSub: string, id: string): Promise<StoredImage | null> {
  const rows = await query<{ id: string; content_type: string; bytes: Buffer }>(
    "select id, content_type, bytes from diary_images where owner_sub = $1 and id = $2",
    [ownerSub, id],
  );
  const row = rows[0];
  if (!row) return null;
  return { id: row.id, contentType: row.content_type, bytes: Buffer.from(row.bytes) };
}
