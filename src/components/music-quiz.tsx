"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { Brain, Check, Clock3, Play, Send } from "lucide-react";
import type { Preferences, useChat } from "@/lib/use-chat";
import { FeatureModal } from "./feature-modal";
type Track = {
  title: string;
  artist: string;
  url: string;
  preview: string;
  cover?: string;
};
export function MusicQuiz({
  chat,
  preferences,
}: {
  chat: ReturnType<typeof useChat>;
  preferences: Preferences | null;
}) {
  const audioRef = useRef<HTMLAudioElement>(null),
    [tracks, setTracks] = useState<Track[]>([]),
    [approved, setApproved] = useState(false),
    [answer, setAnswer] = useState(""),
    [seconds, setSeconds] = useState(30),
    [sent, setSent] = useState(false),
    [loading, setLoading] = useState(false),
    [error, setError] = useState(""),
    [round, setRound] = useState(0),
    [seed, setSeed] = useState(() => crypto.randomUUID()),
    [quizSeen, setQuizSeen] = useState(false),
    [open, setOpen] = useState(false);
  const lastReset = chat.activities.reduce(
    (last, event, index) => (event.value.type === "quiz-reset" ? index : last),
    -1,
  );
  const sessionActivities = chat.activities.slice(lastReset + 1);
  const mine = sessionActivities.some(
      (e) => e.mine && e.value.type === "quiz-approve",
    ),
    peer = sessionActivities.some(
      (e) => !e.mine && e.value.type === "quiz-approve",
    ),
    started = mine && peer;
  const answers = chat.activities
    .slice(lastReset + 1)
    .filter((e) => e.value.type === "quiz-answer");
  const roundAnswers = answers.filter(
    (e) => Number(e.value.round || 0) === round,
  );
  const answered = roundAnswers.length >= 2;
  const current = tracks[round];
  const artistIds = useMemo(
    () =>
      [
        ...(preferences?.chosenArtists || []),
        ...(chat.profile.chosenArtists || []),
      ]
        .map((a) => a.id)
        .filter((id, i, a) => a.indexOf(id) === i)
        .slice(0, 8),
    [preferences, chat.profile.chosenArtists],
  );
  useEffect(() => {
    queueMicrotask(() => {
      setSeconds(30);
      setSent(false);
      setAnswer("");
    });
  }, [round]);
  useEffect(() => {
    if (lastReset < 0) return;
    queueMicrotask(() => {
      setTracks([]);
      setRound(0);
      setApproved(false);
      setSent(false);
      setAnswer("");
      setSeconds(30);
    });
  }, [lastReset]);
  useEffect(() => {
    if (!started || !current) return;
    void audioRef.current?.play().catch(() => undefined);
  }, [started, current]);
  useEffect(() => {
    if (!started || tracks.length) return;
    let cancelled = false;
    queueMicrotask(() => setLoading(true));
    fetch("/api/quiz", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        room: chat.roomId,
        artists: [
          ...(preferences?.chosenArtists || []).slice(0, 5),
          ...(chat.profile.chosenArtists || []).slice(0, 5),
        ].map((a) => a.name),
        genres: [
          ...(preferences?.genres || []),
          ...(chat.profile.genres || []),
        ],
        seed,
      }),
    })
      .then((r) => r.json())
      .then((d) => {

        if (!cancelled) setTracks(Array.isArray(d.tracks) ? d.tracks : []);
      })
      .catch(() => setError("Quiz şarkıları alınamadı."))
      .finally(() => setLoading(false));
    return () => {
      cancelled = true;
    };
  }, [
    started,
    artistIds,
    tracks.length,
    preferences?.genres,
    chat.profile.genres,
    preferences?.chosenArtists,
    chat.profile.chosenArtists,
    chat.roomId,
    seed,
  ]);
  useEffect(() => {
    if (!started || !current || sent) return;
    const timer = setInterval(
      () =>
        setSeconds((s) => {
          if (s <= 1) {
            clearInterval(timer);
            return 0;
          }
          return s - 1;
        }),
      1000,
    );
    return () => clearInterval(timer);
  }, [started, current, sent]);
  useEffect(() => {
    if (!answered || round >= tracks.length - 1) return;
    const timer = window.setTimeout(() => setRound((value) => value + 1), 5000);
    return () => window.clearTimeout(timer);
  }, [answered, round, tracks.length]);
  async function approve() {
    setApproved(true);
    await chat.activity({ type: "quiz-approve" });
  }
  async function submit() {
    if (!answer.trim() || !current) return;
    setSent(true);
    await chat.activity({
      type: "quiz-answer",
      round,
      answer: answer.trim().slice(0, 120),
      track: current.title,
    });
  }
  async function resetQuiz() {
    await chat.activity({ type: "quiz-reset" });
    setTracks([]);
    setRound(0);
    setApproved(false);
    setAnswer("");
    setSent(false);
    setSeconds(30);
    setSeed(crypto.randomUUID());
  }
  if (!tracks.length && started && !loading)
    return (
      <div className="quiz-empty">
        Bu eşleşme için Deezer’da uygun önizleme bulunamadı.
      </div>
    );
  return (
    <>
      <button
        className="quiz-launch"
        onClick={() => {
          setQuizSeen(true);
          setOpen(true);
        }}
      >
        <Brain size={16} />
        <span>
          <b className="quiz-launch-title">
            Müzik hafızası
            {chat.activities.some(
              (event) => !event.mine && event.value.type === "quiz-approve",
            ) &&
              !quizSeen && <i className="activity-count-badge">1</i>}
          </b>
          <small>{started ? "Quiz hazır" : "İki onayla başlar"}</small>
        </span>
        <Play size={14} />
      </button>
      {open && (
        <FeatureModal title="Müzik hafızası" onClose={() => setOpen(false)}>
          <section className="quiz-card">
            {error && <p className="quiz-error">{error}</p>}
            <div className="quiz-heading">
              <Brain size={20} />
              <div>
                <strong>Müzik hafızası</strong>
                <small>
                  İkiniz de onaylarsa 10 şarkılık müzik hafızası başlar
                </small>
              </div>
            </div>
            {!started ? (
              <div className="quiz-approval">
                <p>
                  Ortak sanatçı seçimlerinden karışık bir quiz hazırlayalım.
                  Hazır olduğunda onayla.
                </p>
                <button onClick={() => void approve()} disabled={approved}>
                  {approved ? (
                    <>
                      <Check size={15} /> Karşı taraf bekleniyor
                    </>
                  ) : (
                    "Quiz’e katıl"
                  )}
                </button>
                <span>
                  {mine
                    ? "Sen onayladın · karşı tarafın seçimi bekleniyor"
                    : "İki onay gerekli"}
                </span>
              </div>
            ) : loading ? (
              <p className="quiz-loading">Şarkılar seçiliyor…</p>
            ) : (
              current && (
                <div className="quiz-round">
                  <audio
                    ref={audioRef}
                    className="quiz-audio"
                    src={current.preview}
                    controls
                    preload="none"
                    onTimeUpdate={(event) => {
                      if (event.currentTarget.currentTime >= 30) {
                        event.currentTarget.pause();
                        setSeconds(0);
                      }
                    }}
                  />
                  <div className="quiz-timer">
                    <Clock3 size={15} />
                    <b>00:{String(seconds).padStart(2, "0")}</b>
                    <div>
                      <i style={{ width: `${(seconds / 30) * 100}%` }} />
                    </div>
                  </div>
                  {answered ? (
                    <div className="quiz-result">
                      <strong>Quiz sonucu</strong>
                      <p>
                        Doğru cevap: <b>{current.title}</b> — {current.artist}
                      </p>
                      {roundAnswers.map((item, i) => (
                        <span key={i}>
                          {item.mine ? "Sen" : "Karşı taraf"}:{" "}
                          {String(item.value.answer)}
                        </span>
                      ))}
                      {round < tracks.length - 1 && (
                        <small>Sonraki tur 5 saniye içinde başlayacak.</small>
                      )}
                      {round === tracks.length - 1 && (
                        <button
                          className="quiz-again"
                          onClick={() => void resetQuiz()}
                        >
                          Yeni bir quiz başlat
                        </button>
                      )}
                    </div>
                  ) : !sent ? (
                    <div className="quiz-answer">
                      <input
                        value={answer}
                        onChange={(e) => setAnswer(e.target.value)}
                        placeholder="Şarkıyı tahmin et…"
                        maxLength={120}
                      />
                      <button
                        onClick={() => void submit()}
                        disabled={!answer.trim()}
                      >
                        <Send size={16} /> Tahmin et
                      </button>
                    </div>
                  ) : (
                    <p className="quiz-sent">
                      Tahminin gönderildi. Karşı tarafın cevabı bekleniyor.
                    </p>
                  )}
                </div>
              )
            )}
          </section>
        </FeatureModal>
      )}
    </>
  );
}
