import { NextResponse } from "next/server";

export async function GET() {
  const packageName =
    process.env.ANDROID_PACKAGE_NAME?.trim() || "com.kanakomo.beaute";
  const rawFingerprints =
    process.env.ANDROID_SHA256_FINGERPRINT?.trim() || "";

  const fingerprints = rawFingerprints
    .split(",")
    .map((fp) => fp.trim())
    .filter(Boolean);

  const payload =
    fingerprints.length > 0
      ? [
          {
            relation: ["delegate_permission/common.handle_all_urls"],
            target: {
              namespace: "android_app",
              package_name: packageName,
              sha256_cert_fingerprints: fingerprints,
            },
          },
        ]
      : [];

  return NextResponse.json(payload, {
    status: 200,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "public, max-age=300",
    },
  });
}
