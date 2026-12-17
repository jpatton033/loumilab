/** One HTTP request sent to an address we already checked, so a later DNS answer can't swap the destination. */
export type PinnedResponse = { status: number; headers: Headers };

export async function pinnedRequest(url: URL, ip: string, timeout: number): Promise<PinnedResponse> {
  const https = url.protocol === "https:";
  let conn: Deno.Conn | null = null;
  let timedOut = false;
  let giveUp: () => void = () => {};
  const deadline = new Promise<never>((_, reject) => { giveUp = () => reject(new Error("timeout")); });
  deadline.catch(() => {});
  const timer = setTimeout(() => { timedOut = true; try { conn?.close(); } catch { /* already closed */ } giveUp(); }, timeout);
  try {
    // A connection that never answers can't be cancelled, so stop waiting for it and close it if it ever opens.
    const pending = Deno.connect({ hostname: ip, port: https ? 443 : 80 });
    pending.then((c) => { if (timedOut) { try { c.close(); } catch { /* already closed */ } } }, () => {});
    const tcp = await Promise.race([pending, deadline]);
    conn = tcp;
    // The certificate is still checked against the real host name.
    if (https) conn = await Promise.race([Deno.startTls(tcp, { hostname: url.hostname }), deadline]);
    const head = `GET ${url.pathname || "/"}${url.search} HTTP/1.1\r\nHost: ${url.hostname}\r\nUser-Agent: loumilab-security-check\r\nAccept: */*\r\nConnection: close\r\n\r\n`;
    const out = new TextEncoder().encode(head);
    for (let sent = 0; sent < out.length;) sent += await conn.write(out.subarray(sent));
    const buf = new Uint8Array(65536); let len = 0; let text = "";
    while (len < buf.length) {
      const n = await conn.read(buf.subarray(len));
      if (n === null) break;
      len += n;
      text = new TextDecoder("latin1").decode(buf.subarray(0, len));
      if (text.includes("\r\n\r\n")) break;
    }
    const end = text.indexOf("\r\n\r\n");
    const lines = (end >= 0 ? text.slice(0, end) : text).split("\r\n");
    const m = lines[0]?.match(/^HTTP\/1\.[01] (\d{3})/);
    if (!m) throw new Error("bad response");
    const headers = new Headers();
    for (const l of lines.slice(1)) {
      const i = l.indexOf(":");
      if (i > 0) { try { headers.append(l.slice(0, i).trim(), l.slice(i + 1).trim()); } catch { /* skip malformed header */ } }
    }
    return { status: Number(m[1]), headers };
  } finally {
    clearTimeout(timer);
    try { conn?.close(); } catch { /* already closed */ }
  }
}
