import { NextResponse } from "next/server";
import { pgPool, logDatabaseError } from "@/lib/postgres";
async function counts() {
  const result = await pgPool.query(
    "select (select count(*) from rate_limits where window_started_at > now()-interval '45 seconds') as online, (select count(*) from waiting_users where heartbeat_at > now()-interval '45 seconds') as waiting, (select count(*) from chat_rooms where expires_at > now()) as chats",
  );
  return {
    online: Number(result.rows[0]?.online || 0),
    waiting: Number(result.rows[0]?.waiting || 0),
    chats: Number(result.rows[0]?.chats || 0),
  };
}
export async function GET() {
  try {
    return NextResponse.json(await counts(), {
      headers: { "Cache-Control": "no-store, max-age=0" },
    });
  } catch (error) {
    logDatabaseError("stats", error);
    return NextResponse.json(
      { error: "Sayaçlara ulaşılamıyor." },
      { status: 503, headers: { "Cache-Control": "no-store" } },
    );
  }
}
