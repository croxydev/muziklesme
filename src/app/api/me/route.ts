import { NextResponse } from "next/server";
import { getSession } from "@/lib/session";
export async function GET() {
  return NextResponse.json(
    { connected: Boolean(await getSession()) },
    { headers: { "Cache-Control": "no-store" } },
  );
}
