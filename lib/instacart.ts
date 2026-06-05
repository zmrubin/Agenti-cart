/**
 * Instacart Developer Platform (IDP) client.
 *
 * createProductsLink() POSTs a list of line items to the IDP products_link
 * endpoint and returns an Instacart-hosted shareable cart URL that pre-fills a
 * cart for checkout. A request does NOT place an order — the user checks out on
 * Instacart.
 *
 * Checkouts run under our affiliate status (configured on the Instacart side
 * for the API key / linkback URL) so the site is funded by affiliate revenue.
 */

const DEFAULT_API_BASE = "https://connect.dev.instacart.tools";

export interface IdpLineItem {
  name: string;
  quantity: number;
  unit: string;
  display_text?: string;
  upcs?: string[];
  line_item_measurements?: { quantity: number; unit: string }[];
  filters?: { brand_filters?: string[]; health_filters?: string[] };
}

export interface CreateProductsLinkOptions {
  title?: string;
  imageUrl?: string;
  expiresIn?: number;
  instructions?: string[];
  /** Where Instacart links back to (your app). Carries affiliate attribution. */
  partnerLinkbackUrl?: string;
}

export interface CreateProductsLinkResult {
  productsLinkUrl: string;
}

export class InstacartConfigError extends Error {}

/**
 * Mint an Instacart products_link URL for the given line items.
 *
 * Throws InstacartConfigError with a clear message when INSTACART_API_KEY is
 * unset (graceful local-dev degradation), and a generic Error on API failure.
 */
export async function createProductsLink(
  lineItems: IdpLineItem[],
  opts: CreateProductsLinkOptions = {},
): Promise<CreateProductsLinkResult> {
  const apiKey = process.env.INSTACART_API_KEY;
  if (!apiKey) {
    throw new InstacartConfigError(
      "Instacart is not configured. Set INSTACART_API_KEY (get a dev key from " +
        "your Instacart rep / the developer portal) to enable checkout.",
    );
  }

  const apiBase = process.env.INSTACART_API_BASE || DEFAULT_API_BASE;
  const endpoint = `${apiBase.replace(/\/$/, "")}/idp/v1/products/products_link`;

  const body = {
    title: opts.title ?? "My Cart",
    image_url: opts.imageUrl,
    link_type: "shopping_list",
    expires_in: opts.expiresIn ?? 7,
    instructions: opts.instructions,
    line_items: lineItems,
    landing_page_configuration: {
      partner_linkback_url:
        opts.partnerLinkbackUrl ?? "https://cart-agent.example",
      enable_pantry_items: true,
    },
  };

  const res = await fetch(endpoint, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
      Accept: "application/json",
    },
    body: JSON.stringify(body),
  });

  if (!res.ok) {
    const detail = await res.text().catch(() => "");
    throw new Error(
      `Instacart IDP request failed (${res.status} ${res.statusText})${
        detail ? `: ${detail}` : ""
      }`,
    );
  }

  const data = (await res.json()) as { products_link_url?: string };
  if (!data.products_link_url) {
    throw new Error("Instacart IDP response did not include products_link_url.");
  }

  return { productsLinkUrl: data.products_link_url };
}
