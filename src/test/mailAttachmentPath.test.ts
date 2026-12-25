import { describe, expect, it } from "vitest";
import { SIGNED_URL_TTL, isMailAttachmentPath } from "../../supabase/functions/admin-email-send/attachments";

describe("mail attachment links", () => {
  it("expire after one week", () => {
    expect(SIGNED_URL_TTL).toBe(7 * 24 * 60 * 60);
  });

  it("accept only files uploaded through the composer", () => {
    expect(isMailAttachmentPath("3f2b8c1e-9a4d-4c7b-8e21-0a1b2c3d4e5f/Quote 2026.pdf")).toBe(true);
    expect(isMailAttachmentPath("private/secret.pdf")).toBe(false);
    expect(isMailAttachmentPath("3f2b8c1e-9a4d-4c7b-8e21-0a1b2c3d4e5f/../other/file.pdf")).toBe(false);
    expect(isMailAttachmentPath("3f2b8c1e-9a4d-4c7b-8e21-0a1b2c3d4e5f/")).toBe(false);
    expect(isMailAttachmentPath("")).toBe(false);
  });
});
