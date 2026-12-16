"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import {
  clearSavedPreferences,
  hasConsentChoice,
  preferenceConsent,
  saveConsent,
} from "@/lib/consent";
import { Cookie, ShieldCheck } from "lucide-react";
export function CookieConsent() {
  const [open, setOpen] = useState(false),
    [allowed, setAllowed] = useState(false),
    [error, setError] = useState("");
  useEffect(() => {
    const refresh = () => {
      setAllowed(preferenceConsent());
      setOpen(!hasConsentChoice());
      if (!preferenceConsent()) clearSavedPreferences();
    };
    const show = () => {
      setAllowed(preferenceConsent());
      setOpen(true);
    };
    queueMicrotask(refresh);
    window.addEventListener("anonify-cookie-settings", show);
    return () => window.removeEventListener("anonify-cookie-settings", show);
  }, []);
  function choose(value: boolean) {
    saveConsent(value);
    if (!hasConsentChoice()) {
      setError("Tarayıcın çerezleri engelliyor; tercihin kaydedilemedi.");
      return;
    }
    setOpen(false);
  }
  return (
    <>
      <nav
        className="mx-auto flex max-w-6xl flex-wrap items-center justify-center gap-x-4 gap-y-2 px-5 py-5 text-[10px] text-[#819c8a]"
        aria-label="Bilgilendirme sayfaları"
      >
        <Link href="/legal/privacy">Gizlilik ve KVKK</Link>
        <Link href="/legal/cookies">Çerez politikası</Link>
        <Link href="/legal/terms">Kullanım koşulları</Link>
        <Link href="/legal/community">Topluluk kuralları</Link>
        <button
          onClick={() => {
            setAllowed(preferenceConsent());
            setOpen(true);
          }}
        >
          Çerez tercihleri
        </button>
      </nav>
      {open && (
        <section
          className="fixed inset-x-4 bottom-4 z-50 mx-auto max-w-xl overflow-hidden rounded-2xl border border-[#355c40] bg-[radial-gradient(circle_at_top_right,#1c482b,#101912_58%)] p-5 text-sm text-[#c5d9ca] shadow-[0_20px_80px_#000b] sm:inset-x-auto sm:right-6 sm:w-[min(470px,calc(100%-2rem))]"
          role="dialog"
          aria-modal="false"
          aria-labelledby="cookie-title"
        >
          <div className="mb-4 flex items-start gap-3">
            <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl border border-[#39734b] bg-[#1ed76018] text-[#1ed760]">
              <Cookie size={21} />
            </span>
            <div>
              <p className="mb-1 text-[9px] font-semibold uppercase tracking-[0.2em] text-[#73ad80]">
                Müzikleşme · gizlilik
              </p>
              <h2
                id="cookie-title"
                className="text-xl font-bold tracking-tight text-[#e5f4e8]"
              >
                Çerezler senin kontrolünde.
              </h2>
            </div>
          </div>
          <p className="mb-4 leading-7 text-[#9db8a3]">
            Oturum ve güvenlik çerezleri hizmet için gereklidir. İzin verirsen
            tanışma ve müzik tercihlerini sonraki ziyaretlerin için hatırlarız.
            Reklam veya analitik çerezi kullanmıyoruz.
          </p>
          <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-[#2d4b35] bg-[#09130d80] p-3 text-xs leading-5 text-[#b7d1bd]">
            <input
              className="mt-1 accent-[#1ed760]"
              type="checkbox"
              checked={allowed}
              onChange={(e) => setAllowed(e.target.checked)}
            />{" "}
            Tercihlerimi bu tarayıcıda hatırla (isteğe bağlı)
          </label>
          <p className="mt-3 text-[11px] text-[#779982]">
            <Link href="/legal/cookies">Çerez politikası</Link> ·{" "}
            <Link href="/legal/privacy">Kişisel veri bilgilendirmesi</Link>
          </p>
          <div className="mt-5 flex flex-wrap justify-end gap-2">
            <button
              className="rounded-lg border border-[#34533d] px-3 py-2 text-xs text-[#9fbea7] transition hover:bg-[#ffffff08]"
              onClick={() => choose(false)}
            >
              Yalnızca zorunlu
            </button>
            <button
              className="rounded-lg border border-[#357748] bg-[#1ed760] px-3 py-2 text-xs font-bold text-[#082411] transition hover:bg-[#42e878]"
              onClick={() => choose(allowed)}
            >
              Seçimi kaydet
            </button>
            <button
              className="rounded-lg border border-[#34533d] px-3 py-2 text-xs text-[#b8d9c0] transition hover:bg-[#ffffff08]"
              onClick={() => choose(true)}
            >
              <ShieldCheck className="mr-1 inline" size={14} />
              Kabul et
            </button>
          </div>
          {error && <p role="alert">{error}</p>}
        </section>
      )}
    </>
  );
}
