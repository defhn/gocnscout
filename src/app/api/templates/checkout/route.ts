import { NextResponse } from "next/server";
import { getDiyTemplate } from "@/config/templates";
import { absoluteUrl } from "@/lib/utils";
import { stripe } from "@/server/stripe";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const code = url.searchParams.get("code") || "";
  const product = getDiyTemplate(code);

  if (!product) {
    return NextResponse.json({ error: "Invalid template code" }, { status: 400 });
  }

  const session = await stripe().checkout.sessions.create({
    mode: "payment",
    success_url: absoluteUrl(`/templates/success?session_id={CHECKOUT_SESSION_ID}`),
    cancel_url: absoluteUrl("/templates?checkout=canceled"),
    metadata: {
      kind: "DIY_TEMPLATE",
      templateCode: product.code,
    },
    line_items: [
      {
        quantity: 1,
        price_data: {
          currency: "usd",
          unit_amount: product.amountUsdCents,
          product_data: {
            name: product.name,
            description: `${product.formats}. Includes 100% 14-day automatic credit toward GoCNScout human supplier verification.`,
          },
        },
      },
    ],
  });

  return NextResponse.redirect(session.url || absoluteUrl("/templates"));
}
