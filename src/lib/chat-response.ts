import { cleanArtists, GENRES } from "./music";
export type ChatResponse = {
  status: "waiting" | "matched" | "ended";
  room?: string;
  self?: string;
  peer?: {
    artist: string;
    pub: string;
    nickname?: string;
    favorites?: string[];
    chosenArtists?: import("./music").Artist[];
    genres?: string[];
  };
  messages?: unknown[];
  cursor?: number;
};

export function chatErrorMessage(error: unknown) {
  if (error instanceof Error && error.message.trim()) {
    if (error.name === "AbortError" || error.name === "TimeoutError")
      return "Sohbet sunucusu zamanında yanıt vermedi. Bağlantını kontrol edip tekrar dene.";
    if (error.name === "OperationError" || error.name === "DataError")
      return "Şifreli bağlantı kurulamadı. Sayfayı yenileyip yeniden eşleşmeyi dene.";
    return error.message;
  }
  return "Sohbet sırasında beklenmeyen bir hata oluştu. Tekrar dene.";
}

export async function readChatResponse(
  response: Response,
): Promise<ChatResponse> {
  let data;
  try {
    data = await response.json();
  } catch {
    throw new Error(
      `Sohbet sunucusu geçersiz yanıt verdi (HTTP ${response.status}). Biraz sonra tekrar dene.`,
    );
  }
  if (!response.ok || data?.error) {
    const message =
      typeof data?.error === "string" && data.error.trim()
        ? data.error
        : "Sohbet isteği başarısız oldu.";
    const code = typeof data?.code === "string" ? ` · ${data.code}` : "";
    const reference =
      typeof data?.requestId === "string" ? ` · Takip: ${data.requestId}` : "";
    throw new Error(`${message} (HTTP ${response.status}${code}${reference})`);
  }
  if (!data || !["waiting", "matched", "ended"].includes(data.status))
    throw new Error(
      "Sohbet sunucusu geçersiz bir durum döndürdü. Sayfayı yenile.",
    );
  if (data.status === "matched") {
    if (
      typeof data.room !== "string" ||
      !data.room ||
      typeof data.self !== "string" ||
      typeof data.peer?.pub !== "string" ||
      typeof data.peer?.artist !== "string"
    )
      throw new Error("Eşleşme bilgileri eksik geldi. Lütfen yeniden eşleş.");
    data.peer.favorites = Array.isArray(data.peer.favorites)
      ? data.peer.favorites.filter((v: unknown) => typeof v === "string")
      : [];
    data.peer.nickname =
      typeof data.peer.nickname === "string"
        ? data.peer.nickname
        : "Bir yabancı";
    data.peer.chosenArtists = cleanArtists(data.peer.chosenArtists);
    data.peer.genres = Array.isArray(data.peer.genres)
      ? data.peer.genres.filter(
          (v: unknown) => typeof v === "string" && GENRES.includes(v),
        )
      : [];
    // Redis cjson represents an empty Lua table as {}, not [].
    if (!Array.isArray(data.messages)) {
      if (
        data.messages &&
        typeof data.messages === "object" &&
        Object.keys(data.messages).length === 0
      )
        data.messages = [];
      else
        throw new Error("Sohbet mesajları okunamadı. Sunucu yanıtı geçersiz.");
    }
  }
  return data;
}
