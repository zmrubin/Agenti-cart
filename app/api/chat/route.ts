import Anthropic from "@anthropic-ai/sdk";
import { NextResponse } from "next/server";
import { getSession } from "@/lib/cart";
import { runTool, tools } from "@/lib/agent/tools";
import { SYSTEM_PROMPT } from "@/lib/agent/system-prompt";

export const runtime = "nodejs";

const MODEL = "claude-opus-4-8";
const MAX_TOOL_ITERATIONS = 12;

/**
 * Agent loop endpoint.
 *
 * Holds the per-session conversation + working cart in memory, runs Claude with
 * tool use until it stops calling tools, and returns the assistant's reply plus
 * the current cart and (if minted) the Instacart checkout URL.
 */
export async function POST(req: Request) {
  let body: { sessionId?: string; message?: string };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const sessionId = body.sessionId?.trim();
  const message = body.message?.trim();
  if (!sessionId || !message) {
    return NextResponse.json(
      { error: "sessionId and message are required." },
      { status: 400 },
    );
  }

  if (!process.env.ANTHROPIC_API_KEY) {
    return NextResponse.json(
      { error: "Server is missing ANTHROPIC_API_KEY. Configure it to chat." },
      { status: 500 },
    );
  }

  const session = getSession(sessionId);
  session.messages.push({ role: "user", content: message });

  const client = new Anthropic();

  try {
    let reply = "";

    for (let i = 0; i < MAX_TOOL_ITERATIONS; i++) {
      const response = await client.messages.create({
        model: MODEL,
        max_tokens: 16000,
        thinking: { type: "adaptive" },
        system: SYSTEM_PROMPT,
        tools,
        messages: session.messages,
      });

      // Persist the assistant turn (including any tool_use blocks) verbatim.
      session.messages.push({
        role: "assistant",
        content: response.content,
      });

      // Collect any text the model produced this turn.
      reply = response.content
        .filter((b): b is Anthropic.TextBlock => b.type === "text")
        .map((b) => b.text)
        .join("\n")
        .trim();

      if (response.stop_reason !== "tool_use") {
        break;
      }

      // Execute every requested tool and feed results back.
      const toolUses = response.content.filter(
        (b): b is Anthropic.ToolUseBlock => b.type === "tool_use",
      );
      const toolResults: Anthropic.ToolResultBlockParam[] = [];
      for (const toolUse of toolUses) {
        const result = await runTool(
          session,
          toolUse.name,
          (toolUse.input ?? {}) as Record<string, unknown>,
        );
        toolResults.push({
          type: "tool_result",
          tool_use_id: toolUse.id,
          content: result,
        });
      }
      session.messages.push({ role: "user", content: toolResults });
    }

    return NextResponse.json({
      reply,
      cart: session.cart,
      checkoutUrl: session.checkoutUrl,
    });
  } catch (err) {
    console.error("Chat route error:", err);
    const messageText =
      err instanceof Anthropic.APIError
        ? `Anthropic API error (${err.status}): ${err.message}`
        : err instanceof Error
          ? err.message
          : "Unknown error.";
    return NextResponse.json({ error: messageText }, { status: 500 });
  }
}
