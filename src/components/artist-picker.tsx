"use client";
import { useEffect, useId, useState } from "react";
import { ArtistCredit } from "./artist-credit";
import Image from "next/image";
import { cleanArtists, type Artist } from "@/lib/music";
export function ArtistPicker({
  value,
  onChange,
}: {
  value: Artist[];
  onChange: (v: Artist[]) => void;
}) {
  const [query, setQuery] = useState(""),
    [retry, setRetry] = useState(0),
    [results, setResults] = useState<Artist[]>([]),
    [error, setError] = useState(""),
    [loading, setLoading] = useState(false),
    [open, setOpen] = useState(false),
    [active, setActive] = useState(-1);
  const id = useId();
  useEffect(() => {
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      setResults([]);
      setError("");
      setActive(-1);
      if (query.trim().length < 2) {
        setLoading(false);
        return;
      }
      setLoading(true);
      try {
        const response = await fetch(
          `/api/artists?q=${encodeURIComponent(query.trim())}`,
          { signal: controller.signal },
        );
        const data = await response.json();
        if (!response.ok) throw new Error(data.error);
        if (!controller.signal.aborted) setResults(cleanArtists(data.artists));
      } catch (e) {
        if (!controller.signal.aborted)
          setError(e instanceof Error ? e.message : "Arama başarısız.");
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }, 650);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [query, retry]);
  const options = results.filter((a) => !value.some((v) => v.id === a.id));
  function select(a: Artist) {
    if (value.length >= 8) return;
    onChange([...value, a]);
    setQuery("");
    setResults([]);
    setOpen(false);
  }
  return (
    <div data-ui="artist-picker">
      <label htmlFor={id}>Dinlediğin sanatçılar · en fazla 8</label>
      <input
        id={id}
        role="combobox"
        aria-autocomplete="list"
        aria-expanded={open}
        aria-controls={`${id}-list`}
        aria-activedescendant={active >= 0 ? `${id}-${active}` : undefined}
        value={query}
        maxLength={80}
        placeholder="Sanatçı ara, listeden seç…"
        autoComplete="off"
        disabled={value.length >= 8}
        onFocus={() => setOpen(true)}
        onBlur={() => setOpen(false)}
        onChange={(e) => {
          setQuery(e.target.value);
          setOpen(true);
          setActive(-1);
          setResults([]);
        }}
        onKeyDown={(e) => {
          if (e.key === "Escape") setOpen(false);
          if (e.key === "ArrowDown") {
            e.preventDefault();
            setOpen(true);
            setActive((i) => Math.min(i + 1, options.length - 1));
          }
          if (e.key === "ArrowUp") {
            e.preventDefault();
            setActive((i) => Math.max(0, i - 1));
          }
          if (e.key === "Enter") {
            e.preventDefault();
            if (open && options[active]) select(options[active]);
          }
        }}
      />
      {open && query.trim().length >= 2 && (
        <div data-ui="artist-dropdown">
          <div role="status">
            {loading
              ? "Aranıyor…"
              : error || (!options.length ? "Sonuç bulunamadı." : "")}
          </div>
          {error && (
            <button
              type="button"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => setRetry((n) => n + 1)}
            >
              Tekrar ara
            </button>
          )}
          <div id={`${id}-list`} role="listbox" aria-label="Sanatçı sonuçları">
            {options.map((a, i) => (
              <button
                id={`${id}-${i}`}
                role="option"
                aria-selected={active === i}
                type="button"
                key={a.id}
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => select(a)}
              >
                <Image
                  unoptimized
                  width={42}
                  height={42}
                  src={a.image || "/icon.svg"}
                  alt=""
                />
                <span>
                  {a.name}
                  <small>{a.description || "Deezer sanatçısı"}</small>
                </span>
                <span>+</span>
              </button>
            ))}
          </div>
        </div>
      )}
      {open && options.map((a) => <ArtistCredit key={a.id} artist={a} />)}
      <div data-ui="selected-artists">
        {value.map((a) => (
          <div key={a.id}>
            <Image
              unoptimized
              width={36}
              height={36}
              src={a.image || "/icon.svg"}
              alt=""
            />
            <span>{a.name}</span>
            <button
              type="button"
              aria-label={`${a.name} seçimini kaldır`}
              onClick={() => onChange(value.filter((v) => v.id !== a.id))}
            >
              ×
            </button>
          </div>
        ))}
      </div>
      {value.map((a) => (
        <ArtistCredit key={a.id} artist={a} />
      ))}
      <small>
        Yalnızca listeden seçilen sanatçılar eklenir. Ortak sanatçı öncelikli,
        ortak tür ikinci sıradadır.
      </small>
    </div>
  );
}
