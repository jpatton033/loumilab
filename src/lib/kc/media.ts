import { uploadKcMedia } from "@/lib/kc/queries";

export const IMAGE_TYPES = ["image/png", "image/jpeg", "image/webp", "image/svg+xml", "image/gif"];
export const MAX_IMAGE_BYTES = 10 * 1024 * 1024;
const MAX_WIDTH = 2400;

export const checkImageFile = (file: File): string | null => {
  if (!IMAGE_TYPES.includes(file.type)) return "Use a PNG, JPEG, WebP, GIF or SVG image.";
  if (file.size > MAX_IMAGE_BYTES) return "Images must be 10 MB or smaller.";
  return null;
};

const loadImage = (url: string) =>
  new Promise<HTMLImageElement>((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("That file could not be read as an image."));
    img.src = url;
  });

/**
 * Re-encode in the browser: SVG is rasterized to PNG (scripts never survive),
 * large rasters are scaled to 2400px; PNG stays PNG so chart text stays crisp.
 * Decoding through a canvas also proves the file really is an image.
 */
export const optimizeImage = async (file: File): Promise<File> => {
  const isSvg = file.type === "image/svg+xml";
  if (file.type === "image/gif") return file;
  const url = URL.createObjectURL(file);
  try {
    const img = await loadImage(url);
    const w0 = img.naturalWidth || 1600;
    const h0 = img.naturalHeight || 900;
    const scale = Math.min(1, MAX_WIDTH / w0) * (isSvg && w0 < 1200 ? 2 : 1);
    if (!isSvg && scale === 1 && file.size < 1.5 * 1024 * 1024) return file;
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(w0 * scale);
    canvas.height = Math.round(h0 * scale);
    canvas.getContext("2d")!.drawImage(img, 0, 0, canvas.width, canvas.height);
    const outType = isSvg || file.type === "image/png" ? "image/png" : "image/webp";
    const blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, outType, 0.9));
    if (!blob) return file;
    const base = file.name.replace(/\.[^.]+$/, "") || "image";
    return new File([blob], `${base}.${outType === "image/png" ? "png" : "webp"}`, { type: outType });
  } finally {
    URL.revokeObjectURL(url);
  }
};

export const uploadArticleImage = async (file: File, articleId: string) => {
  const err = checkImageFile(file);
  if (err) throw new Error(err);
  const optimized = await optimizeImage(file);
  return uploadKcMedia(optimized, `articles/${articleId}`);
};

/** Copy a pasted data:/blob:/external image into managed storage. Throws when it can't be fetched (e.g. CORS). */
export const rehostImage = async (src: string, articleId: string) => {
  const res = await fetch(src);
  if (!res.ok) throw new Error("fetch failed");
  const blob = await res.blob();
  const type = blob.type || "image/png";
  const ext = type.split("/")[1]?.replace("svg+xml", "svg") ?? "png";
  return uploadArticleImage(new File([blob], `pasted.${ext}`, { type }), articleId);
};
