import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import styles from "./Landing.module.css";
import { ApproachScene } from "@/components/ApproachScene";
import { PosterWindow, PosterLabel } from "@/components/PosterWindow";

/** Acilis sahnesi sekme basina bir kez oynar. */
const INTRO_KEY = "iims:intro-v1";

/**
 * Sahne oynatilsin mi?
 *
 * HAYIR olan iki durum: kullanici hareketi azaltmayi secmisse (sahne tamamen
 * dekoratif oldugu icin hic calismaz) ve bu sekmede zaten gosterildiyse.
 * Ikisinde de sayfada eksik kalan bir sey olmaz; sahne hicbir bilgi tasimaz.
 */
function shouldPlayIntro(): boolean {
  if (typeof window === "undefined") return false;
  if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return false;
  try {
    return window.sessionStorage.getItem(INTRO_KEY) !== "1";
  } catch {
    // Depolama kapaliysa (gizli sekme/politika) sahne yine oynar, sorun degil.
    return true;
  }
}

/*
 * Afis sahnesinin kendi en-boy orani 900x560 (~1.607). Ekran bundan genisse
 * `slice` ile doldurulur (harfler kenardan tasar - afis karakteri); dar ve
 * uzunsa `meet` ile tamami sigdirilir. Telefonda `slice` "BAUN"un yalnizca
 * ortasini birakiyor, kelime okunmaz oluyordu.
 */
const WIDE = "(min-aspect-ratio: 900/560)";

function useWideViewport(): boolean {
  const [wide, setWide] = useState(
    () => typeof window !== "undefined" && (window.matchMedia?.(WIDE).matches ?? true),
  );

  useEffect(() => {
    const mq = window.matchMedia?.(WIDE);
    if (!mq) return;
    const onChange = (e: MediaQueryListEvent) => setWide(e.matches);
    setWide(mq.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  return wide;
}

function markIntroSeen() {
  try {
    window.sessionStorage.setItem(INTRO_KEY, "1");
  } catch {
    /* depolama yoksa yok sayilir */
  }
}

/**
 * Karsilama ekrani (`/`).
 *
 * YALNIZCA AFIS: tum ekrani kaplayan koyu murekkep alan, icinden kesilmis BAUN
 * harf pencereleri ve kose etiketleri. Baslik, demo aciklamasi ve rol kartlari
 * bu ekranda DEGIL, `/giris` ekranindadir (kullanici istegi).
 *
 * Onunde, ilk acilista bir kez, evrenden Balikesir'e yaklasan dekoratif bir
 * sahne oynar (ApproachScene). Sahne atlanabilir, hareket azaltmada hic
 * calismaz ve hicbir bilgi tasimaz.
 *
 * DURUSTLUK: afisin sag alt etiketi "DEMO - sentetik veri - karar vermez"
 * yazar; uyarinin TAM metni ise rol secilmeden once `/giris` ekraninda durur.
 */
export function Landing() {
  const [intro, setIntro] = useState(shouldPlayIntro);
  const wide = useWideViewport();

  const endIntro = useCallback(() => {
    markIntroSeen();
    setIntro(false);
  }, []);

  return (
    <div className={styles.page}>
      {/*
        Gorsel bir baslik yok (ekranda afisten baska sey olmayacak), ama belge
        yapisi basliksiz kalmasin: ekran okuyucu icin gizli h1.
      */}
      <h1 className="sr-only">Akıllı Staj Süreç Yönetim Sistemi — karşılama ekranı</h1>

      <PosterWindow
        letters="BAUN"
        tone="ink"
        ariaLabel="BAUN — Akıllı Staj Süreç Yönetim Sistemi"
        topLabel={<PosterLabel title="Akıllı Staj" note="Süreç Yönetim Sistemi" />}
        bottomLabel={<PosterLabel title="DEMO" note="sentetik veri · karar vermez" />}
        fit={wide ? "slice" : "meet"}
        className={styles.poster}
      />

      {/*
        Tek giris noktasi. Sahne oynarken sekme sirasindan cikarilir (ustte
        gorunmeyen bir baglantiya odak gitmesin); ekran okuyucudan GIZLENMEZ,
        cunku sahne dekoratiftir ve kimseyi bekletmemelidir.
      */}
      <div className={styles.enter}>
        <Link to="/giris" className={styles.enterLink} tabIndex={intro ? -1 : undefined}>
          Görünüm seçimine geç <span aria-hidden="true">→</span>
        </Link>
      </div>

      {intro && <ApproachScene onDone={endIntro} />}
    </div>
  );
}
