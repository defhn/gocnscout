import fs from "node:fs";
import path from "node:path";
import { NextResponse } from "next/server";
import { getDiyTemplate } from "@/config/templates";
import { stripe } from "@/server/stripe";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const sessionId = url.searchParams.get("session_id") || "";

  if (!sessionId.startsWith("cs_")) {
    return NextResponse.json({ error: "Missing or invalid checkout session" }, { status: 400 });
  }

  let session;
  try {
    session = await stripe().checkout.sessions.retrieve(sessionId);
  } catch {
    return NextResponse.json({ error: "Checkout session could not be verified" }, { status: 404 });
  }

  if (session.payment_status !== "paid" || session.metadata?.kind !== "DIY_TEMPLATE") {
    return NextResponse.json({ error: "Payment not completed for this download" }, { status: 403 });
  }

  const product = getDiyTemplate(session.metadata?.templateCode || "");
  if (!product) {
    return NextResponse.json({ error: "Template deliverable not found" }, { status: 404 });
  }

  const filePath = path.resolve(process.cwd(), "private", "templates", product.zipFileName);
  if (!fs.existsSync(filePath)) {
    return NextResponse.json({ error: "Deliverable archive missing on server" }, { status: 500 });
  }

  const fileBuffer = fs.readFileSync(filePath);
  return new NextResponse(fileBuffer, {
    status: 200,
    headers: {
      "Content-Type": "application/zip",
      "Content-Disposition": `attachment; filename="${product.zipFileName}"`,
      "Content-Length": String(fileBuffer.byteLength),
      "Cache-Control": "private, no-store",
    },
  });
}
