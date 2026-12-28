import { NextResponse } from "next/server";

const DEFAULT_PACKAGE_NAME = "com.luxebeaute_kanakomo.twa";
const DEFAULT_FINGERPRINTS = [
  "06:D5:10:07:A9:B8:48:22:BC:6A:39:B2:09:16:A3:20:58:F2:3A:00:E7:D2:5A:C1:33:83:78:DA:96:AC:4B:F0",
  "A6:17:91:21:A6:91:1D:75:B8:9E:12:94:9E:60:39:7A:24:71:2D:E1:FA:40:DE:13:81:3C:9B:D9:01:B8:69:71",
];

export async function GET() {
  const packageName =
    process.env.ANDROID_PACKAGE_NAME?.trim() || DEFAULT_PACKAGE_NAME;
  const extraFingerprints = (process.env.ANDROID_SHA256_FINGERPRINT || "")
    .split(",")
    .map((fp) => fp.trim())
    .filter(Boolean);

  const fingerprints = Array.from(
    new Set([...DEFAULT_FINGERPRINTS, ...extraFingerprints])
  );

  const payload = [
    {
      relation: ["delegate_permission/common.handle_all_urls"],
      target: {
        namespace: "android_app",
        package_name: packageName,
        sha256_cert_fingerprints: fingerprints,
      },
    },
  ];

  return NextResponse.json(payload, {
    status: 200,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "public, max-age=300",
    },
  });
}
