import { NextResponse } from "next/server";

export function GET() {
  return NextResponse.json({
    ok: true,
    app: process.env.NEXT_PUBLIC_APP_NAME || "ArogyaVoice",
    demoMode: process.env.NEXT_PUBLIC_DEMO_MODE !== "false"
  });
}
