"use client";
import { useEffect, useState } from "react";
export function LiveStats({
  active,
  ready,
  compact = false,
  className = "",
}: {
  active: boolean;
  ready: boolean;
  compact?: boolean;
  className?: string;
}) {
  const [stats, setStats] = useState<{ online: number; waiting: number; chats: number } | null>(
      null,
    ),
    [failed, setFailed] = useState(false);
  useEffect(() => {
    let disposed = false,
      pending = false;
    const controller = new AbortController();
    async function refresh() {
      if (document.hidden || pending) return;
      pending = true;
      try {
        if (ready && !active)
          await fetch("/api/presence", {
            method: "POST",
            signal: AbortSignal.any([
              controller.signal,
              AbortSignal.timeout(12000),
            ]),
          });
        const response = await fetch("/api/stats", {
          signal: controller.signal,
        });
        if (!response.ok) throw new Error();
        const data = await response.json();
        if (typeof data.online !== "number" || typeof data.waiting !== "number" || typeof data.chats !== "number")
          throw new Error();
        if (!disposed) {
          setStats(data);
          setFailed(false);
        }
      } catch {
        if (!disposed) setFailed(true);
      } finally {
        pending = false;
      }
    }
    void refresh();
    // Sayaçlar kullanıcıya canlı hissettirmeli; istekler tekilleştirildiği
    // (pending koruması) için aynı anda yalnızca bir sorgu çalışır.
    const timer = setInterval(refresh, 1000);
    document.addEventListener("visibilitychange", refresh);
    return () => {
      disposed = true;
      controller.abort();
      clearInterval(timer);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, [active, ready]);
  return (
    <aside
      className={`${compact ? "inline-flex items-center gap-x-3 text-[10px] text-[#8fa396]" : "mx-auto flex max-w-3xl flex-wrap items-center gap-x-5 gap-y-1 rounded-lg border border-[#263a2c] bg-[#101711] px-4 py-3 text-[11px] text-[#a8c8b0]"} ${className}`}
      aria-label="Canlı site durumu"
    >
      <span className="inline-flex items-center gap-2">
        <i className="h-2 w-2 rounded-full bg-[#1ed760] shadow-[0_0_0_4px_#1ed76022]" />
        {failed ? "—" : (stats?.online ?? "…")}{" "}
        <strong className="font-medium">çevrimiçi</strong>
      </span>
      <span className="inline-flex items-center gap-2">
        <i className="h-2 w-2 rounded-full bg-[#c4d71e] shadow-[0_0_0_4px_#c4d71e22]" />
        {failed ? "—" : (stats?.waiting ?? "…")} {" "}
        <strong className="font-medium">eşleşme arıyor</strong>
      </span>
      <span className="inline-flex items-center gap-2">
        <i className="h-2 w-2 rounded-full bg-[#d7341e] shadow-[0_0_0_4px_#d7341e22]" />
        {failed ? "—" : (stats?.chats ?? "…")} {" "}
        <strong className="font-medium">sohbet</strong>
      </span>
      {!compact && <small className="basis-full text-[9px] text-[#66816e]">
        {failed
          ? "Sayaçlara şu an ulaşılamıyor"
          : "Canlı · son 45 sn’de bağlantı veren oturumlar"}
      </small>}
    </aside>
  );
}
