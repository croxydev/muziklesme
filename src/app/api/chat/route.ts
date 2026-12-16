import { NICKNAMES } from "@/lib/nicknames";
import { NextResponse } from "next/server";
import { getSession } from "@/lib/session";
import { cleanArtists, GENRES } from "@/lib/music";
import { postgresChat } from "@/lib/postgres-chat";
export async function POST(request: Request) {
  const requestId = crypto.randomUUID();
  let stage = "request";
  let action = "unknown";
  if (
    request.headers.get("origin") !==
    new URL(process.env.APP_URL || request.url).origin
  )
    return NextResponse.json({ error: "Geçersiz kaynak." }, { status: 403 });
  if (!process.env.DATABASE_URL)
    return NextResponse.json(
      { error: "Sohbet için Upstash Redis ortam değişkenlerini ekle." },
      { status: 503 },
    );
  const session = await getSession();
  if (!session)
    return NextResponse.json(
      { error: "Anonim oturumun sona erdi. Sayfayı yenile." },
      { status: 401 },
    );
  try {
    const raw = await request.text();
    if (raw.length > 16000)
      return NextResponse.json({ error: "İstek çok büyük." }, { status: 413 });
    const body = JSON.parse(raw);
    if (!["join", "poll", "send", "end"].includes(body.action))
      throw new Error("Geçersiz işlem.");
    action = body.action;
    
    let payload: Record<string, unknown> = {
      cursor:
        Number.isSafeInteger(body.cursor) && body.cursor >= 0 ? body.cursor : 0,
    };
    if (body.action === "join") {
      stage = "preferences";
      if (
        !["male", "female"].includes(body.gender) ||
        !["male", "female", "all"].includes(body.seeking) ||
        typeof body.same !== "boolean"
      )
        throw new Error("Tercihlerini kontrol et.");
      stage = "public-key";
      if (
        typeof body.pub !== "string" ||
        !/^[A-Za-z0-9+/]{87}=$/.test(body.pub)
      )
        throw new Error("Geçersiz şifreleme anahtarı.");
      try {
        await crypto.subtle.importKey(
          "raw",
          Buffer.from(body.pub, "base64"),
          { name: "ECDH", namedCurve: "P-256" },
          false,
          [],
        );
      } catch {
        throw new Error("Geçersiz şifreleme anahtarı.");
      }
      const chosenArtists = cleanArtists(body.chosenArtists);
      const genres = Array.isArray(body.genres)
        ? body.genres
            .filter((v: unknown) => typeof v === "string" && GENRES.includes(v))
            .slice(0, 8)
        : [];
      const history = chosenArtists.map((a) => a.id);
      if (body.same && !history.length && !genres.length)
        throw new Error("Sanatçı veya müzik türü seç.");
      payload = {
        rendezvous:
          typeof body.rendezvous === "string" &&
          /^[a-f0-9-]{36}$/.test(body.rendezvous)
            ? body.rendezvous
            : "",
        gender: body.gender,
        seeking: body.seeking,
        same: body.same,
        pub: body.pub,
        artist:
          chosenArtists.map((a) => a.name).join(", ") || genres.join(", "),
        artists: history,
        history,
        genres,
        chosenArtists,
        favorites: chosenArtists.map((a) => a.name),
        nickname: NICKNAMES[Math.floor(Math.random() * NICKNAMES.length)],
        room: crypto.randomUUID(),
      };
    }
    if (body.action === "send") {
      stage = "encrypted-message";
      if (
        typeof body.iv !== "string" ||
        !/^[A-Za-z0-9+/]{16}$/.test(body.iv) ||
        typeof body.data !== "string" ||
        body.data.length > 12000 ||
        !/^[A-Za-z0-9+/]+=*$/.test(body.data)
      )
        throw new Error("Geçersiz şifreli mesaj.");
      payload = {
        ...payload,
        iv: body.iv,
        data: body.data,
        throttle: body.throttle === "message" ? "message" : "",
      };
    }
    stage = "postgres-match";
    const result = await postgresChat(
      session.id,
      body.action,
      payload,
      payload.cursor as number,
    );
    return NextResponse.json(
      typeof result === "string" ? JSON.parse(result) : result,
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (error) {
    let detail = error instanceof Error ? error.message : String(error);
    for (const key of [
      "UPSTASH_REDIS_REST_URL",
      "UPSTASH_REDIS_REST_TOKEN",
      "SESSION_SECRET",
    ])
      if (process.env[key])
        detail = detail.replaceAll(process.env[key]!, "[redacted]");
    console.error("Chat request failed:", {
      requestId,
      action,
      stage,
      name: error instanceof Error ? error.name : "Error",
      message: detail,
    });
    const message = stage.startsWith("postgres-")
      ? "Sohbet servisine ulaşılamadı. Biraz sonra tekrar dene."
      : detail || "Sohbet bağlantısı kurulamadı.";
    return NextResponse.json(
      {
        error: message,
        code: stage.toUpperCase().replaceAll("-", "_"),
        requestId,
      },
      {
        status: stage.startsWith("postgres-") ? 503 : 400,
      },
    );
  }
}
