"use client";
import { useRef, useState } from "react";
import { toBlob } from "html-to-image";
import type { Preferences } from "@/lib/use-chat";
import { NICKNAMES } from "@/lib/nicknames";
import { FeatureModal } from "./feature-modal";
import { Share2, ArrowUpRight, AudioLines } from "lucide-react";
export function ShareCard({
  preferences,
}: {
  preferences: Preferences | null;
}) {
  const [open, setOpen] = useState(false);
  const preview = useRef<HTMLDivElement>(null);
  const [exporting, setExporting] = useState(false);
  const [nickname, setNickname] = useState<string>(NICKNAMES[0]),
    [mood, setMood] = useState("Gececi"),
    [error, setError] = useState("");
  async function download() {
    if (exporting || !preview.current) return;
    setExporting(true);
    setError("");
    try {
      await document.fonts.ready;
      const blob = await toBlob(preview.current, { pixelRatio: 3, preferredFontFormat: "woff2" });
      if (!blob) throw new Error("Kart oluşturulamadı");
      const file = new File([blob], "muziklesme-kartim.png", {
        type: "image/png",
      });
      if (navigator.canShare?.({ files: [file] })) {
        await navigator.share({
          files: [file],
          title: "Müzik kartım",
          url: location.origin,
        });
      } else {
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = file.name;
        a.click();
        setTimeout(() => URL.revokeObjectURL(url), 10000);
      }
    } catch (e) {
      if (!(e instanceof DOMException && e.name === "AbortError"))
        setError("Kart oluşturulamadı. Tekrar dene.");
    } finally {
      setExporting(false);
    }
  }
  return (
    <>
      <button className="share-launch" onClick={() => setOpen(true)}>
        <Share2 size={16} /> Müzik zevkini bir karta sığdır{" "}
        <ArrowUpRight size={16} />
      </button>
      {open && (
        <FeatureModal title="Senin frekansın." onClose={() => setOpen(false)}>
          <div ref={preview} className="music-card-preview">
            <span>müzikleşme.</span>
            <AudioLines size={40} />
            <strong>{nickname}</strong>
            <small>{mood}</small>
            <p>
              {preferences?.chosenArtists?.map((a) => a.name).join(" · ") ||
                "Kendi ritminde."}
            </p>
            <footer>
              {preferences?.genres?.join(" · ") ||
                "Bir şarkı bırak. Bir yabancıyla tanış."}
            </footer>
          </div>
          <p className="my-3 text-xs">
            Yalnızca aşağıdaki takma adın, ruh hâlin ve kendi sanatçı/tür
            seçimlerin paylaşılır.
          </p>
          <div className="flex flex-wrap gap-3">
            <select
              aria-label="Kart takma adı"
              className="rounded bg-emerald-950 p-2"
              value={nickname}
              onChange={(e) => setNickname(e.target.value)}
            >
              {NICKNAMES.map((n) => (
                <option key={n}>{n}</option>
              ))}
            </select>
            <select
              aria-label="Kart ruh hali"
              className="rounded bg-emerald-950 p-2"
              value={mood}
              onChange={(e) => setMood(e.target.value)}
            >
              {["Gececi", "Yol arkadaşı", "Müzik kaşifi", "Kafa dağıtan"].map(
                (m) => (
                  <option key={m}>{m}</option>
                ),
              )}
            </select>
            <button
              className="rounded border border-emerald-700 px-4 py-2"
              onClick={() => void download()}
              disabled={exporting}
            >
              {exporting ? "Kart hazırlanıyor…" : "Kartı paylaş / indir"}
            </button>
          </div>
          <p className="mt-3 text-xs">
            {preferences?.chosenArtists?.map((a) => a.name).join(" · ") ||
              "Sanatçı seçilmedi"}
            <br />
            {preferences?.genres?.join(" · ")}
          </p>
          {error && <p role="alert">{error}</p>}
        </FeatureModal>
      )}
    </>
  );
}
