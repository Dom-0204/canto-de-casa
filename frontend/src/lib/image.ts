// Client-side photo compression before upload: menu photos stay small (~200 KB),
// so admin uploads from a phone are fast even on 4G.
export async function compressImage(file: File, maxSize = 1000, quality = 0.82): Promise<File> {
  if (!file.type.startsWith("image/")) {
    throw new Error("Escolha um arquivo de imagem");
  }
  try {
    const bitmap = await createImageBitmap(file);
    const scale = Math.min(1, maxSize / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(bitmap.width * scale));
    canvas.height = Math.max(1, Math.round(bitmap.height * scale));
    const ctx = canvas.getContext("2d");
    if (!ctx) return file;
    ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", quality));
    if (!blob) return file;
    return new File([blob], "foto.jpg", { type: "image/jpeg" });
  } catch {
    return file; // format the browser can't decode (e.g. HEIC) — let the backend validate
  }
}
