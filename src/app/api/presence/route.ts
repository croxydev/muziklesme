import { NextResponse } from "next/server";
import { getSession } from "@/lib/session";
import { pgPool, logDatabaseError } from "@/lib/postgres";
import { cookies } from "next/headers";
export async function POST(request: Request) {
  if (
    request.headers.get("origin") !==
    new URL(process.env.APP_URL || request.url).origin
  )
    return new NextResponse(null, { status: 403 });
  try {
    const session = await getSession();
    const cookieStore = await cookies();
    const visitor = cookieStore.get("anonify_visitor")?.value;
    const visitorId = session?.id || visitor || crypto.randomUUID();
    await pgPool.query(
      "insert into rate_limits(session_id,window_started_at,request_count) values($1,now(),0) on conflict(session_id) do update set window_started_at=now()",
      [visitorId],
    );
    const response = new NextResponse(null, { status: 204 });
    if (!visitor && !session) {
      response.cookies.set("anonify_visitor", visitorId, {
        maxAge: 60 * 60 * 24 * 30,
        httpOnly: true,
        sameSite: "lax",
        secure: process.env.NODE_ENV === "production",
        path: "/",
      });
    }
    return response;
  } catch (error) {
    logDatabaseError("presence", error);
    return new NextResponse(null, { status: 503 });
  }
}
