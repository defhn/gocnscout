import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { getR2PublicBaseUrl } from "@/lib/env";
import { clientIp, rateLimit } from "@/lib/rate-limit";
import { findListingOrderByAccess } from "@/server/listings/repository";
import { uploadPrivateFile } from "@/server/storage";

const ALLOWED_IMAGE_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);
const ALLOWED_LICENSE_TYPES = new Set(["image/jpeg", "image/png", "image/webp", "application/pdf"]);

export async function POST(request: Request) {
  try {
    const ip = clientIp(request);
    const limit = rateLimit(`listing-upload:${ip}`, 30, 1000 * 60 * 15);
    if (!limit.ok) {
      return NextResponse.json({ error: "Too many upload requests. Please wait a few minutes." }, { status: 429 });
    }

    const form = await request.formData();
    const sessionId = typeof form.get("sessionId") === "string" ? String(form.get("sessionId")) : null;
    const manageToken = typeof form.get("manageToken") === "string" ? String(form.get("manageToken")) : null;
    const kind = typeof form.get("kind") === "string" ? String(form.get("kind")) : "factory";
    const file = form.get("file");

    const order = await findListingOrderByAccess({ sessionId, manageToken });
    if (!order || !order.paidAt) {
      return NextResponse.json({ error: "Valid paid listing order is required to upload files." }, { status: 403 });
    }

    if (!(file instanceof File)) {
      return NextResponse.json({ error: "No file uploaded." }, { status: 400 });
    }

    const isPrivateDoc = kind === "license" || kind === "certificate";
    const allowedTypes = isPrivateDoc ? ALLOWED_LICENSE_TYPES : ALLOWED_IMAGE_TYPES;
    if (!allowedTypes.has(file.type)) {
      return NextResponse.json(
        { error: isPrivateDoc ? "Verification documents must be JPG, PNG, WebP, or PDF." : "Images must be JPG, PNG, or WebP." },
        { status: 400 },
      );
    }

    const maxBytes = isPrivateDoc ? 8 * 1024 * 1024 : 5 * 1024 * 1024;
    if (file.size > maxBytes) {
      return NextResponse.json(
        { error: `File size exceeds ${isPrivateDoc ? "8MB" : "5MB"} limit.` },
        { status: 400 },
      );
    }

    if (!isPrivateDoc && order.tier !== "VERIFIED_PROFILE") {
      return NextResponse.json(
        { error: "Logo, factory photos, and product images are available on Verified Manufacturer Profile." },
        { status: 403 },
      );
    }

    const extension = file.name.split(".").pop()?.toLowerCase().replace(/[^a-z0-9]/g, "") || "bin";
    const safePrefix = isPrivateDoc ? `listings/private/${order.id}/${kind}` : `listings/public/${order.id}/${kind}`;
    const key = `${safePrefix}/${randomUUID()}.${extension}`;

    await uploadPrivateFile(key, Buffer.from(await file.arrayBuffer()), file.type);

    if (isPrivateDoc) {
      return NextResponse.json({ key, fileName: file.name, kind, privateOnly: true }, { status: 201 });
    }

    const publicBaseUrl = getR2PublicBaseUrl();
    if (!publicBaseUrl) {
      return NextResponse.json({ error: "Image CDN base URL is not configured." }, { status: 503 });
    }

    return NextResponse.json(
      {
        key,
        url: `${publicBaseUrl.replace(/\/$/, "")}/${key}`,
      },
      { status: 201 },
    );
  } catch (error) {
    console.error("[listings/onboarding/upload] failed:", error);
    return NextResponse.json({ error: "File upload failed." }, { status: 500 });
  }
}
