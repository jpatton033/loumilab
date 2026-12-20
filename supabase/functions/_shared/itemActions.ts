/**
 * What the button on a product or service does. Import-free so the site,
 * the editor and the server (checkout, inquiries) share one rule.
 *
 * An item's own choice wins, then the site default, then the legacy behavior
 * (service businesses request, everything else adds to cart). Add to cart needs
 * active payments; without them the item shows the owner's fallback button.
 * Connecting Stripe never changes a choice the owner made.
 */
export type ItemAction = "cart" | "quote" | "inquire" | "service" | "contact" | "display";
export type RequestType = "quote" | "inquire" | "service" | "contact";

export const ITEM_ACTIONS: { key: ItemAction; label: string; button: string; hint: string }[] = [
  { key: "cart", label: "Add to cart", button: "Add", hint: "Online checkout. Needs Stripe connected." },
  { key: "quote", label: "Request a quote", button: "Request a quote", hint: "Visitors ask for a custom price." },
  { key: "inquire", label: "Inquire", button: "Inquire", hint: "Visitors ask for more information." },
  { key: "service", label: "Request service", button: "Request service", hint: "Visitors ask you to do the work." },
  { key: "contact", label: "Contact us", button: "Contact us", hint: "Visitors send a general message." },
  { key: "display", label: "Display only", button: "", hint: "Shown on the site with no button." },
];

export const REQUEST_TYPE_LABELS: Record<RequestType, string> = {
  quote: "Quote request", inquire: "Inquiry", service: "Service request", contact: "Message",
};

export const isItemAction = (v: unknown): v is ItemAction => ITEM_ACTIONS.some((a) => a.key === v);
const FALLBACKS: ItemAction[] = ["contact", "quote", "inquire"];

export interface ActionInput {
  itemAction?: string | null;
  itemLabel?: string | null;
  siteDefault?: string | null;
  /** Legacy: service industries lead with a request, not a cart. */
  requestLed?: boolean;
  paymentsActive: boolean;
  /** Owner's button when checkout is unavailable (contact | quote | inquire). */
  fallback?: string | null;
}

/** The owner's intent, before checking whether payments are available. */
export const chosenAction = (i: Pick<ActionInput, "itemAction" | "siteDefault" | "requestLed">): ItemAction =>
  isItemAction(i.itemAction) ? i.itemAction : isItemAction(i.siteDefault) ? i.siteDefault : i.requestLed ? "service" : "cart";

export const resolveItemAction = (i: ActionInput): { action: ItemAction; label: string; fellBack: boolean } => {
  const chosen = chosenAction(i);
  const fellBack = chosen === "cart" && !i.paymentsActive;
  const action = fellBack ? (FALLBACKS.find((f) => f === i.fallback) ?? "contact") : chosen;
  const custom = (i.itemLabel ?? "").trim().slice(0, 40);
  // A label written for checkout would mislead on a fallback button.
  const label = custom && !fellBack && action !== "display" ? custom : ITEM_ACTIONS.find((a) => a.key === action)!.button;
  return { action, label, fellBack };
};

export const requestTypeFor = (action: ItemAction): RequestType | null =>
  action === "cart" || action === "display" ? null : action;

/** Server rule: only items meant for the cart can be checked out. */
export const checkoutAllowed = (itemAction?: string | null, siteDefault?: string | null) =>
  chosenAction({ itemAction, siteDefault }) === "cart";
