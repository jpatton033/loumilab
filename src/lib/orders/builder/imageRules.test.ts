import { describe, expect, it } from "vitest";
import { inspectRaster } from "../../../../supabase/functions/sites-media/imageRules";

function png(width: number, height: number) {
  const bytes = new Uint8Array(24); bytes.set([137, 80, 78, 71, 13, 10, 26, 10]);
  const view = new DataView(bytes.buffer); view.setUint32(16, width); view.setUint32(20, height); return bytes;
}
describe("image upload content validation", () => {
  it("reads PNG dimensions from actual bytes rather than the claimed file type", () => {
    expect(inspectRaster(png(180, 90))).toEqual({ width: 180, height: 90, png: true });
  });
  it("rejects SVG and HTML even if named as an image", () => {
    expect(() => inspectRaster(new TextEncoder().encode('<svg onload="alert(1)"></svg>'))).toThrow("SVG");
    expect(() => inspectRaster(new TextEncoder().encode("<html>not an image</html>"))).toThrow("Use a PNG");
  });
  it("rejects a pixel bomb before decoding and rejects zero dimensions", () => {
    expect(() => inspectRaster(png(6000, 6000))).toThrow("25 megapixels");
    expect(() => inspectRaster(png(10001, 1))).toThrow("10,000");
    expect(() => inspectRaster(png(0, 90))).toThrow("25 megapixels");
  });
  it("accepts the maximum supported pixel count", () => {
    expect(inspectRaster(png(5000, 5000)).width).toBe(5000);
  });
});