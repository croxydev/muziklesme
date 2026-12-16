import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { getSession, saveSession } from "@/lib/session";
export async function POST(request: Request) {
  if (
    request.headers.get("origin") !==
    new URL(process.env.APP_URL || request.url).origin
  )
    return NextResponse.json({ error: "Geçersiz kaynak." }, { status: 403 });
  try {
    if (!(await getSession()))
      await saveSession({ id: crypto.randomUUID(), kind: "anonymous" });
    (await cookies()).delete("anonify_oauth");
    return NextResponse.json(
      { connected: true },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch {
    return NextResponse.json(
      {
        connected: false,
        error:
          "Anonim oturum oluşturulamadı. SESSION_SECRET yapılandırmasını kontrol et.",
      },
      { status: 503 },
    );
  }
}
