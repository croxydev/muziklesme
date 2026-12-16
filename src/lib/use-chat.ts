"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { pollDelay } from "./polling";
import { chatErrorMessage, readChatResponse } from "./chat-response";
import {
  createIdentity,
  sharedKey,
  encrypt,
  decrypt,
  fingerprint,
} from "./crypto";
export type Preferences = {
  chosenArtists?: import("./music").Artist[];
  genres?: string[];
  gender: "male" | "female";
  seeking: "male" | "female" | "all";
};
export type Message = {
  id: string;
  text: string;
  quote?: string;
  mine: boolean;
  reactions: Record<string, string>;
};
export function useChat() {
  const [activities, setActivities] = useState<
    { mine: boolean; value: Record<string, unknown> }[]
  >([]);
  const [roomId, setRoomId] = useState("");
  const [status, setStatus] = useState<"idle" | "waiting" | "matched">("idle");
  const [messages, setMessages] = useState<Message[]>([]);
  const [artist, setArtist] = useState("");
  const [profile, setProfile] = useState<{
    nickname?: string;
    favorites?: string[];
    chosenArtists?: import("./music").Artist[];
    genres?: string[];
  }>({});
  const [code, setCode] = useState("");
  const [error, setError] = useState("");
  const [peerTyping, setPeerTyping] = useState(false);
  const context = useRef<{
    identity?: Awaited<ReturnType<typeof createIdentity>>;
    key?: CryptoKey;
    room?: string;
    cursor: number;
    generation: number;
  }>({ cursor: 0, generation: 0 });
  const chain = useRef<Promise<void>>(Promise.resolve());
  const clear = useCallback(() => {
    context.current = { cursor: 0, generation: context.current.generation + 1 };
    setMessages([]);
    setActivities([]);
    setRoomId("");
    setCode("");
    setArtist("");
    setProfile({});
    setStatus("idle");
    setPeerTyping(false);
  }, []);
  const perform = useCallback(
    (action: string, payload: Record<string, unknown> = {}) => {
      const generation = context.current.generation;
      const work = chain.current
        .catch(() => {})
        .then(async () => {
          if (generation !== context.current.generation && action !== "end")
            return;
          let outgoing = payload;
          if (action === "send") {
            const { key, room } = context.current;
            if (!key || !room) return;
            outgoing = await encrypt(key, payload, room);
            if (payload.kind === "message") outgoing.throttle = "message";
            if (generation !== context.current.generation) return;
          }
          const response = await fetch("/api/chat", {
            method: "POST",
            signal: AbortSignal.timeout(15000),
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              action,
              ...outgoing,
              cursor: context.current.cursor,
            }),
          });
          if (generation !== context.current.generation && action !== "end")
            return;
          const data = await readChatResponse(response);
          if (generation !== context.current.generation) return;
          if (data.status === "ended") {
            clear();
            if (action !== "end")
              setError("Sohbet sona erdi. Mesajlar temizlendi.");
            return;
          }
          if (data.status === "waiting") {
            setStatus("waiting");
            return;
          }
          if (data.status === "matched" && data.room && data.peer) {
            const ctx = context.current;
            if (!ctx.identity)
              throw new Error(
                "Şifreleme oturumu kayboldu. Sohbeti yeniden başlat.",
              );
            if (!ctx.key) {
              ctx.key = await sharedKey(
                ctx.identity.privateKey,
                data.peer.pub,
                data.room,
              );
              ctx.room = data.room;
              const verification = await fingerprint(
                ctx.identity.pub,
                data.peer.pub,
                data.room,
              );
              if (generation !== context.current.generation) return;
              setCode(verification);
            }
            setArtist(data.peer.artist);
            setProfile(data.peer);
            setStatus("matched");
            setRoomId(data.room);
            for (const raw of Array.isArray(data.messages)
              ? data.messages
              : []) {
              let event;
              let sender: string;
              try {
                const envelope =
                  typeof raw === "string" ? JSON.parse(raw) : raw;
                if (
                  !envelope ||
                  typeof envelope !== "object" ||
                  !("sender" in envelope) ||
                  typeof envelope.sender !== "string" ||
                  !("iv" in envelope) ||
                  typeof envelope.iv !== "string" ||
                  !("data" in envelope) ||
                  typeof envelope.data !== "string"
                )
                  throw new Error("Invalid message envelope");
                sender = envelope.sender;
                event = await decrypt(ctx.key, envelope, data.room);
              } catch {
                if (generation !== context.current.generation) return;
                setError(
                  "Bir mesajın şifreleme doğrulaması başarısız oldu; mesaj gösterilmedi.",
                );
                continue;
              }
              if (generation !== context.current.generation) return;
              if (!event || typeof event !== "object") continue;
              if (event.kind === "activity")
                setActivities((previous) => [
                  ...previous,
                  { mine: sender === data.self, value: event },
                ]);
              if (event.kind === "typing" && sender !== data.self)
                setPeerTyping(Boolean(event.value));
              if (
                event.kind === "message" &&
                typeof event.id === "string" &&
                typeof event.text === "string" &&
                event.text.length <= 2000
              )
                setMessages((previous) =>
                  previous.some((m) => m.id === event.id)
                    ? previous
                    : [
                        ...previous,
                        {
                          id: event.id,
                          text: event.text,
                          quote:
                            typeof event.quote === "string"
                              ? event.quote
                              : undefined,
                          mine: sender === data.self,
                          reactions: {},
                        },
                      ],
                );
              if (
                event.kind === "reaction" &&
                ["💚", "😂", "🔥", "✨", "🎵", "👀"].includes(event.emoji)
              )
                setMessages((previous) =>
                  previous.map((m) =>
                    m.id === event.target
                      ? {
                          ...m,
                          reactions: {
                            ...m.reactions,
                            [sender]: event.emoji,
                          },
                        }
                      : m,
                  ),
                );
            }
            ctx.cursor = data.cursor || 0;
          }
        });
      chain.current = work;
      return work;
    },
    [clear],
  );
  useEffect(() => {
    if (status === "idle") return;
    let stopped = false,
      pending = false,
      quiet = 0,
      failures = 0;
    let timer: ReturnType<typeof setTimeout>;
    const schedule = () => {
      timer = setTimeout(
        poll,
        pollDelay(status, document.hidden, quiet, failures),
      );
    };
    async function poll() {
      if (stopped || pending) return;
      pending = true;
      const before = context.current.cursor;
      try {
        await perform("poll");
        quiet = context.current.cursor === before ? quiet + 1 : 0;
        failures = 0;
      } catch (e) {
        failures++;
        setError(chatErrorMessage(e));
      } finally {
        pending = false;
        if (!stopped) schedule();
      }
    }
    const visible = () => {
      if (!document.hidden && !pending) {
        clearTimeout(timer);
        void poll();
      }
    };
    schedule();
    document.addEventListener("visibilitychange", visible);
    return () => {
      stopped = true;
      clearTimeout(timer);
      document.removeEventListener("visibilitychange", visible);
    };
  }, [status, perform]);
  useEffect(() => {
    const leave = () => {
      if (context.current.identity)
        navigator.sendBeacon("/api/chat", JSON.stringify({ action: "end" }));
    };
    window.addEventListener("pagehide", leave);
    return () => window.removeEventListener("pagehide", leave);
  }, []);

  async function start(preferences: Preferences, same: boolean) {
    setError("");
    clear();
    setStatus("waiting");
    const generation = context.current.generation;
    try {
      const identity = await createIdentity();
      if (generation !== context.current.generation) return;
      context.current.identity = identity;
      await perform("join", {
        rendezvous:
          new URLSearchParams(location.hash.slice(1)).get("meet") || "",
        ...preferences,
        same,
        pub: context.current.identity.pub,
      });
    } catch (e) {
      if (generation !== context.current.generation) return;
      setError(chatErrorMessage(e));
      clear();
    }
  }
  async function end() {
    setError("");
    if (!context.current.identity) {
      clear();
      return;
    }
    const pending = perform("end");
    clear();
    try {
      await pending;
    } catch {
      setError(
        "Bağlantı kesildi. Sunucudaki şifreli mesajlar en geç 120 saniyede silinecek.",
      );
    }
  }
  async function send(text: string, quote?: string) {
    const id = crypto.randomUUID();
    // Mesajı ağ yanıtını beklemeden göster; sunucu yine şifreli zarfı doğrular.
    setMessages((previous) => [
      ...previous,
      { id, text, quote: quote || undefined, mine: true, reactions: {} },
    ]);
    try {
      await perform("send", {
        kind: "message",
        id,
        text,
        quote,
      });
      return true;
    } catch (e) {
      setMessages((previous) => previous.filter((message) => message.id !== id));
      setError(chatErrorMessage(e));
      return false;
    }
  }
  async function typing(value: boolean) {
    if (context.current.key) await perform("send", { kind: "typing", value });
  }
  async function react(target: string, emoji: string) {
    try {
      await perform("send", { kind: "reaction", target, emoji });
    } catch (e) {
      setError(chatErrorMessage(e));
    }
  }
  return {
    activities,
    roomId,
    activity: async (value: Record<string, unknown>) => {
      try {
        await perform("send", { ...value, kind: "activity" });
        return true;
      } catch (e) {
        setError(chatErrorMessage(e));
        return false;
      }
    },
    status,
    messages,
    artist,
    profile,
    code,
    error,
    setError,
    start,
    end,
    send,
    react,
    peerTyping,
    typing,
  };
}
