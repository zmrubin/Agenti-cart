import type Anthropic from "@anthropic-ai/sdk";
import {
  addItem,
  removeItem,
  updateItem,
  type CartItem,
  type Session,
} from "@/lib/cart";
import { createProductsLink, InstacartConfigError } from "@/lib/instacart";

/** Tool definitions advertised to Claude. */
export const tools: Anthropic.Tool[] = [
  {
    name: "add_item",
    description:
      "Add a grocery item to the working cart. If the item already exists, its quantity is increased.",
    input_schema: {
      type: "object",
      properties: {
        name: {
          type: "string",
          description: "Product name, e.g. 'organic bananas' or 'whole milk'.",
        },
        quantity: {
          type: "number",
          description: "How many units to add. Defaults to 1.",
        },
        unit: {
          type: "string",
          description:
            "Unit of measure, e.g. 'each', 'lb', 'oz', 'bunch', 'gallon'. Defaults to 'each'.",
        },
      },
      required: ["name"],
    },
  },
  {
    name: "remove_item",
    description: "Remove an item from the working cart by name.",
    input_schema: {
      type: "object",
      properties: {
        name: { type: "string", description: "Name of the item to remove." },
      },
      required: ["name"],
    },
  },
  {
    name: "update_item",
    description:
      "Update the quantity and/or unit of an item already in the cart.",
    input_schema: {
      type: "object",
      properties: {
        name: { type: "string", description: "Name of the item to update." },
        quantity: { type: "number", description: "New quantity." },
        unit: { type: "string", description: "New unit of measure." },
      },
      required: ["name"],
    },
  },
  {
    name: "view_cart",
    description: "View the current contents of the working cart.",
    input_schema: { type: "object", properties: {} },
  },
  {
    name: "finalize_cart",
    description:
      "Mint an Instacart checkout link from the current cart so the user can place their order on Instacart. Call this when the user is ready to check out.",
    input_schema: { type: "object", properties: {} },
  },
];

function summarize(cart: CartItem[]): string {
  if (cart.length === 0) return "The cart is empty.";
  return cart
    .map((i) => `- ${i.quantity} ${i.unit} ${i.name}`)
    .join("\n");
}

/**
 * Execute a tool call against the session's working cart.
 *
 * Returns a string that is sent back to Claude as the tool_result content.
 */
export async function runTool(
  session: Session,
  name: string,
  input: Record<string, unknown>,
): Promise<string> {
  switch (name) {
    case "add_item": {
      const cart = addItem(
        session,
        String(input.name ?? "").trim(),
        typeof input.quantity === "number" ? input.quantity : 1,
        typeof input.unit === "string" && input.unit ? input.unit : "each",
      );
      return `Added. Cart now:\n${summarize(cart)}`;
    }
    case "remove_item": {
      const cart = removeItem(session, String(input.name ?? ""));
      return `Removed. Cart now:\n${summarize(cart)}`;
    }
    case "update_item": {
      const cart = updateItem(
        session,
        String(input.name ?? ""),
        typeof input.quantity === "number" ? input.quantity : undefined,
        typeof input.unit === "string" ? input.unit : undefined,
      );
      if (!cart) {
        return `No item named "${input.name}" is in the cart. Use add_item to add it.`;
      }
      return `Updated. Cart now:\n${summarize(cart)}`;
    }
    case "view_cart": {
      return summarize(session.cart);
    }
    case "finalize_cart": {
      if (session.cart.length === 0) {
        return "The cart is empty — add some items before finalizing.";
      }
      try {
        const { productsLinkUrl } = await createProductsLink(
          session.cart.map((i) => ({
            name: i.name,
            quantity: i.quantity,
            unit: i.unit,
            display_text: i.name,
            line_item_measurements: [{ quantity: i.quantity, unit: i.unit }],
          })),
          { title: "My Cart Agent Cart" },
        );
        session.checkoutUrl = productsLinkUrl;
        return `Checkout link is ready. The user can now tap "Order on Instacart" to review and place their order: ${productsLinkUrl}`;
      } catch (err) {
        if (err instanceof InstacartConfigError) {
          return `Could not create a checkout link: ${err.message}`;
        }
        return `Could not create a checkout link due to an error: ${
          err instanceof Error ? err.message : String(err)
        }`;
      }
    }
    default:
      return `Unknown tool: ${name}`;
  }
}
