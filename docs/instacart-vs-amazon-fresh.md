# Programmatic cart building: Instacart vs. Amazon Fresh / Whole Foods

We need to programmatically assemble a grocery cart from an AI agent and hand the
user off to checkout. This note compares the two candidate ecosystems.

## TL;DR

**Instacart Developer Platform (IDP) wins for v1.** It exposes a public,
API-key-authenticated endpoint that takes a list of items and returns an
Instacart-hosted shareable cart URL — exactly the assisted-handoff model we want.
Amazon has no comparable public "build a cart from a list" API.

## Instacart Developer Platform (IDP) ✅

- **Public + API-key auth.** Self-serve-ish: get a key from an Instacart rep or
  the developer portal, authenticate with `Authorization: Bearer <key>`.
- **List-to-cart endpoint.** `POST /idp/v1/products/products_link` accepts a list
  of line items (name, quantity, unit, optional UPCs/measurements, brand/health
  filters) and performs product-to-catalog matching on Instacart's side.
- **Hosted, shareable checkout URL.** Returns a `products_link_url` that pre-fills
  an Instacart cart. The user reviews and checks out on Instacart — a request
  does **not** place an order.
- **Affiliate-friendly.** A `landing_page_configuration.partner_linkback_url`
  carries attribution, so checkouts run under our affiliate status and fund the
  site.
- **Agent-ready.** Instacart ships an official MCP server for agents, and the
  REST endpoint is trivial to call from a server-side tool.
- **Multi-store.** Instacart spans many retailers, so the agent can suggest a
  store within Instacart's ecosystem based on the user's needs.

## Amazon Fresh / Whole Foods ❌ (for this use case)

- **No public list-to-cart API.** The Product Advertising API (PA-API) is for
  affiliate product discovery/links, not for building a fresh-grocery cart, and
  it gates access behind sales-driven affiliate qualification.
- **Cart/checkout is not openly programmable.** There's no public, key-auth
  endpoint that turns a list of grocery items into a pre-filled, checkout-ready
  Amazon Fresh cart. "Add to cart" links are limited and not a fresh-grocery cart
  builder.
- **Heavier partnership requirements.** Deeper Amazon grocery integrations
  generally require business agreements rather than self-serve API keys.

## Decision

Build v1 on **Instacart IDP**: the agent assembles a working cart, calls the IDP
products_link endpoint to mint a hosted URL, and the user taps "Order on
Instacart" to check out — under our affiliate attribution.
