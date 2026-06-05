import type Anthropic from "@anthropic-ai/sdk";

/**
 * Working-cart types + a tiny in-memory session store.
 *
 * This is deliberately simple: a Map keyed by sessionId, holding the working
 * cart, the running conversation history, and the most recently minted
 * Instacart checkout URL. Swap this for a real database (Postgres/Redis) when
 * you outgrow a single server process.
 */

export interface CartItem {
  /** Product name — used by Instacart for catalog matching. */
  name: string;
  quantity: number;
  /** Free-form unit, e.g. "each", "lb", "oz", "bunch". */
  unit: string;
}

export interface Session {
  id: string;
  cart: CartItem[];
  /** Full Claude conversation history (the API is stateless). */
  messages: Anthropic.MessageParam[];
  /** Last Instacart products_link_url minted via finalize_cart, if any. */
  checkoutUrl: string | null;
}

const sessions = new Map<string, Session>();

export function getSession(id: string): Session {
  let session = sessions.get(id);
  if (!session) {
    session = { id, cart: [], messages: [], checkoutUrl: null };
    sessions.set(id, session);
  }
  return session;
}

/** Case-insensitive name match used by the mutation helpers. */
function findItem(cart: CartItem[], name: string): CartItem | undefined {
  const needle = name.trim().toLowerCase();
  return cart.find((item) => item.name.trim().toLowerCase() === needle);
}

export function addItem(
  session: Session,
  name: string,
  quantity = 1,
  unit = "each",
): CartItem[] {
  const existing = findItem(session.cart, name);
  if (existing) {
    existing.quantity += quantity;
    existing.unit = unit;
  } else {
    session.cart.push({ name: name.trim(), quantity, unit });
  }
  return session.cart;
}

export function removeItem(session: Session, name: string): CartItem[] {
  const needle = name.trim().toLowerCase();
  session.cart = session.cart.filter(
    (item) => item.name.trim().toLowerCase() !== needle,
  );
  return session.cart;
}

export function updateItem(
  session: Session,
  name: string,
  quantity?: number,
  unit?: string,
): CartItem[] | null {
  const item = findItem(session.cart, name);
  if (!item) return null;
  if (typeof quantity === "number") item.quantity = quantity;
  if (typeof unit === "string") item.unit = unit;
  return session.cart;
}
