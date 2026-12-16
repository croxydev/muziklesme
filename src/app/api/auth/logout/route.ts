import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { getSession } from "@/lib/session";
import { postgresChat } from "@/lib/postgres-chat";
export async function POST(request: Request) {
  if (
    request.headers.get("origin") !==
    new URL(process.env.APP_URL || request.url).origin
  )
    return new NextResponse(null, { status: 403 });
  const session = await getSession();
  if (session && process.env.DATABASE_URL) {
    try {
      await postgresChat(session.id, "end", {});
    } catch {
      /* TTL cleans up unavailable sessions. */
    }
  }
  (await cookies()).delete("anonify_session");
  return NextResponse.json({ ok: true });
}
