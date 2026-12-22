import { NextResponse, type NextRequest } from "next/server";
import { isUuid, privateJson, requireApiOwner } from "@/lib/http";
import { getImage, saveImage, validateImageFile } from "@/lib/images";

/**
 * GET /api/images?id=<uuid>
 * 校验登录主人后直接返回私有图片字节。
 */
export async function GET(request: NextRequest) {
  const auth = await requireApiOwner(request);
  if ("response" in auth) return auth.response;

  const id = request.nextUrl.searchParams.get("id") ?? "";
  if (!isUuid(id)) {
    return privateJson({ error: "无权访问该图片" }, 403);
  }

  const image = await getImage(auth.owner.sub, id);
  if (!image) {
    return privateJson({ error: "图片不存在" }, 404);
  }

  return new NextResponse(new Uint8Array(image.bytes), {
    status: 200,
    headers: {
      "Content-Type": image.contentType,
      "Cache-Control": "private, no-store",
    },
  });
}

/**
 * POST /api/images
 * 接收 multipart 图片并写入持久化存储。
 */
export async function POST(request: NextRequest) {
  const auth = await requireApiOwner(request);
  if ("response" in auth) return auth.response;

  const form = await request.formData().catch(() => null);
  const file = form?.get("file");
  if (!(file instanceof File)) {
    return privateJson({ error: "请选择图片文件" }, 400);
  }

  const problem = validateImageFile(file);
  if (problem) {
    return privateJson({ error: problem }, 400);
  }

  const bytes = Buffer.from(await file.arrayBuffer());
  const id = await saveImage(auth.owner.sub, file.type, bytes);
  return privateJson({ id, url: `/api/images?id=${id}` }, 201);
}
