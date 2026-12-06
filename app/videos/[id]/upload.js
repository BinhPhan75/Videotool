import { upload } from "@vercel/blob/client";

export async function uploadFile(file, folder, onProgress) {
  const name = file.name.replace(/[^\w.\-]+/g, "_");
  const b = await upload(`${folder}/${name}`, file, { access: "public", handleUploadUrl: "/api/upload", multipart: true, onUploadProgress: (e) => onProgress?.(Math.round(e.percentage)) });
  return b.url;
}
