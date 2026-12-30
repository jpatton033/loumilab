/** Recovery contract: an unfinished event must never be acknowledged as done. */
export interface EventLeaseStore {
  claim: () => Promise<"claimed" | "duplicate" | "busy">;
  finish: (error: string | null) => Promise<void>;
}

export async function deliverEvent(store: EventLeaseStore, process: () => Promise<void>): Promise<number> {
  const state = await store.claim();
  if (state === "duplicate") return 200;
  if (state === "busy") return 503;
  try {
    await process();
    await store.finish(null);
    return 200;
  } catch (error) {
    await store.finish(error instanceof Error ? error.message : "Processing failed");
    return 500;
  }
}