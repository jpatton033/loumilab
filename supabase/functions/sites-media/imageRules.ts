/** Reject unsupported content and oversized dimensions before allocating decoded pixels. */
export function inspectRaster(bytes: Uint8Array) {
  const png = bytes.length >= 24 && [137, 80, 78, 71, 13, 10, 26, 10].every((v, i) => bytes[i] === v);
  const jpeg = bytes.length >= 12 && bytes[0] === 255 && bytes[1] === 216 && bytes[2] === 255;
  if (!png && !jpeg) throw new Error("Use a PNG, JPG or WebP image. SVG uploads are not supported.");
  let width = 0, height = 0;
  if (png) { const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength); width = view.getUint32(16); height = view.getUint32(20); }
  if (jpeg) {
    let i = 2;
    while (i + 9 < bytes.length) {
      if (bytes[i++] !== 255) break;
      const marker = bytes[i++], size = (bytes[i] << 8) | bytes[i + 1];
      if (size < 2 || i + size > bytes.length) break;
      if ([192, 193, 194].includes(marker)) { height = (bytes[i + 3] << 8) | bytes[i + 4]; width = (bytes[i + 5] << 8) | bytes[i + 6]; break; }
      i += size;
    }
  }
  if (!width || !height || width * height > 25_000_000 || width > 10000 || height > 10000) throw new Error("Use an image under 25 megapixels and 10,000 pixels per side.");
  return { width, height, png };
}