"use client";

import { useEffect } from "react";

export default function ErrorPage({
  error,
  retry,
}: {
  error: unknown;
  retry: () => void;
}) {
  useEffect(() => {
    console.error("Müzikleşme ekran hatası:", error);
  }, [error]);
  const message =
    error instanceof Error && error.message
      ? error.message
      : "Beklenmeyen bir ekran hatası oluştu.";
  return (
    <main data-ui="shell waiting" role="alert">
      <div data-ui="eyebrow">SOHBET GÖRÜNTÜLENEMEDİ</div>
      <h1>Bir hata oluştu.</h1>
      <p>
        Sohbet ekranı yüklenemedi. Tekrar deneyebilir veya sayfayı
        yenileyebilirsin.
      </p>
      <p style={{ overflowWrap: "anywhere", maxWidth: 640 }}>{message}</p>
      <button data-ui="primary-button" onClick={retry}>
        Tekrar dene
      </button>
    </main>
  );
}
