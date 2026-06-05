import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Cart Agent — AI grocery cart builder",
  description:
    "Chat with an AI agent to assemble a grocery cart and check out on Instacart.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
