# Cart Agent

An AI grocery-cart builder. Chat with a Claude-powered agent to assemble a
grocery cart — recipes, meal prep, nutrition plans — then check out on Instacart.
The agent builds and pre-fills the cart; you tap **Order on Instacart** to place
the order (assisted-handoff model for v1).

Checkouts run under our Instacart affiliate attribution, which funds operation of
the site and token usage.

## Stack

- **Next.js 15** (App Router) + **TypeScript** + **Tailwind CSS** — one
  deployable, with the Instacart key kept server-side.
- **Claude** via `@anthropic-ai/sdk` with tool use (model `claude-opus-4-8`,
  adaptive thinking).
- **Instacart Developer Platform (IDP)** for minting hosted, pre-filled carts.

## How it works

```
chat → agent uses cart tools to assemble items → you review the live cart
     → finalize_cart mints an Instacart URL → "Order on Instacart" → checkout
```

- `app/page.tsx` — chat UI: message thread + live cart panel + "Order on
  Instacart" button.
- `app/api/chat/route.ts` — the agent loop. Runs Claude with tool use, holds the
  per-session conversation and working cart in memory.
- `lib/agent/system-prompt.ts` — the grocery-assistant persona.
- `lib/agent/tools.ts` — tool defs + handlers: `add_item`, `remove_item`,
  `update_item`, `view_cart`, and `finalize_cart`.
- `lib/instacart.ts` — IDP client: `createProductsLink()`.
- `lib/cart.ts` — working-cart types + in-memory session store (swap for a DB
  later).

## Setup

1. Install dependencies:

   ```bash
   npm install
   ```

2. Configure environment variables. Copy the example and fill it in:

   ```bash
   cp .env.example .env.local
   ```

   - `ANTHROPIC_API_KEY` — required, from <https://platform.claude.com>.
   - `INSTACART_API_KEY` — optional for local dev. Without it the app runs and
     the cart works; only `finalize_cart` returns a "configure
     INSTACART_API_KEY" message.
   - `INSTACART_API_BASE` — defaults to the dev host
     (`https://connect.dev.instacart.tools`).

### Getting an Instacart dev key

The Instacart Developer Platform uses API-key auth. Request a development key
from your Instacart representative or the Instacart developer portal. Use the dev
host (`connect.dev.instacart.tools`) while building; switch
`INSTACART_API_BASE` to `https://connect.instacart.com` for production.

## Run

```bash
npm run dev      # start the dev server at http://localhost:3000
npm run build    # production build
npm run lint     # lint
```

Open <http://localhost:3000>, chat to add items, and watch the cart panel update.
With a real dev key, **finalize** the cart to get a working
`connect.dev.instacart.tools` URL that opens a pre-filled Instacart list.

## Notes

- The working cart and conversation live in memory per session
  (`lib/cart.ts`). Swap the in-memory `Map` for a database when you need
  persistence or multiple server instances.
- A `finalize_cart` request pre-fills an Instacart cart but does **not** place an
  order — the user completes checkout on Instacart.

See [`docs/instacart-vs-amazon-fresh.md`](docs/instacart-vs-amazon-fresh.md) for
why we chose Instacart over Amazon Fresh / Whole Foods.
