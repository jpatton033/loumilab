/** Emailed download links stay valid for one week. */
export const SIGNED_URL_TTL = 60 * 60 * 24 * 7;

/**
 * Attachment files live at `<upload id>/<file name>` in the mail bucket.
 * Anything else (other folders, traversal, empty names) is refused so a
 * send request can only link files uploaded through the mail composer.
 */
const PATH_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\/[\w.\- ]{1,200}$/i;

export const isMailAttachmentPath = (path: string): boolean =>
  PATH_RE.test(path) && !path.includes("..");
