"use client";
import Link from "next/link";
import { ChatActivities } from "@/components/chat-activities";
import { ShareCard } from "@/components/share-card";
import { MusicQuiz } from "@/components/music-quiz";
import { ArtistCredit } from "@/components/artist-credit";
import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import {
  ArrowDown,
  ArrowRight,
  AudioLines,
  Check,
  ChevronRight,
  Fingerprint,
  Headphones,
  Heart,
  LockKeyhole,
  LogOut,
  MessageCircle,
  Music2,
  Radio,
  Reply,
  Send,
  Settings2,
  ShieldCheck,
  Shuffle,
  Smile,
  Sparkles,
  X,
} from "lucide-react";
import { ArtistPicker } from "@/components/artist-picker";
import { LiveStats } from "@/components/live-stats";
import { preferenceConsent } from "@/lib/consent";
import { GENRES, cleanArtists } from "@/lib/music";
import { useChat, type Preferences, type Message } from "@/lib/use-chat";

const labels = { male: "Erkek", female: "Kadın", all: "İkisi de olur" };
export default function Home() {
  const [connected, setConnected] = useState(false),
    [loading, setLoading] = useState(true);
  const [preferences, setPreferences] = useState<Preferences | null>(null),
    [draft, setDraft] = useState<Preferences>({
      gender: "male",
      seeking: "all",
    }),
    [settings, setSettings] = useState(false),
    [same] = useState(true),
    [info, setInfo] = useState(false),
    [preview, setPreview] = useState(false),
    [notice, setNotice] = useState("");
  const chat = useChat();
  const rematching = useRef(false);
  /* Browser-only cookies and redirect state must hydrate after the initial render. */
  /* eslint-disable react-hooks/set-state-in-effect */
  useEffect(() => {
    try {
      const entry = document.cookie
        .split("; ")
        .find((c) => c.startsWith("anonify_preferences="));
      if (entry && preferenceConsent()) {
        const p = {
          ...JSON.parse(decodeURIComponent(entry.split("=")[1])),
          ...JSON.parse(localStorage.getItem("anonify_music") || "{}"),
        };
        if (
          ["male", "female"].includes(p.gender) &&
          ["male", "female", "all"].includes(p.seeking)
        ) {
          const saved = {
            gender: p.gender,
            seeking: p.seeking,
            chosenArtists: cleanArtists(p.chosenArtists),
            genres: Array.isArray(p.genres)
              ? p.genres.filter((g: string) => GENRES.includes(g))
              : [],
          };
          setPreferences(saved);
          setDraft(saved);
        }
      }
    } catch {}
    const error = new URLSearchParams(window.location.search).get("error");
    if (error) {
      setNotice(
        error === "setup"
          ? "Anonim oturum için SESSION_SECRET ayarını tamamla."
          : "Oturum açılamadı. Yeniden deneyebilirsin.",
      );
      window.history.replaceState({}, "", "/");
    }
    let active = true;
    async function refresh() {
      try {
        const res = await fetch("/api/session", {
          method: "POST",
          cache: "no-store",
        });
        const data = await res.json();
        if (active) {
          setConnected(data.connected);
          if (data.error) setNotice(data.error);
        }
      } catch {
        if (active)
          setNotice("Bağlantı kontrol edilemedi. Sayfayı yenileyebilirsin.");
      } finally {
        if (active) setLoading(false);
      }
    }
    void refresh();
    return () => {
      active = false;
    };
  }, []);
  useEffect(() => {
    if (
      chat.status === "idle" &&
      chat.error?.includes("Sohbet sona erdi") &&
      preferences &&
      !rematching.current
    ) {
      rematching.current = true;
      void chat.start({ ...preferences }, false).finally(() => {
        rematching.current = false;
      });
    }
  }, [chat.status, chat.error, preferences, chat]);
  /* eslint-enable react-hooks/set-state-in-effect */
  function savePreferences() {
    if (preferenceConsent()) {
      try {
        localStorage.setItem(
          "anonify_music",
          JSON.stringify({
            chosenArtists: draft.chosenArtists || [],
            genres: draft.genres || [],
          }),
        );
      } catch {
        setNotice("Müzik tercihlerin bu tarayıcıda kaydedilemedi.");
      }
      document.cookie = `anonify_preferences=${encodeURIComponent(JSON.stringify({ gender: draft.gender, seeking: draft.seeking }))}; Max-Age=15552000; Path=/; SameSite=Lax${location.protocol === "https:" ? "; Secure" : ""}`;
    }
    setPreferences(draft);
    setSettings(false);
  }
  async function start() {
    if (!connected) {
      try {
        const res = await fetch("/api/session", { method: "POST" });
        if (!res.ok) throw new Error();
        setConnected(true);
      } catch {
        setNotice("Anonim oturum açılamadı. Yeniden dene.");
        return;
      }
    }
    if (
      !preferences ||
      (same &&
        !preferences.chosenArtists?.length &&
        !preferences.genres?.length)
    ) {
      setSettings(true);
      return;
    }
    void chat.start(preferences, same);
  }
  async function logout() {
    await chat.end();
    await fetch("/api/auth/logout", { method: "POST" });
    setConnected(false);
  }
  const active = chat.status !== "idle";
  return (
    <div
      className={
        "group/site [overflow:hidden] [min-height:100vh] [background:radial-gradient(ellipse_at_76%_28%,_#14341b29,_transparent_38%)] [&[class~='group/with-player']]:[padding-bottom:95px] [@media(max-width:_720px)]:[&[class~='group/with-player']]:[padding-bottom:85px]"
      }
    >
      <header
        className={
          "group/header [height:108px] [display:flex] [align-items:center] [border-bottom:1px_solid_#ffffff0c] [gap:60px] [&_nav]:[display:flex] [&_nav]:[align-items:center] [&_nav]:[gap:28px] [&_nav]:[color:#8d968f] [&_nav]:[font-size:12px] [&_nav]:[height:100%] [&_nav_a]:[padding:8px_0] [&_nav_a]:[position:relative] [&_nav_button]:[padding:8px_0] [&_nav_button]:[position:relative] [&_nav_[class~='group/nav-active']]:[color:var(--text)] [@media(min-width:_1450px)]:[height:118px] [@media(max-width:_1000px)]:[gap:35px] [@media(max-width:_720px)]:[height:83px] [@media(max-width:_720px)]:[gap:18px] [@media(max-width:_720px)]:[&_nav]:[margin-left:auto] [@media(max-width:_720px)]:[&_nav]:[gap:18px] [@media(max-width:_720px)]:[&_nav]:[font-size:10px] [@media(max-width:_720px)]:[&_nav_a]:[display:none] group/shell [max-width:1184px] [margin:0_auto] [padding:0_40px] [@media(min-width:_1450px)]:[max-width:1270px] [@media(max-width:_1000px)]:[padding-left:28px] [@media(max-width:_1000px)]:[padding-right:28px] [@media(max-width:_720px)]:[padding-left:23px] [@media(max-width:_720px)]:[padding-right:23px]"
        }
      >
        <Link
          className={
            'group/brand [font-family:"Manrope_Variable",_sans-serif] [font-size:30px] [letter-spacing:-1.7px] [font-weight:800] [display:flex] [align-items:center] [@media(max-width:_720px)]:[font-size:27px]'
          }
          href="/"
          aria-label="Müzikleşme ana sayfa"
        >
          <span
            className={
              "group/brand-icon [width:34px] [height:34px] [border-radius:50%] [background:var(--green)] [color:#07130b] [display:grid] [place-items:center] [margin-right:9px] [@media(max-width:_720px)]:[width:30px] [@media(max-width:_720px)]:[height:30px]"
            }
          >
            <AudioLines size={23} />
          </span>
          müzikleşme
          <span className={"group/brand-dot [color:var(--green)]"}>.</span>
        </Link>
        <nav aria-label="Ana menü">
          <a
            href="#discover"
            className={
              'group/nav-active [&:after]:[content:""] [&:after]:[position:absolute] [&:after]:[width:4px] [&:after]:[height:4px] [&:after]:[background:var(--green)] [&:after]:[border-radius:50%] [&:after]:[bottom:-8px] [&:after]:[left:50%]'
            }
          >
            Keşfet
          </a>
          <button
            onClick={() =>
              document
                .getElementById("how")
                ?.scrollIntoView({ behavior: "smooth" })
            }
          >
            Nasıl çalışır?
          </button>
        </nav>
        <div
          className={
            "group/header-actions [margin-left:auto] [display:flex] [align-items:center] [gap:22px] [@media(max-width:_720px)]:[margin-left:0] [@media(max-width:_720px)]:[gap:0]"
          }
        >

          <LiveStats active={active} ready={connected} compact className="[@media(max-width:_720px)]:[display:none]" />
          {connected ? (
            <button
              className={
                "group/icon-button [display:grid] [place-items:center] [width:35px] [height:35px] [border-radius:7px] [color:#8fa396] [&:hover]:[background:#26392b] [&:hover]:[color:#c7ebd1]"
              }
              onClick={() => setSettings(true)}
              aria-label="Tercihleri düzenle"
            >
              <Settings2 size={19} />
            </button>
          ) : (
            <span
              className={
                "group/beta [border:1px_solid_#29322b] [padding:5px_7px] [border-radius:4px] [color:#9aa79d] [font-size:9px] [letter-spacing:1px] [@media(max-width:_720px)]:[font-size:7px] [@media(max-width:_720px)]:[padding:4px_5px]"
              }
            >
              BETA 0.1
            </span>
          )}
        </div>
      </header>
      <main
        className={
          "group/shell [max-width:1184px] [margin:0_auto] [padding:0_40px] [@media(min-width:_1450px)]:[max-width:1270px] [@media(max-width:_1000px)]:[padding-left:28px] [@media(max-width:_1000px)]:[padding-right:28px] [@media(max-width:_720px)]:[padding-left:23px] [@media(max-width:_720px)]:[padding-right:23px]"
        }
        id="discover"
      >
        <br />
        {!active && <ShareCard preferences={preferences} />}
        {(notice || chat.error) && (
          <div
            className={
              "group/notice [position:fixed] [z-index:40] [top:16px] [left:50%] [transform:translateX(-50%)] [width:min(720px,_calc(100%_-_32px))] [box-shadow:0_12px_40px_#0008] [overflow-wrap:anywhere] [border:1px_solid_#546e32] [background:#1e2719] [border-radius:8px] [padding:13px_15px] [display:flex] [align-items:center] [justify-content:space-between] [gap:12px] [margin-top:20px] [color:#d1dfb7] [font-size:12px] [&_button]:[display:grid] [&_button]:[place-items:center] [@media(max-width:_720px)]:[font-size:10px]"
            }
            role="alert"
          >
            <span>{chat.error || notice}</span>
            <button
              aria-label="Bildirimi kapat"
              onClick={() => {
                setNotice("");
                chat.setError("");
              }}
            >
              <X size={17} />
            </button>
          </div>
        )}
        {active ? (
          <ChatPanel
            chat={chat}
            preferences={preferences}
            onEnd={async () => {
              await chat.end();
              if (preferences) void chat.start({ ...preferences }, false);
            }}
            onRandom={async () => {
              await chat.end();
              if (preferences) {
                await new Promise((resolve) => setTimeout(resolve, 0));
                void chat.start({ ...preferences }, false);
              }
            }}
          />
        ) : (
          <>
            <section
              className={
                "group/hero [display:grid] [grid-template-columns:1.14fr_1fr] [gap:64px] [padding:72px_0_64px] [align-items:center] [@media(min-width:_1450px)]:[padding:85px_0_75px] [@media(min-width:_1450px)]:[gap:95px] [@media(max-width:_1000px)]:[gap:30px] [@media(max-width:_1000px)]:[padding-top:50px] [@media(max-width:_720px)]:[grid-template-columns:1fr] [@media(max-width:_720px)]:[gap:42px] [@media(max-width:_720px)]:[padding:43px_0_35px]"
              }
            >
              <div
                className={
                  "group/hero-copy [@media(max-width:_720px)]:[text-align:center] [@media(max-width:_720px)]:[display:flex] [@media(max-width:_720px)]:[flex-direction:column] [@media(max-width:_720px)]:[align-items:center]"
                }
              >
                <div
                  className={
                    "group/eyebrow [color:#95b09b] [font-size:9px] [font-weight:600] [letter-spacing:1.8px] [display:flex] [align-items:center] [gap:9px] [@media(max-width:_720px)]:[font-size:8px] [@media(max-width:_720px)]:[letter-spacing:1.25px]"
                  }
                >
                  <span
                    className={
                      "group/tiny-equalizer [display:flex] [gap:3px] [align-items:center] [height:17px] [&_i]:[height:7px] [&_i]:[width:3px] [&_i]:[background:var(--green)] [&_i]:[border-radius:3px] [&_i:nth-child(2)]:[height:15px] [&_i:nth-child(3)]:[height:10px]"
                    }
                  >
                    <i />
                    <i />
                    <i />
                  </span>{" "}
                  SADECE MÜZİK DİNLEYEREK TANIŞMAK İSTEMEZ MİYDİN?
                </div>
                <h1>
                  Aynı tarzlar
                  <br />
                  Yeni bir{" "}
                  <span>
                    hikâye
                    <svg viewBox="0 0 400 20" preserveAspectRatio="none">
                      <path d="M3 13Q180 -3 395 11" />
                    </svg>
                    .
                  </span>
                </h1>
                <p
                  className={
                    "group/hero-description [font-size:14px] [line-height:1.95] [color:#929b95] [margin:27px_0_27px] [letter-spacing:0.05px] [@media(min-width:_1450px)]:[font-size:15px] [@media(max-width:_1000px)]:[font-size:12px] [@media(max-width:_720px)]:[font-size:12px] [@media(max-width:_720px)]:[line-height:1.9] [@media(max-width:_720px)]:[margin:22px_0_25px]"
                  }
                >
                  Bir yerlerde seninle aynı tarza takılan biri var.
                  <br className={"desktop-break"} /> Tarzını seç, kimliğini
                  geride bırak.
                  <br className={"desktop-break"} /> Sohbetin ritmini birlikte
                  bulun.
                </p>
                <div
                  className={
                    "group/hero-cta [display:flex] [align-items:flex-start] [flex-direction:column] [gap:12px] [@media(max-width:_720px)]:[align-items:center] [@media(max-width:_720px)]:[width:100%]"
                  }
                >
                  <button
                    className={
                      "group/primary-button [display:inline-flex] [align-items:center] [justify-content:center] [gap:12px] [background:var(--green)] [color:#07160c] [border:1px_solid_var(--green)] [font-weight:700] [border-radius:8px] [padding:16px_21px] [transition:background_0.2s,_transform_0.2s] [min-height:55px] [&_>_svg:last-child]:[margin-left:19px] [&:hover:not(:disabled)]:[background:#39e775] [&:hover:not(:disabled)]:[color:black] [&:hover:not(:disabled)]:[transform:translateY(-2px)] [&:hover:not(:disabled)]:[box-shadow:0_5px_30px_#1ed76012] [@media(max-width:_720px)]:[min-width:250px] [@media(max-width:_720px)]:[padding:15px_20px] [@media(max-width:_720px)]:[font-size:13px] [@media(max-width:_720px)]:[min-height:53px]"
                    }
                    onClick={start}
                    disabled={loading}
                  >
                    {connected ? (
                      <MessageCircle size={21} />
                    ) : (
                      <Headphones size={22} />
                    )}
                    {loading
                      ? "Hazırlanıyor…"
                      : connected
                        ? "Sohbete başla"
                        : "Anonim başla"}
                    <ArrowRight size={20} />
                  </button>
                  <span
                    className={
                      "group/permission-note [display:flex] [align-items:center] [gap:6px] [font-size:9px] [color:#738078] [@media(max-width:_720px)]:[font-size:8px]"
                    }
                  >
                    <LockKeyhole size={12} />
                    {connected
                      ? "Yeni bir sohbet, yepyeni bir başlangıç."
                      : "Sanatçılarını seç, müzik zevkini paylaş."}
                  </span>
                </div>
                <div
                  className={
                    "group/hero-social [display:flex] [align-items:center] [margin-top:32px] [gap:12px] [&_p]:[color:#7f8a82] [&_p]:[font-size:10px] [&_p]:[line-height:1.65] [&_p]:[margin:0] [&_strong]:[font-weight:500] [&_strong]:[color:#b7bfb9] [@media(max-width:_720px)]:[margin-top:26px] [@media(max-width:_720px)]:[text-align:left]"
                  }
                >
                  <div
                    className={
                      "group/mini-avatars [display:flex] [padding-left:4px] [&_>_span]:[width:33px] [&_>_span]:[height:33px] [&_>_span]:[border-radius:50%] [&_>_span]:[display:grid] [&_>_span]:[place-items:center] [&_>_span]:[background:#294432] [&_>_span]:[color:#afe0b7] [&_>_span]:[border:3px_solid_var(--bg)] [&_>_span]:[margin-left:-4px] [&_>_span:nth-child(2)]:[background:#385244] [&_>_span:nth-child(2)]:[color:#d8e8bb] [&_>_span:nth-child(3)]:[background:#b4cab5] [&_>_span:nth-child(3)]:[color:#233e2b]"
                    }
                  >
                    <span>
                      <Headphones size={17} />
                    </span>
                    <span>
                      <Music2 size={18} />
                    </span>
                    <span>
                      <Smile size={18} />
                    </span>
                  </div>
                  <p>
                    İsimler değil,
                    <br />
                    <strong>ortak hisler önemli.</strong>
                  </p>
                  <span
                    className={
                      "group/small-spark [font-size:31px] [margin-left:14px] [color:#517d58] [transform:rotate(10deg)] [@media(max-width:_720px)]:[margin-left:5px] [@media(max-width:_720px)]:[font-size:26px]"
                    }
                  >
                    ✳
                  </span>
                </div>
              </div>
              <div
                className={
                  "group/frequency-card [background:linear-gradient(135deg,_#161e17_0%,_#111713_60%,_#121813)] [border:1px_solid_#2b3a2e] [border-radius:16px] [position:relative] [padding:21px] [box-shadow:0_24px_80px_#0005] [@media(min-width:_1450px)]:[padding:25px] [@media(max-width:_1000px)]:[padding:17px] [@media(max-width:_720px)]:[width:100%] [@media(max-width:_720px)]:[max-width:420px] [@media(max-width:_720px)]:[justify-self:center] [@media(max-width:_720px)]:[padding:20px] [@media(max-width:_720px)]:[border-radius:14px]"
                }
              >
                <div
                  className={
                    "group/card-top [display:flex] [align-items:center] [justify-content:space-between] [color:#b1c0b4] [font-size:9px] [letter-spacing:1.6px] [&_>_span:first-child]:[display:flex] [&_>_span:first-child]:[gap:8px] [&_>_span:first-child]:[align-items:center] [&_svg]:[color:var(--green)]"
                  }
                >
                  <span>
                    <Radio size={15} /> SENİN FREKANSIN
                  </span>
                  <span
                    className={
                      'group/live-dot [font-size:8px] [letter-spacing:1px] [color:#a6bcac] [display:flex] [align-items:center] [gap:6px] [&:before]:[content:""] [&:before]:[width:5px] [&:before]:[height:5px] [&:before]:[border-radius:50%] [&:before]:[background:var(--green)]'
                    }
                  >
                    {connected ? "BAĞLI" : "KEŞFET"}
                  </span>
                </div>
                <div
                  className={
                    'group/record-scene [height:235px] [position:relative] [display:grid] [place-items:center] [isolation:isolate] [overflow:visible] [&:before]:[content:""] [&:before]:[position:absolute] [&:before]:[inset:5px_0] [&:before]:[background:radial-gradient(ellipse,_#2e774626,_transparent_66%)] [&:before]:[z-index:-1] [@media(min-width:_1450px)]:[height:270px] [@media(max-width:_1000px)]:[height:220px] [@media(max-width:_720px)]:[height:235px]'
                  }
                >
                  <div
                    className={
                      "group/orbit [position:absolute] [border:1px_solid_#47734b30] [border-radius:50%] [transform:rotate(-25deg)] [z-index:-1] group/orbit-one [width:285px] [height:170px] [@media(max-width:_1000px)]:[width:235px] [@media(max-width:_720px)]:[width:265px]"
                    }
                  />
                  <div
                    className={
                      "group/orbit [position:absolute] [border:1px_solid_#47734b30] [border-radius:50%] [transform:rotate(-25deg)] [z-index:-1] group/orbit-two [width:340px] [height:220px] [border-style:dashed] [opacity:0.6] [@media(max-width:_1000px)]:[width:280px] [@media(max-width:_720px)]:[width:310px]"
                    }
                  />
                  <span
                    className={
                      "group/scene-star [position:absolute] [color:#9acb96] group/star-one [right:25px] [top:42px] [font-size:28px]"
                    }
                  >
                    ✳
                  </span>
                  <span
                    className={
                      "group/scene-star [position:absolute] [color:#9acb96] group/star-two [left:33px] [bottom:27px] [font-size:22px] [color:#5c8a64]"
                    }
                  >
                    +
                  </span>
                  <div
                    className={
                      'group/record [width:174px] [height:174px] [background:repeating-radial-gradient(_circle_at_center,_#141b16_0px,_#141b16_2px,_#25352a_3px,_#141b16_4px_)] [border:1px_solid_#415644] [border-radius:50%] [display:grid] [place-items:center] [transform:rotate(-18deg)] [box-shadow:14px_21px_33px_#0008,_inset_0_0_20px_#050a06] [position:relative] [&:before]:[content:""] [&:before]:[position:absolute] [&:before]:[inset:0] [&:before]:[border-radius:50%] [&:before]:[background:conic-gradient(_from_60deg,_transparent,_#b5efc71a,_transparent_35%,_#b5efc710,_transparent_75%_)] [&:before]:[pointer-events:none] [@media(min-width:_1450px)]:[width:195px] [@media(min-width:_1450px)]:[height:195px] [@media(max-width:_1000px)]:[width:157px] [@media(max-width:_1000px)]:[height:157px] [@media(max-width:_720px)]:[width:174px] [@media(max-width:_720px)]:[height:174px]'
                    }
                  >
                    <div
                      className={
                        'group/record-label [background:#b7eab9] [color:#154626] [width:82px] [height:82px] [border-radius:50%] [display:flex] [flex-direction:column] [align-items:center] [justify-content:center] [box-shadow:0_0_0_8px_#0d1a10,_0_0_0_9px_#304d38] [gap:4px] [&_span]:[font-size:5px] [&_span]:[letter-spacing:1px] [&_span]:[font-weight:800] [&:after]:[content:""] [&:after]:[position:absolute] [&:after]:[width:6px] [&:after]:[height:6px] [&:after]:[background:#112a18] [&:after]:[border-radius:50%] [&:after]:[border:2px_solid_#c9f3c9]'
                      }
                    >
                      <AudioLines size={45} />
                      <span>FEEL SOMETHING.</span>
                    </div>
                  </div>
                  <div
                    className={
                      "group/floating-chip [position:absolute] [background:#213427ed] [border:1px_solid_#466b4d] [border-radius:8px] [padding:11px_13px] [display:flex] [align-items:center] [gap:9px] [font-size:10px] [box-shadow:0_8px_24px_#0003] [white-space:nowrap] [color:#e0f3e2] group/chip-one [left:-4px] [top:45px] [transform:rotate(-7deg)] [&_svg]:[color:#9eeaae] [&_i]:[width:5px] [&_i]:[height:5px] [&_i]:[background:var(--green)] [&_i]:[border-radius:50%] [&_i]:[margin-left:5px] [@media(max-width:_1000px)]:[font-size:8px] [@media(max-width:_1000px)]:[left:-5px] [@media(max-width:_1000px)]:[padding:10px] [@media(max-width:_720px)]:[left:-3px] [@media(max-width:_720px)]:[font-size:9px] [@media(max-width:_720px)]:[top:48px]"
                    }
                  >
                    <Headphones size={16} />
                    <span>Aynı frekanstayız.</span>
                    <i />
                  </div>
                  <div
                    className={
                      "group/floating-chip [position:absolute] [background:#213427ed] [border:1px_solid_#466b4d] [border-radius:8px] [padding:11px_13px] [display:flex] [align-items:center] [gap:9px] [font-size:10px] [box-shadow:0_8px_24px_#0003] [white-space:nowrap] [color:black] group/chip-two [right:-5px] [bottom:31px] [transform:rotate(6deg)] [background:#c5edc9] [color:#153a21] [border-color:#ceefd1] [&_svg]:[color:#358747] [@media(max-width:_1000px)]:[font-size:8px] [@media(max-width:_1000px)]:[padding:10px] [@media(max-width:_720px)]:[right:-2px] [@media(max-width:_720px)]:[font-size:9px] [@media(max-width:_720px)]:[bottom:35px]"
                    }
                  >
                    <Heart size={15} fill="currentColor" /> İyi ki rock
                    dinliyorum.
                  </div>
                </div>
                <div
                  className={
                    "group/frequency-copy [text-align:center] [margin:-2px_0_23px] [&_h2]:[font-size:18px] [&_h2]:[font-weight:600] [&_h2]:[letter-spacing:-0.5px] [&_h2]:[margin:0_0_7px] [&_p]:[color:#839287] [&_p]:[font-size:10px] [&_p]:[margin:0] [&_p]:[line-height:1.7] [@media(min-width:_1450px)]:[margin-bottom:27px] [@media(max-width:_1000px)]:[&_p]:[font-size:9px] [@media(max-width:_720px)]:[&_h2]:[font-size:19px] [@media(max-width:_720px)]:[&_p]:[font-size:10px]"
                  }
                >
                  <h2>Bir ayar mesafedesin.</h2>
                  <p>Belki en güzel sohbet, en sevdiğin türden başlar.</p>
                </div>
                <div
                  className={
                    "group/card-bottom [display:flex] [justify-content:center] [align-items:center] [gap:6px] [font-size:9px] [color:#758b7a] [margin-top:16px]"
                  }
                >
                  <ShieldCheck size={14} />
                  <span>Anonim. Şifreli. Sadece o an.</span>
                </div>
              </div>
            </section>
            <div
              className={
                "group/section-divider [border-top:1px_solid_#ffffff10] [display:flex] [align-items:center] [justify-content:space-between] [padding-top:24px] [color:#6f7b73] [font-size:9px] [letter-spacing:1.6px] [&_svg]:[color:#8fa695] [@media(max-width:_720px)]:[font-size:8px] [@media(max-width:_720px)]:[padding-top:20px]"
              }
            >
              <span>AZ BİLGİ. ÇOK ORTAK NOKTA.</span>
              <ArrowDown size={15} />
            </div>
            <section
              className={
                'group/features [display:grid] [grid-template-columns:repeat(3,_1fr)] [padding:25px_0_35px] [gap:45px] [&_article]:[position:relative] [&_article]:[padding:7px_0_6px] [&_h3]:[font-family:"Manrope_Variable",_sans-serif] [&_h3]:[font-size:16px] [&_h3]:[letter-spacing:-0.3px] [&_h3]:[font-weight:650] [&_h3]:[margin:0_0_9px] [&_p]:[font-size:11px] [&_p]:[line-height:1.9] [&_p]:[color:#7f8a82] [&_p]:[max-width:280px] [&_p]:[margin:0] [@media(min-width:_1450px)]:[padding:30px_0_42px] [@media(min-width:_1450px)]:[&_p]:[font-size:12px] [@media(max-width:_1000px)]:[gap:30px] [@media(max-width:_720px)]:[grid-template-columns:1fr] [@media(max-width:_720px)]:[gap:23px] [@media(max-width:_720px)]:[padding:28px_0_32px] [@media(max-width:_720px)]:[&_article]:[padding:3px_28px_3px_58px] [@media(max-width:_720px)]:[&_article]:[min-height:70px] [@media(max-width:_720px)]:[&_h3]:[font-size:15px] [@media(max-width:_720px)]:[&_h3]:[margin-bottom:7px] [@media(max-width:_720px)]:[&_p]:[font-size:11px] [@media(max-width:_720px)]:[&_p]:[max-width:100%]'
              }
              id="how"
              aria-label="Nasıl çalışır"
            >
              <article>
                <span
                  className={
                    "group/feature-number [position:absolute] [right:7px] [top:10px] [font-size:9px] [color:#4d5d52] [font-family:monospace] [@media(max-width:_720px)]:[right:0] [@media(max-width:_720px)]:[top:7px] [@media(max-width:_720px)]:[font-size:8px]"
                  }
                >
                  01 /
                </span>
                <div
                  className={
                    "group/feature-icon [width:38px] [height:38px] [display:grid] [place-items:center] [border:1px_solid_#2e3b32] [border-radius:9px] [background:#142018] [color:#9fcead] [margin-bottom:17px] [@media(max-width:_720px)]:[position:absolute] [@media(max-width:_720px)]:[left:0] [@media(max-width:_720px)]:[top:5px] [@media(max-width:_720px)]:[width:39px] [@media(max-width:_720px)]:[height:39px]"
                  }
                >
                  <Headphones size={22} />
                </div>
                <h3>Müziğini getir.</h3>
                <p>
                  Anonim olarak katıl. Seçtiğin sanatçılar, tanışmanın ilk
                  cümlesi olsun.
                </p>
              </article>
              <article>
                <span
                  className={
                    "group/feature-number [position:absolute] [right:7px] [top:10px] [font-size:9px] [color:#4d5d52] [font-family:monospace] [@media(max-width:_720px)]:[right:0] [@media(max-width:_720px)]:[top:7px] [@media(max-width:_720px)]:[font-size:8px]"
                  }
                >
                  02 /
                </span>
                <div
                  className={
                    "group/feature-icon [width:38px] [height:38px] [display:grid] [place-items:center] [border:1px_solid_#2e3b32] [border-radius:9px] [background:#142018] [color:#9fcead] [margin-bottom:17px] [@media(max-width:_720px)]:[position:absolute] [@media(max-width:_720px)]:[left:0] [@media(max-width:_720px)]:[top:5px] [@media(max-width:_720px)]:[width:39px] [@media(max-width:_720px)]:[height:39px]"
                  }
                >
                  <Shuffle size={23} />
                </div>
                <h3>Birine denk gel.</h3>
                <p>
                  Aynı sanatçıyı seven biriyle ya da tamamen rastgele. Sürprize
                  yer aç.
                </p>
              </article>
              <article>
                <span
                  className={
                    "group/feature-number [position:absolute] [right:7px] [top:10px] [font-size:9px] [color:#4d5d52] [font-family:monospace] [@media(max-width:_720px)]:[right:0] [@media(max-width:_720px)]:[top:7px] [@media(max-width:_720px)]:[font-size:8px]"
                  }
                >
                  03 /
                </span>
                <div
                  className={
                    "group/feature-icon [width:38px] [height:38px] [display:grid] [place-items:center] [border:1px_solid_#2e3b32] [border-radius:9px] [background:#142018] [color:#9fcead] [margin-bottom:17px] [@media(max-width:_720px)]:[position:absolute] [@media(max-width:_720px)]:[left:0] [@media(max-width:_720px)]:[top:5px] [@media(max-width:_720px)]:[width:39px] [@media(max-width:_720px)]:[height:39px]"
                  }
                >
                  <MessageCircle size={22} />
                </div>
                <h3>Anı paylaş. İz bırakma.</h3>
                <p>
                  Uçtan uca şifreli sohbet et. Sohbet bittiğinde mesajların da
                  silinsin.
                </p>
              </article>
            </section>
            <section
              className={
                "group/bottom-banner [display:flex] [align-items:center] [justify-content:space-between] [gap:15px] [border:1px_solid_#28352c] [background:linear-gradient(110deg,_#16211a,_#101612)] [border-radius:10px] [padding:19px_24px] [margin:0_0_35px] [&_>_div]:[display:flex] [&_>_div]:[align-items:center] [&_>_div]:[gap:16px] [&_p]:[font-size:12px] [&_p]:[color:#9ba59e] [&_p]:[margin:0] [&_strong]:[font-weight:500] [&_strong]:[color:#d6e1d8] [&_button]:[font-size:10px] [&_button]:[color:#badbc3] [&_button]:[display:flex] [&_button]:[align-items:center] [&_button]:[gap:18px] [&_button]:[white-space:nowrap] [@media(max-width:_720px)]:[padding:17px] [@media(max-width:_720px)]:[margin-bottom:26px] [@media(max-width:_720px)]:[flex-direction:column] [@media(max-width:_720px)]:[align-items:flex-start] [@media(max-width:_720px)]:[gap:17px] [@media(max-width:_720px)]:[&_>_div]:[gap:10px] [@media(max-width:_720px)]:[&_p]:[font-size:11px] [@media(max-width:_720px)]:[&_strong]:[display:block] [@media(max-width:_720px)]:[&_strong]:[margin-top:3px] [@media(max-width:_720px)]:[&_button]:[align-self:flex-end] [@media(max-width:_720px)]:[&_button]:[font-size:10px]"
              }
            >
              <div>
                <span
                  className={
                    "group/outline-icon [color:#80a78a] [display:grid] [place-items:center]"
                  }
                >
                  <Fingerprint size={26} />
                </span>
                <p>
                  Bir kullanıcı adından <strong>çok daha fazlasısın.</strong>
                </p>
              </div>
              <button onClick={() => setPreview(true)}>
                Sohbete bir göz at <ArrowRight size={17} />
              </button>
            </section>
          </>
        )}
      </main>
      <footer
        className={
          "group/footer [display:flex] [justify-content:space-between] [gap:16px] [padding-top:22px] [padding-bottom:28px] [font-size:9px] [color:#657268] [border-top:1px_solid_#ffffff0b] [&_>_div]:[display:flex] [&_>_div]:[gap:20px] [&_>_div]:[align-items:center] [&_button]:[display:flex] [&_button]:[gap:5px] [&_button]:[align-items:center] [&_button]:[font-size:9px] [@media(max-width:_720px)]:[flex-direction:column] [@media(max-width:_720px)]:[gap:15px] [@media(max-width:_720px)]:[padding-top:20px] [@media(max-width:_720px)]:[padding-bottom:25px] [@media(max-width:_720px)]:[font-size:8px] [@media(max-width:_720px)]:[&_>_div]:[justify-content:space-between] [@media(max-width:_720px)]:[&_>_div]:[gap:10px] [@media(max-width:_720px)]:[&_button]:[font-size:8px] group/shell [max-width:1184px] [margin:0_auto] [padding:0_40px] [@media(min-width:_1450px)]:[max-width:1270px] [@media(max-width:_1000px)]:[padding-left:28px] [@media(max-width:_1000px)]:[padding-right:28px] [@media(max-width:_720px)]:[padding-left:23px] [@media(max-width:_720px)]:[padding-right:23px]"
        }
      >
        <LiveStats active={active} ready={connected} compact className="[@media(min-width:_721px)]:[display:none]" />
        <span>
          © {new Date().getFullYear()} müzikleşme{" "}
          <span className={"group/footer-dot [margin:0_6px] [color:#45534a]"}>
            ·
          </span>{" "}
          müzikle başlayan bağlantılar.
        </span>
        <div>
          <button onClick={() => setInfo(true)}>
            Gizlilik & güvenlik <ChevronRight size={13} />
          </button>
          {connected && (
            <button onClick={() => void logout()}>
              <LogOut size={13} /> Çıkış yap
            </button>
          )}
          <span
            className={
              "group/made-with [display:flex] [gap:5px] [align-items:center] [font-size:9px] [&_svg]:[color:#80a98a] [@media(max-width:_720px)]:[font-size:8px]"
            }
          >
            Biraz müzik, biraz tesadüf <Sparkles size={13} />
          </span>
        </div>
      </footer>

      {settings && (
        <Modal
          title="Sohbetin sana göre olsun."
          onClose={() => setSettings(false)}
        >
          <p
            className={
              "group/modal-description [font-size:12px] [line-height:1.9] [color:#97a39a] [margin:0_0_24px]"
            }
          >
            İsmini sormuyoruz. Sadece kiminle tanışmak istediğini söyle.
          </p>
          <div
            className={
              "group/preference-field [margin-bottom:22px] [&_label]:[display:block] [&_label]:[font-size:11px] [&_label]:[color:#b6c4b9] [&_label]:[margin-bottom:10px] [&_input]:[width:100%] [&_input]:[padding:12px] [&_input]:[background:#0c130f] [&_input]:[border:1px_solid_#3b5542] [&_input]:[border-radius:8px] [&_input]:[color:#d8eddf] [&_input]:[margin-bottom:16px]"
            }
          >
            <ArtistPicker
              value={draft.chosenArtists || []}
              onChange={(chosenArtists) =>
                setDraft({ ...draft, chosenArtists })
              }
            />
            <label>Müzik türlerin</label>
            <div
              className={
                'group/genre-options [display:flex] [gap:7px] [flex-wrap:wrap] [margin-bottom:22px] [&_button]:[padding:8px_11px] [&_button]:[border:1px_solid_#3b5243] [&_button]:[border-radius:20px] [&_button]:[font-size:11px] [&_button]:[color:#a8c0b0] [&_button[aria-pressed="true"]]:[background:#215b35] [&_button[aria-pressed="true"]]:[border-color:var(--green)] [&_button[aria-pressed="true"]]:[color:#daf6e4]'
              }
            >
              {GENRES.map((g) => (
                <button
                  type="button"
                  key={g}
                  aria-pressed={(draft.genres || []).includes(g)}
                  onClick={() =>
                    setDraft({
                      ...draft,
                      genres: (draft.genres || []).includes(g)
                        ? draft.genres?.filter((x) => x !== g)
                        : [...(draft.genres || []), g].slice(0, 8),
                    })
                  }
                >
                  {g}
                </button>
              ))}
            </div>
            <label>Cinsiyetin</label>
            <div
              className={
                "group/segments [display:flex] [background:#0c130f] [border:1px_solid_#2d3b31] [border-radius:8px] [padding:4px] [gap:4px] [&_button]:[flex:1] [&_button]:[padding:11px_5px] [&_button]:[font-size:11px] [&_button]:[border-radius:5px] [&_button]:[color:#91a497] [&_button]:[display:flex] [&_button]:[gap:7px] [&_button]:[align-items:center] [&_button]:[justify-content:center] [&_[class~='group/chosen']]:[background:#284c32] [&_[class~='group/chosen']]:[color:#c5f4d0]"
              }
            >
              {(["male", "female"] as const).map((value) => (
                <button
                  key={value}
                  className={draft.gender === value ? "group/chosen" : ""}
                  onClick={() => setDraft({ ...draft, gender: value })}
                >
                  {labels[value]}
                  {draft.gender === value && <Check size={14} />}
                </button>
              ))}
            </div>
          </div>
          <div
            className={
              "group/preference-field [margin-bottom:22px] [&_label]:[display:block] [&_label]:[font-size:11px] [&_label]:[color:#b6c4b9] [&_label]:[margin-bottom:10px] [&_input]:[width:100%] [&_input]:[padding:12px] [&_input]:[background:#0c130f] [&_input]:[border:1px_solid_#3b5542] [&_input]:[border-radius:8px] [&_input]:[color:#d8eddf] [&_input]:[margin-bottom:16px]"
            }
          >
            <label>Kiminle tanışmak istersin?</label>
            <div
              className={
                "group/segments [display:flex] [background:#0c130f] [border:1px_solid_#2d3b31] [border-radius:8px] [padding:4px] [gap:4px] [&_button]:[flex:1] [&_button]:[padding:11px_5px] [&_button]:[font-size:11px] [&_button]:[border-radius:5px] [&_button]:[color:#91a497] [&_button]:[display:flex] [&_button]:[gap:7px] [&_button]:[align-items:center] [&_button]:[justify-content:center] [&_[class~='group/chosen']]:[background:#284c32] [&_[class~='group/chosen']]:[color:#c5f4d0]"
              }
            >
              {(["male", "female", "all"] as const).map((value) => (
                <button
                  key={value}
                  className={draft.seeking === value ? "group/chosen" : ""}
                  onClick={() => setDraft({ ...draft, seeking: value })}
                >
                  {labels[value]}
                </button>
              ))}
            </div>
          </div>
          <p
            className={
              "group/small-note [display:flex] [align-items:center] [gap:7px] [color:#7f9686] [font-size:9px] [line-height:1.8] [margin:22px_0]"
            }
          >
            <LockKeyhole size={13} />
            İzin verdiysen tercihlerin bu tarayıcıda hatırlanır; aksi halde
            yalnızca bu sayfa açıkken kullanılır.
          </p>
          <button
            className={
              "group/primary-button [display:inline-flex] [align-items:center] [justify-content:center] [gap:12px] [background:var(--green)] [color:#07160c] [border:1px_solid_var(--green)] [font-weight:700] [border-radius:8px] [padding:16px_21px] [transition:background_0.2s,_transform_0.2s] [min-height:55px] [&_>_svg:last-child]:[margin-left:19px] [&:hover:not(:disabled)]:[background:#39e775] [&:hover:not(:disabled)]:[transform:translateY(-2px)] [&:hover:not(:disabled)]:[box-shadow:0_5px_30px_#1ed76012] [@media(max-width:_720px)]:[min-width:250px] [@media(max-width:_720px)]:[padding:15px_20px] [@media(max-width:_720px)]:[font-size:13px] [@media(max-width:_720px)]:[min-height:53px] group/full [width:100%] [font-size:12px] [@media(max-width:_720px)]:[width:100%]"
            }
            onClick={savePreferences}
          >
            Tercihlerimi kaydet <ArrowRight size={18} />
          </button>
        </Modal>
      )}
      {info && (
        <Modal title="Kimliğin sende kalsın." onClose={() => setInfo(false)}>
          <div
            className={
              "group/privacy-copy [&_p]:[font-size:12px] [&_p]:[color:#9bad9f] [&_p]:[line-height:1.9] [&_strong]:[color:#d3e7d8]"
            }
          >
            <p>
              <strong>Deezer:</strong> Yalnızca katalogda sanatçı araması
              kullanılır; dinleme etkinliği ve geçmişi okunmaz. E-posta, ad ve
              çalma listesi izni istenmez. Karşı taraf takma adını, seçtiğin
              sanatçıları ve müzik türlerini görür.
            </p>
            <p>
              <strong>Mesajlar:</strong> Tarayıcıda ECDH + AES-GCM ile
              şifrelenir. Anahtarlar yalnızca bellekte tutulur. Sohbeti
              bitirince mesajlar arayüzden ve geçici aktarım deposundan silinir.
              Bağlantı koparsa sunucudaki şifreli kopyalar en geç 120 saniyede
              sona erer.
            </p>
            <p>
              <strong>Doğrulama:</strong> Sohbetteki güvenlik kodunu güvendiğin
              başka bir kanaldan karşılaştırabilirsin. Bu temel sürüm bağımsız
              güvenlik denetiminden geçmedi.
            </p>
            <p>
              <strong>Aklında olsun:</strong> Anonimlik, karşı tarafın ekran
              görüntüsü almasını engellemez. Kişisel bilgilerini paylaşma.
              Eşleşme tercihleri kısa süreli işlenir; barındırma sağlayıcıları
              bağlantı metadatasını görebilir.
            </p>
          </div>
        </Modal>
      )}
      {preview && (
        <Modal
          title="Bir sohbet böyle başlayabilir."
          onClose={() => setPreview(false)}
        >
          <span
            className={
              "group/preview-label [font-size:8px] [letter-spacing:1px] [color:#8daa97] [display:block] [margin:20px_0]"
            }
          >
            TEMSİLİ ÖNİZLEME · CANLI SOHBET DEĞİL
          </span>
          <div
            className={
              "group/preview-profile [display:flex] [align-items:center] [gap:12px] [border-bottom:1px_solid_#2c3c31] [padding-bottom:17px] [&_>_div]:[display:flex] [&_>_div]:[flex-direction:column] [&_>_div]:[gap:4px] [&_>_div]:[font-size:12px] [&_small]:[display:flex] [&_small]:[align-items:center] [&_small]:[gap:4px] [&_small]:[font-size:9px] [&_small]:[color:#8cab95] [&_[class~='group/online-indicator']]:[margin-left:auto]"
            }
          >
            <span
              className={
                "group/peer-avatar [width:42px] [height:42px] [display:grid] [place-items:center] [border-radius:50%] [background:#294932] [border:1px_solid_#456e4f] [color:#c1edca] [&[class~='group/large']]:[width:85px] [&[class~='group/large']]:[height:85px] [&[class~='group/large']]:[margin:35px_0_18px] [&[class~='group/large']]:[background:radial-gradient(circle_at_30%_30%,_#3a6544,_#183822)] [&[class~='group/large']]:[box-shadow:0_0_0_9px_#2e49342a]"
              }
            >
              <Headphones size={22} />
            </span>
            <div>
              <strong>Bir yabancı</strong>
              <small>
                <Music2 size={12} /> Seninle aynı nakaratta
              </small>
            </div>
            <span
              className={
                "group/online-indicator [width:6px] [height:6px] [background:var(--green)] [display:inline-block] [border-radius:50%] [box-shadow:0_0_9px_#1ed76022]"
              }
            />
          </div>
          <div
            className={
              "group/preview-messages [display:flex] [flex-direction:column] [gap:12px] [margin:25px_0] [&_[class~='group/bubble']]:[max-width:90%] [&_[class~='group/bubble']]:[font-size:11px]"
            }
          >
            <div
              className={
                "group/bubble [background:#27352b] [color:#d7e5db] [padding:12px_15px] [border-radius:12px_12px_12px_3px] [font-size:12px] [line-height:1.7] [max-width:85%] [overflow-wrap:anywhere] [white-space:pre-wrap] [position:relative] [&[class~='group/mine']]:[align-self:flex-end] [&[class~='group/mine']]:[background:#1b5830] [&[class~='group/mine']]:[color:#d9f6e1] [&[class~='group/mine']]:[border-radius:12px_12px_3px_12px] [&_blockquote]:[margin:0_0_8px] [&_blockquote]:[padding:6px_10px] [&_blockquote]:[border-left:2px_solid_#8ec49a] [&_blockquote]:[background:#0002] [&_blockquote]:[border-radius:3px] [&_blockquote]:[font-size:10px] [&_blockquote]:[color:#bad2c1] [&_blockquote]:[max-height:65px] [&_blockquote]:[overflow:hidden] [@media(max-width:_720px)]:[font-size:12px] [@media(max-width:_720px)]:[max-width:90%]"
              }
            >
              Bu şarkıyı tekrar tekrar dinleyen tek kişi ben değilmişim :)
            </div>
            <div
              className={
                "group/bubble [background:#27352b] [color:#d7e5db] [padding:12px_15px] [border-radius:12px_12px_12px_3px] [font-size:12px] [line-height:1.7] [max-width:85%] [overflow-wrap:anywhere] [white-space:pre-wrap] [position:relative] [&[class~='group/mine']]:[align-self:flex-end] [&[class~='group/mine']]:[background:#1b5830] [&[class~='group/mine']]:[color:#d9f6e1] [&[class~='group/mine']]:[border-radius:12px_12px_3px_12px] [&_blockquote]:[margin:0_0_8px] [&_blockquote]:[padding:6px_10px] [&_blockquote]:[border-left:2px_solid_#8ec49a] [&_blockquote]:[background:#0002] [&_blockquote]:[border-radius:3px] [&_blockquote]:[font-size:10px] [&_blockquote]:[color:#bad2c1] [&_blockquote]:[max-height:65px] [&_blockquote]:[overflow:hidden] [@media(max-width:_720px)]:[font-size:12px] [@media(max-width:_720px)]:[max-width:90%] group/mine"
              }
            >
              Bazı şarkıların atla tuşu olmamalı 🎧
            </div>
            <div
              className={
                "group/bubble [background:#27352b] [color:#d7e5db] [padding:12px_15px] [border-radius:12px_12px_12px_3px] [font-size:12px] [line-height:1.7] [max-width:85%] [overflow-wrap:anywhere] [white-space:pre-wrap] [position:relative] [&[class~='group/mine']]:[align-self:flex-end] [&[class~='group/mine']]:[background:#1b5830] [&[class~='group/mine']]:[color:#d9f6e1] [&[class~='group/mine']]:[border-radius:12px_12px_3px_12px] [&_blockquote]:[margin:0_0_8px] [&_blockquote]:[padding:6px_10px] [&_blockquote]:[border-left:2px_solid_#8ec49a] [&_blockquote]:[background:#0002] [&_blockquote]:[border-radius:3px] [&_blockquote]:[font-size:10px] [&_blockquote]:[color:#bad2c1] [&_blockquote]:[max-height:65px] [&_blockquote]:[overflow:hidden] [@media(max-width:_720px)]:[font-size:12px] [@media(max-width:_720px)]:[max-width:90%]"
              }
            >
              Tam da bunu diyorum! 💚
            </div>
          </div>
          <button
            className={
              "group/primary-button [display:inline-flex] [align-items:center] [justify-content:center] [gap:12px] [background:var(--green)] [color:#07160c] [border:1px_solid_var(--green)] [font-weight:700] [border-radius:8px] [padding:16px_21px] [transition:background_0.2s,_transform_0.2s] [min-height:55px] [&_>_svg:last-child]:[margin-left:19px] [&:hover:not(:disabled)]:[background:#39e775] [&:hover:not(:disabled)]:[transform:translateY(-2px)] [&:hover:not(:disabled)]:[box-shadow:0_5px_30px_#1ed76012] [@media(max-width:_720px)]:[min-width:250px] [@media(max-width:_720px)]:[padding:15px_20px] [@media(max-width:_720px)]:[font-size:13px] [@media(max-width:_720px)]:[min-height:53px] group/full [width:100%] [font-size:12px] [@media(max-width:_720px)]:[width:100%]"
            }
            onClick={() => {
              setPreview(false);
              start();
            }}
          >
            Kendi sohbetini başlat <ArrowRight size={18} />
          </button>
        </Modal>
      )}
    </div>
  );
}

function Modal({
  title,
  onClose,
  children,
}: {
  title: string;
  onClose: () => void;
  children: React.ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    ref.current?.showModal();
    const old = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = old;
    };
  }, []);
  return (
    <dialog
      ref={ref}
      className={
        "group/modal fixed inset-0 m-auto [color:var(--text)] [background:#141c16] [border:1px_solid_#3a4c3e] [border-radius:18px] [width:calc(100%_-_32px)] [max-width:470px] [padding:0] [box-shadow:0_30px_120px_#000a] [max-height:90dvh] [overflow:auto] [&::backdrop]:[background:#040906c9] [&::backdrop]:[backdrop-filter:blur(10px)] [&_h2]:[font-family:\"Manrope_Variable\",_sans-serif] [&_h2]:[font-size:25px] [&_h2]:[letter-spacing:-1px] [&_h2]:[line-height:1.3] [&_h2]:[margin:0_0_12px] [@media(max-width:_720px)]:[&_h2]:[font-size:23px] [@media(max-width:_720px)]:[&_[class~='group/primary-button']]:[min-width:0]"
      }
      onCancel={onClose}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className={
          "group/modal-inner [position:relative] [padding:32px] [@media(max-width:_720px)]:[padding:27px_23px]"
        }
      >
        <button
          className={
            "group/modal-close [position:absolute] [right:15px] [top:15px] group/icon-button [display:grid] [place-items:center] [width:35px] [height:35px] [border-radius:7px] [color:#8fa396] [&:hover]:[background:#26392b] [&:hover]:[color:#c7ebd1]"
          }
          aria-label="Pencereyi kapat"
          onClick={onClose}
        >
          <X size={20} />
        </button>
        <span
          className={
            "group/modal-mark [display:grid] [place-items:center] [border:1px_solid_#3b6846] [border-radius:12px] [color:var(--green)] [background:#203c28] [width:48px] [height:48px] [margin-bottom:23px]"
          }
        >
          <AudioLines size={27} />
        </span>
        <h2>{title}</h2>
        {children}
      </div>
    </dialog>
  );
}
function ChatPanel({
  chat,
  preferences,
  onEnd,
  onRandom,
}: {
  chat: ReturnType<typeof useChat>;
  preferences: Preferences | null;
  onEnd: () => void;
  onRandom: () => void;
}) {
  const [text, setText] = useState(""),
    [quote, setQuote] = useState<Message | null>(null),
    [emoji, setEmoji] = useState(false),
    [sending, setSending] = useState(false),
    [security, setSecurity] = useState(false);
  const bottom = useRef<HTMLDivElement>(null);
  const messageList = useRef<HTMLDivElement>(null);
  const typingTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const typingSent = useRef(false);
  const lastMessageAt = useRef(0);
  useEffect(() => {
    const list = messageList.current;
    if (list) list.scrollTop = list.scrollHeight;
  }, [chat.messages, chat.status]);
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!text.trim() || sending) return;
    if (Date.now() - lastMessageAt.current < 3000) return;
    setSending(true);
    const outgoingText = text.trim();
    const outgoingQuote = quote?.id;
    setText("");
    setQuote(null);
    if (await chat.send(outgoingText, outgoingQuote)) {
      lastMessageAt.current = Date.now();
      setEmoji(false);
      if (typingSent.current) {
        typingSent.current = false;
        void chat.typing(false);
      }
    } else {
      setText(outgoingText);
    }
    setSending(false);
  }
  if (chat.status === "waiting")
    return (
      <section
        className={
          "group/waiting [min-height:660px] [display:flex] [align-items:center] [text-align:center] [flex-direction:column] [justify-content:center] [padding:45px_0] [&_h1]:[font-size:53px] [&_h1]:[margin:23px_0] [&_p]:[color:#8da194] [&_p]:[font-size:13px] [&_p]:[line-height:1.9] [&_[class~='group/eyebrow']]:[margin-top:40px] [@media(max-width:_720px)]:[min-height:620px] [@media(max-width:_720px)]:[padding:50px_0] [@media(max-width:_720px)]:[&_h1]:[font-size:49px] [@media(max-width:_720px)]:[&_p]:[font-size:12px] [@media(max-width:_720px)]:[&_>_[class~='group/small-note']]:[font-size:8px]"
        }
      >
        <div
          className={
            "group/waiting-rings [width:100px] [height:100px] [border:1px_solid_#3c7b4d] [border-radius:50%] [display:grid] [place-items:center] [color:var(--green)] [background:#183c22] [box-shadow:0_0_0_20px_#1ed76008,_0_0_0_40px_#1ed76004] motion-safe:animate-pulse"
          }
        >
          <Radio size={45} />
        </div>
        <div
          className={
            "group/eyebrow [color:#95b09b] [font-size:9px] [font-weight:600] [letter-spacing:1.8px] [display:flex] [align-items:center] [gap:9px] [@media(max-width:_720px)]:[font-size:8px] [@media(max-width:_720px)]:[letter-spacing:1.25px]"
          }
        >
          FREKANSIN ARANIYOR
        </div>
        <h1>
          Bir tesadüfe
          <br />
          <span>az kaldı.</span>
        </h1>
        <p>
          Tercihlerine uyan birinin katılmasını bekliyoruz.
          <br />
          Müziğin çalmaya devam etsin.
        </p>
        <button
          className={
            "group/secondary-button [display:flex] [gap:8px] [align-items:center] [padding:12px_20px] [border:1px_solid_#3b5041] [border-radius:7px] [font-size:12px] [color:#c2d5c8] [margin-top:18px]"
          }
          onClick={() => void chat.end()}
        >
          <X size={16} /> Aramayı iptal et
        </button>
        <p>
          30 saniyede ortak müzik zevkiyle eşleşme bulunamazsa arama otomatik
          olarak rastgeleye geçer. Tanışma tercihlerin korunur.
        </p>
        <button
          className={
            "group/secondary-button [display:flex] [gap:8px] [align-items:center] [padding:12px_20px] [border:1px_solid_#3b5041] [border-radius:7px] [font-size:12px] [color:#c2d5c8] [margin-top:18px]"
          }
          onClick={onRandom}
        >
          Şimdi rastgele eşleş
        </button>
        <span
          className={
            "group/small-note [display:flex] [align-items:center] [gap:7px] [color:#7f9686] [font-size:9px] [line-height:1.8] [margin:22px_0]"
          }
        >
          Bu sekmeyi açık tut. Sohbet başlayınca burada görünecek.
        </span>
      </section>
    );
  return (
    <section
      className={
        "group/chat-layout [display:grid] [grid-template-columns:260px_1fr] [border:1px_solid_#2b3c30] [background:#111813] [margin:34px_0] [border-radius:14px] [min-height:570px] [overflow:hidden] [@media(max-width:_1000px)]:[grid-template-columns:210px_1fr] [@media(max-width:_720px)]:[display:flex] [@media(max-width:_720px)]:[flex-direction:column] [@media(max-width:_720px)]:[margin:22px_0] [@media(max-width:_720px)]:[min-height:0] [@media(max-width:_720px)]:[border-radius:12px]"
      }
    >
      <aside
        className={
          "user-info-panel group/chat-sidebar [@media(max-width:_720px)]:[&_>_p[class~='group/favorite-artists']]:[display:block]! [@media(max-width:_720px)]:[&_>_p[class~='group/favorite-artists']]:[grid-column:1_/_-1] [@media(max-width:_720px)]:[&_>_p[class~='group/favorite-artists']]:[margin:0] [@media(max-width:_720px)]:[&_>_p[class~='group/favorite-artists']]:[font-size:11px] [@media(max-width:_720px)]:[&_>_p[class~='group/favorite-artists']]:[color:#b6d6bf] [@media(max-width:_720px)]:[&_>_p[class~='group/favorite-artists']]:[overflow-wrap:anywhere] [padding:28px_23px] [border-right:1px_solid_#2b3c30] [display:flex] [flex-direction:column] [align-items:center] [text-align:center] [&_[class~='group/eyebrow']]:[font-size:8px] [&_h2]:[font-family:\"Manrope_Variable\",_sans-serif] [&_h2]:[letter-spacing:-0.7px] [&_h2]:[font-size:24px] [&_h2]:[margin:5px_0_10px] [&_>_p]:[font-size:11px] [&_>_p]:[color:#819c8a] [&_>_p]:[line-height:1.8] [&_>_p]:[margin:0_0_25px] [@media(max-width:_1000px)]:[padding:24px_16px] [@media(max-width:_720px)]:[padding:10px_14px] [@media(max-width:_720px)]:[text-align:left] [@media(max-width:_720px)]:[align-items:flex-start] [@media(max-width:_720px)]:[border-right:0] [@media(max-width:_720px)]:[border-bottom:1px_solid_#2b3c30] [@media(max-width:_720px)]:[display:grid] [@media(max-width:_720px)]:[grid-template-columns:1fr_auto] [@media(max-width:_720px)]:[gap:6px] [@media(max-width:_720px)]:[&_>_[class~='group/eyebrow']]:[display:none] [@media(max-width:_720px)]:[&_>_[class~='group/peer-avatar']]:[display:none] [@media(max-width:_720px)]:[&_>_h2]:[display:none] [@media(max-width:_720px)]:[&_>_p:not([class~='group/security-code'])]:[display:none] [@media(max-width:_720px)]:[&_>_[class~='group/security-code']]:[display:block]"
        }
      >
        <span
          className={
            "group/eyebrow [color:#95b09b] [font-size:9px] [font-weight:600] [letter-spacing:1.8px] [display:flex] [align-items:center] [gap:9px] [@media(max-width:_720px)]:[font-size:8px] [@media(max-width:_720px)]:[letter-spacing:1.25px]"
          }
        >
          YENİ BİR HİKÂYE
        </span>
        <div
          className={
            "group/peer-avatar [width:42px] [height:42px] [display:grid] [place-items:center] [border-radius:50%] [background:#294932] [border:1px_solid_#456e4f] [color:#c1edca] [&[class~='group/large']]:[width:85px] [&[class~='group/large']]:[height:85px] [&[class~='group/large']]:[margin:35px_0_18px] [&[class~='group/large']]:[background:radial-gradient(circle_at_30%_30%,_#3a6544,_#183822)] [&[class~='group/large']]:[box-shadow:0_0_0_9px_#2e49342a] group/large"
          }
        >
          <Headphones size={36} />
        </div>
        <h2>{chat.profile.nickname || "Bir yabancı"}</h2>
        <div
          className={
            "group/profile-artists [&_img]:[border-radius:50%] [&_img]:[object-fit:cover] [&_img]:[flex-shrink:0] [width:100%] [display:flex] [flex-direction:column] [gap:8px] [margin:10px_0] [grid-column:1/-1] [&_a]:[display:flex] [&_a]:[gap:10px] [&_a]:[align-items:center] [&_a]:[font-size:12px] [&_a]:[text-align:left] [&_p]:[font-size:11px] [&_p]:[color:#92ad9b]"
          }
        >
          {chat.profile.chosenArtists?.map((a) => (
            <a key={a.id} href={a.url} target="_blank" rel="noreferrer">
              <Image
                unoptimized
                width={40}
                height={40}
                src={a.image || "/icon.svg"}
                alt={a.name}
              />
              <span>{a.name}</span>
            </a>
          ))}
          {chat.profile.chosenArtists?.map((a) => (
            <ArtistCredit key={a.id} artist={a} />
          ))}
          <p>{chat.profile.genres?.join(" · ")}</p>
        </div>
        <p>
          İsim yok. Etiket yok.
          <br />
          Sadece sen ve sohbet.
        </p>
        <button
          className={
            "group/security-button [margin:18px_0] [display:flex] [align-items:center] [gap:6px] [font-size:9px] [color:#86b394] [@media(max-width:_720px)]:[font-size:8px] [@media(max-width:_720px)]:[margin:0]"
          }
          onClick={() => setSecurity(!security)}
        >
          <ShieldCheck size={16} /> Uçtan uca şifreli <ChevronRight size={14} />
        </button>
        {security && (
          <p
            className={
              "group/security-code [font-size:10px]! [&_code]:[display:block] [&_code]:[font-size:12px] [&_code]:[color:#b9e9c7] [&_code]:[margin:9px_0] [&_small]:[font-size:9px] [&_small]:[display:block] [@media(max-width:_720px)]:[grid-column:1/-1] [@media(max-width:_720px)]:[margin:0]! [@media(max-width:_720px)]:[&_code]:[font-size:10px]"
            }
          >
            Güvenlik kodu
            <br />
            <code>{chat.code}</code>
            <small>Bu kodu başka bir güvenilir kanaldan karşılaştırın.</small>
          </p>
        )}
        <div
          className={
            "group/sidebar-bottom [margin-top:auto] [color:#51775c] [padding-top:20px] [&_p]:[font-size:9px] [&_p]:[line-height:1.8] [@media(max-width:_720px)]:[display:none] flex flex-col items-center"
          }
        >
          <Fingerprint size={23} />
          <p>
            Güzel bir anı kalsın.
            <br />
            Mesajlar burada kalmaz.
          </p>
        </div>
      </aside>
      <div
        className={
          "group/chat-window flex h-0 min-h-full min-w-0 flex-col self-stretch [&>div:first-child]:shrink-0 [@media(max-width:_720px)]:[height:calc(100dvh_-_155px)] [@media(max-width:_720px)]:[min-height:440px] [@media(max-width:_720px)]:[max-height:850px]"
        }
      >
        <div
          className={
            "group/chat-header [display:flex] [align-items:center] [justify-content:space-between] [border-bottom:1px_solid_#2b3c30] [padding:18px_21px] [gap:12px] [min-height:65px] [&_>_div]:[display:flex] [&_>_div]:[gap:9px] [&_>_div]:[align-items:center] [&_>_div]:[min-width:0] [&_strong]:[font-size:12px] [&_strong]:[white-space:nowrap] [@media(max-width:_720px)]:[padding:13px] [@media(max-width:_720px)]:[min-height:55px] [@media(max-width:_720px)]:[&_strong]:[font-size:11px]"
          }
        >
          <div>
            <span
              className={
                "group/online-indicator [width:6px] [height:6px] [background:var(--green)] [display:inline-block] [border-radius:50%] [box-shadow:0_0_9px_#1ed76022]"
              }
            />
            <strong>{chat.profile.nickname || "Bir yabancı"}</strong>
            <span
              className={
                "group/chat-header-caption [font-size:9px] [color:#7f9b88] [max-width:155px] [overflow:hidden] [text-overflow:ellipsis] [white-space:nowrap] [@media(max-width:_1000px)]:[display:none]"
              }
            >
              {chat.artist}
            </span>
          </div>
          <button
            className={
              "group/end-button [display:flex] [gap:7px] [align-items:center] [color:#b2c1b7] [font-size:10px] [border:1px_solid_#3d4c42] [border-radius:5px] [padding:8px] [white-space:nowrap] [&:hover]:[background:#4a2c2c] [&:hover]:[color:#f1cece] [@media(max-width:_720px)]:[font-size:9px] [@media(max-width:_720px)]:[padding:7px]"
            }
            onClick={() => void onEnd()}
          >
            Sohbeti bitir <X size={15} />
          </button>
        </div>
        <div
          ref={messageList}
          className={
            "group/message-list min-h-0 [flex:1] [overflow:auto] [padding:20px] [scrollbar-width:thin] [scrollbar-color:#324939_transparent] [@media(max-width:_720px)]:[padding:14px]"
          }
          aria-live="polite"
          aria-label="Sohbet mesajları"
        >
          <div
            className={
              "group/chat-start [display:flex] [align-items:center] [flex-direction:column] [text-align:center] [color:#729b7e] [padding:23px_0_30px] [font-size:10px] [gap:10px] [&_strong]:[color:#bbd6c3] [&_strong]:[font-weight:500] [&_strong]:[font-size:12px] [&_p]:[margin:0] [&_p]:[font-size:10px] [@media(max-width:_720px)]:[padding:15px_0_25px]"
            }
          >
            <LockKeyhole size={19} />
            <strong>Aynı ana denk geldiniz.</strong>
            <p>Bir merhaba, bazen bir şarkı kadar iyi gelir.</p>
          </div>
          {chat.messages.map((message) => (
            <div
              key={message.id}
              className={
                "group/message-row [display:flex] [flex-direction:column] [align-items:flex-start] [margin:8px_0] [&[class~='group/own']]:[align-items:flex-end]" +
                (message.mine ? " group/own" : "")
              }
            >
              <div
                className={
                  "group/bubble [background:#27352b] [color:#d7e5db] [padding:12px_15px] [border-radius:12px_12px_12px_3px] [font-size:12px] [line-height:1.7] [max-width:85%] [overflow-wrap:anywhere] [white-space:pre-wrap] [position:relative] [&[class~='group/mine']]:[align-self:flex-end] [&[class~='group/mine']]:[background:#1b5830] [&[class~='group/mine']]:[color:#d9f6e1] [&[class~='group/mine']]:[border-radius:12px_12px_3px_12px] [&_blockquote]:[margin:0_0_8px] [&_blockquote]:[padding:6px_10px] [&_blockquote]:[border-left:2px_solid_#8ec49a] [&_blockquote]:[background:#0002] [&_blockquote]:[border-radius:3px] [&_blockquote]:[font-size:10px] [&_blockquote]:[color:#bad2c1] [&_blockquote]:[max-height:65px] [&_blockquote]:[overflow:hidden] [@media(max-width:_720px)]:[font-size:12px] [@media(max-width:_720px)]:[max-width:90%]" +
                  (message.mine ? " group/mine" : "")
                }
              >
                {message.quote && (
                  <blockquote>
                    {chat.messages.find((m) => m.id === message.quote)?.text ||
                      "Önceki mesaj"}
                  </blockquote>
                )}
                <span>{message.text}</span>
                {Object.keys(message.reactions).length > 0 && (
                  <div
                    className={
                      "group/reactions [display:flex] [gap:5px] [margin-top:7px] [&_span]:[padding:0_4px] [&_span]:[background:#0003] [&_span]:[border-radius:8px]"
                    }
                  >
                    {Object.entries(message.reactions).map(([id, reaction]) => (
                      <span key={id}>{reaction}</span>
                    ))}
                  </div>
                )}
              </div>
              <div
                className={
                  "group/message-tools [display:flex] [gap:1px] [margin-top:3px] [&_button]:[height:26px] [&_button]:[min-width:26px] [&_button]:[display:grid] [&_button]:[place-items:center] [&_button]:[color:#8aa391] [&_button]:[font-size:12px] [&_button]:[border-radius:5px] [&_button:hover]:[background:#284b33]"
                }
              >
                <button
                  aria-label="Mesajı alıntıla"
                  onClick={() => setQuote(message)}
                >
                  <Reply size={14} />
                </button>
                {["💚", "😂", "🔥"].map((value) => (
                  <button
                    aria-label={`${value} tepkisi ekle`}
                    key={value}
                    onClick={() => void chat.react(message.id, value)}
                  >
                    {value}
                  </button>
                ))}
              </div>
            </div>
          ))}
          <div ref={bottom} />
          {chat.peerTyping && (
            <div className="typing-indicator">
              <span /> <span /> <span /> <em>yazıyor</em>
            </div>
          )}
        </div>
        <div
          className={
            "group/composer-area [flex:0_0_auto] [padding:13px_18px_10px] [border-top:1px_solid_#293b2f] [@media(max-width:_720px)]:[padding:10px]"
          }
        >
          <div className="chat-feature-row">
            <ChatActivities key={chat.roomId} chat={chat} />
            <MusicQuiz chat={chat} preferences={preferences} />
          </div>
          {quote && (
            <div
              className={
                "group/quote-preview [display:flex] [align-items:center] [gap:10px] [font-size:11px] [padding:0_4px_12px] [color:#99b7a3] [&_>_span]:[overflow:hidden] [&_>_span]:[text-overflow:ellipsis] [&_>_span]:[white-space:nowrap] [&_>_span]:[flex:1]"
              }
            >
              <Reply size={15} />
              <span>{quote.text}</span>
              <button
                aria-label="Alıntıyı kaldır"
                onClick={() => setQuote(null)}
              >
                <X size={15} />
              </button>
            </div>
          )}
          {emoji && (
            <div
              className={
                "group/emoji-picker [display:flex] [gap:3px] [flex-wrap:wrap] [padding-bottom:10px] [&_button]:[font-size:20px] [&_button]:[width:32px] [&_button]:[height:32px] [&_button]:[border-radius:5px] [&_button:hover]:[background:#304c38]"
              }
            >
              {["💚", "😂", "🔥", "✨", "🎵", "👀", "🎧", "😊", "🙌", "🫶"].map(
                (value) => (
                  <button
                    key={value}
                    aria-label={`${value} ekle`}
                    onClick={() => setText((t) => (t + value).slice(0, 2000))}
                  >
                    {value}
                  </button>
                ),
              )}
            </div>
          )}
          <form
            className={
              "group/composer [display:flex] [width:100%] [height:48px] [min-height:48px] [align-items:center] [gap:8px] [background:#1c2a21] [border:1px_solid_#3c5344] [padding:6px] [border-radius:9px] [&_input]:[background:none] [&_input]:[border:0] [&_input]:[color:#d8eddf] [&_input]:[min-width:0] [&_input]:[flex:1] [&_input]:[font-size:12px] [&_input]:[height:30px] [&_input]:[padding:4px_0] [&_input::placeholder]:[color:#749080] [&_input:focus]:[outline:none] [&:focus-within]:[border-color:#6a9d79] [@media(max-width:_720px)]:[height:46px] [@media(max-width:_720px)]:[min-height:46px] [@media(max-width:_720px)]:[&_input]:[font-size:16px]"
            }
            onSubmit={submit}
          >
            <button
              type="button"
              className={
                "group/icon-button [display:grid] [place-items:center] [width:35px] [height:35px] [border-radius:7px] [color:#8fa396] [&:hover]:[background:#26392b] [&:hover]:[color:#c7ebd1]"
              }
              aria-label="Emoji seç"
              aria-expanded={emoji}
              onClick={() => setEmoji(!emoji)}
            >
              <Smile size={21} />
            </button>
            <input
              aria-label="Mesajın"
              placeholder="Bir merhaba bırak…"
              value={text}
              maxLength={2000}
              onChange={(e) => {
                setText(e.target.value);
                if (!typingSent.current) {
                  typingSent.current = true;
                  void chat.typing(true);
                }
                if (typingTimer.current) clearTimeout(typingTimer.current);
                typingTimer.current = setTimeout(() => {
                  typingSent.current = false;
                  void chat.typing(false);
                }, 900);
              }}
              autoComplete="off"
            />
            <button
              className={
                "group/send-button [width:35px] [height:35px] [flex:0_0_35px] [display:grid] [place-items:center] [border-radius:6px] [background:var(--green)] [color:#082613]"
              }
              disabled={!text.trim() || sending}
              aria-label="Mesaj gönder"
            >
              <Send size={19} />
            </button>
          </form>
          <div
            className={
              "group/composer-note [display:flex] [align-items:center] [justify-content:center] [gap:4px] [color:#5f7d69] [font-size:8px] [margin-top:8px] [&_>_span]:[margin-left:auto] [@media(max-width:_720px)]:[font-size:7px]"
            }
          >
            <LockKeyhole size={10} /> Sohbet bittiğinde mesajlar silinir.
            <span>{text.length}/2000</span>
          </div>
        </div>
      </div>
    </section>
  );
}
