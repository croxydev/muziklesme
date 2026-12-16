"use client";
import { useState } from "react";
import { FeatureModal } from "./feature-modal";
import { Music2, Heart, ArrowUpRight, Sparkles, Disc3 } from "lucide-react";
import type { useChat } from "@/lib/use-chat";
const tasks = [
  "Birbirinize gece yürüyüşü için bir şarkı önerin.",
  "Sevdiğin bir sanatçının az bilinen şarkısı hangisi?",
  "Bir yolculuğa yalnızca bir şarkı götürsen hangisi olurdu?",
];
const button =
  "rounded-lg border border-emerald-800 px-3 py-2 text-xs text-emerald-200 hover:bg-emerald-950 disabled:opacity-40";
export function ChatActivities({ chat }: { chat: ReturnType<typeof useChat> }) {
  const [modal, setModal] = useState<"song" | "meet" | null>(null);
  const [seenSongs, setSeenSongs] = useState(0);
  const [seenMeets, setSeenMeets] = useState(0);
  const [skip, setSkip] = useState(false),
    [song, setSong] = useState(""),
    [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  const songs = chat.activities.filter((e) => e.value.type === "song");
  const songBadge = songs.filter((e) => !e.mine).length;
  const meetBadge = chat.activities.filter(
    (e) => e.value.type === "meet" && !e.mine,
  ).length;
  const mine = [...songs].reverse().find((e) => e.mine),
    peer = [...songs].reverse().find((e) => !e.mine);
  const agreed = chat.activities.some((e) => e.mine && e.value.type === "meet"),
    both =
      agreed && chat.activities.some((e) => !e.mine && e.value.type === "meet");
  const task = tasks[parseInt(chat.roomId.slice(0, 2), 16) % tasks.length || 0];
  async function sendSong() {
    setError("");
    try {
      setBusy(true);
      await chat.activity({
        type: "song",
        song: song.trim().slice(0, 120),
      });
    } catch {
      setError("Bir şarkı adı yaz.");
    } finally {
      setBusy(false);
    }
  }
  function card(value: Record<string, unknown>, label: string) {
    return (
      <a
        href="#song"
        onClick={(event) => event.preventDefault()}
        className="song-swap-card"
      >
        <span className="song-swap-card-art">
          <Disc3 size={25} />
        </span>
        <span className="song-swap-card-copy">
          <small>{label}</small>
          <strong>{String(value.song).slice(0, 120)}</strong>
          <span>Şarkı önerisi</span>
        </span>
        <ArrowUpRight className="song-swap-card-arrow" size={16} />
      </a>
    );
  }
  return (
    <section className="activity-dock">
      {!skip && (
        <div className="activity-prompt">
          <Sparkles size={18} />
          <p>{task}</p>
          <button className={button + " mt-2"} onClick={() => setSkip(true)}>
            Görevi atla
          </button>
        </div>
      )}
      <div className="activity-actions">
        <button
          onClick={() => {
            setSeenSongs(songBadge);
            setModal("song");
          }}
        >
          <Music2 size={19} />
          <span>
            Bir şarkı bırak
            {songBadge > seenSongs && (
              <i className="activity-count-badge">{songBadge - seenSongs}</i>
            )}
            <small>
              {mine && peer
                ? "Kartlarınız açıldı"
                : mine
                  ? "Seçimin hazır"
                  : "İki şarkı, yeni bir hikâye"}
            </small>
          </span>
          <ArrowUpRight size={16} />
        </button>
        <button
          onClick={() => {
            setSeenMeets(meetBadge);
            setModal("meet");
          }}
        >
          <Heart size={19} />
          <span>
            Yeniden karşılaş
            {meetBadge > seenMeets && (
              <i className="activity-count-badge">{meetBadge - seenMeets}</i>
            )}
            <small>
              {both ? "Bağlantınız hazır" : "Bu sohbet burada bitmesin"}
            </small>
          </span>
          <ArrowUpRight size={16} />
        </button>
      </div>
      {modal === "song" && (
        <FeatureModal
          title="Sana bir şarkım var."
          onClose={() => setModal(null)}
        >
          <p className="my-2 text-xs text-emerald-300">
            İkiniz de seçim yapınca kartlar açılır. Seçim gönderildikten sonra
            değiştirilemez.
          </p>
          {mine && peer && (
            <div className="grid gap-2 sm:grid-cols-2">
              {card(mine.value, "Senin son önerin")}
              {card(peer.value, "Onun son önerisi")}
            </div>
          )}
          <div className="space-y-2">
            {mine && !peer && <p>Seçimin hazır. Karşı taraf bekleniyor…</p>}
            <div>
              <input
                aria-label="Şarkı ve sanatçı"
                placeholder="Şarkı adı"
                maxLength={120}
                value={song}
                onChange={(e) => setSong(e.target.value)}
                className="w-full rounded border border-emerald-900 bg-black/30 p-2"
              />
              <button
                className={button}
                disabled={busy || !song.trim()}
                onClick={() => void sendSong()}
              >
                Seçimim hazır
              </button>
            </div>
          </div>
          {error && <p role="alert">{error}</p>}
        </FeatureModal>
      )}
      {modal === "meet" && (
        <FeatureModal
          title="Bir daha, aynı yerde."
          onClose={() => setModal(null)}
        >
          <p className="my-2 text-xs">
            İkiniz de onaylarsanız aynı bağlantıyı kaydedip daha sonra birlikte
            açabilirsiniz. Eski mesajlar geri gelmez. Bağlantıyı bilen kişi
            katılabilir; başkalarıyla paylaşmayın.
          </p>
          {both ? (
            <a
              className="break-all text-xs underline"
              href={`/#meet=${chat.roomId}`}
              onClick={(e) => e.preventDefault()}
            >
              {typeof location !== "undefined" ? location.origin : ""}/#meet=
              {chat.roomId}
            </a>
          ) : (
            <button
              className={button}
              disabled={agreed}
              onClick={() => void chat.activity({ type: "meet" })}
            >
              {agreed
                ? "Karşı tarafın onayı bekleniyor…"
                : "Tekrar konuşmak istiyorum"}
            </button>
          )}
          {both && (
            <button
              className={button}
              onClick={() =>
                void navigator.clipboard
                  .writeText(`${location.origin}/#meet=${chat.roomId}`)
                  .catch(() => setError("Bağlantıyı elle kopyalayabilirsin."))
              }
            >
              Bağlantıyı kopyala
            </button>
          )}
        </FeatureModal>
      )}
    </section>
  );
}
