import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import styles from "./Landing.module.css";
import { ApproachScene } from "@/components/ApproachScene";
import { PosterWindow, PosterLabel } from "@/components/PosterWindow";
import { RULE_PACK_VERSION } from "@/mock/audit";
import { BALIKESIR } from "@/lib/geo";
import { rulePackRevision } from "@/lib/rulepack";

/** Acilis sahnesi sekme basina bir kez oynar. */
const INTRO_KEY = "iims:intro-v1";

/**
 * Sahne oynatilsin mi?
 *
 * HAYIR olan iki durum: kullanici hareketi azaltmayi secmisse (sahne tamamen
 * dekoratif oldugu icin hic calismaz) ve bu sekmede zaten gosterildiyse.
 * Ikisinde de sayfada eksik kalan bir sey olmaz; sahne hicbir bilgi tasimaz.
 */
/** Kullanici hareketi azaltmis mi? */
function prefersReducedMotion(): boolean {
  if (typeof window === "undefined") return false;
  return window.matchMedia?.("(prefers-reduced-motion: reduce)").matches === true;
}

/**
 * Sahne bu ziyarette gosterilsin mi?
 *
 * Hareket azaltmada ARTIK atlanmaz: sahne STATIK tek kare olarak gosterilir
 * (bkz. ApproachScene `staticFrame`). Hicbir sey kipirdamaz, ama hareketi
 * kapatan kullanici da sahnenin ne anlattigini gorur.
 */
function shouldPlayIntro(): boolean {
  if (typeof window === "undefined") return false;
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
  const revision = rulePackRevision(RULE_PACK_VERSION);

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
        fit={wide ? "slice" : "meet"}
        className={styles.poster}
      />

      {/*
        Blueprint izgarasi: teknik pafta dokusu. Afisin UZERINDE ama cok dusuk
        opaklikta durur; harf pencerelerinin acik yuzeylerinde de okunur kalsin
        diye iki ayri renk kullanilir. Tamamen dekoratif.
      */}
      <div className={styles.blueprint} aria-hidden="true" />

      {/*
        Kenar olcu cizgileri. Yazilan olcu GERCEK: afis sahnesinin kendi
        koordinat sistemi 900x560'tir (CampusScene viewBox). Ekran pikseli ya
        da uydurma bir deger degildir.
      */}
      <div className={`${styles.dim} ${styles.dimTop}`} aria-hidden="true">
        <span className={styles.dimLabel}>900</span>
      </div>
      <div className={`${styles.dim} ${styles.dimLeft}`} aria-hidden="true">
        <span className={styles.dimLabel}>560</span>
      </div>

      {/*
        HUD cercevesi: acilis sahnesinin nisangah dili burada da surer, boylece
        sahne bittiginde kadraj degismiyormus gibi olur. Tamamen dekoratif.
      */}
      <div className={styles.frame} aria-hidden="true">
        <i className={`${styles.corner} ${styles.tl}`} />
        <i className={`${styles.corner} ${styles.tr}`} />
        <i className={`${styles.corner} ${styles.bl}`} />
        <i className={`${styles.corner} ${styles.br}`} />
        <i className={`${styles.tick} ${styles.tickTop}`} />
        <i className={`${styles.tick} ${styles.tickBottom}`} />
        <i className={`${styles.tick} ${styles.tickLeft}`} />
        <i className={`${styles.tick} ${styles.tickRight}`} />
      </div>

      {/*
        Sol alt okuma sahnenin son fazina baglanir (Balikesir = "uc dugum").
        Koordinat projenin kendi kaba, dekoratif verisinden gelir (lib/geo.ts);
        konum servisi ya da olcum DEGILDIR, bu yuzden aria-hidden.
      */}
      <p className={styles.hudBottomLeft} aria-hidden="true">
        <span className={styles.hudValue}>Balıkesir · uç düğüm</span>
        <span className={styles.hudKey}>
          {BALIKESIR[0].toFixed(2)}° D · {BALIKESIR[1].toFixed(2)}° K
        </span>
      </p>

      {/*
        ANTET KUTUSU (muhendislik paftasi basligi).
        Her satir GERCEK bir degerdir: proje adi, calisan kural paketinin
        surumu ve o surumun ICINDEN okunan revizyon tarihi. Tarih
        ayristirilamazsa satir hic gosterilmez - tahmini tarih yazilmaz.
        Son satir demo uyarisini tasir, bu yuzden ekran okuyucudan gizlenmez;
        afisin ALT kose etiketi bu yuzden kaldirildi - ayni cumle sag alt
        kosede iki kez yazilmasin diye (ve ikisi ust uste binerdi).
      */}
      <dl className={styles.titleBlock}>
        <div className={styles.tbRow}>
          <dt className={styles.tbKey}>Proje</dt>
          <dd className={styles.tbVal}>Akıllı Staj — Süreç Yönetim Sistemi</dd>
        </div>
        <div className={styles.tbRow}>
          <dt className={styles.tbKey}>Kural paketi</dt>
          <dd className={styles.tbVal}>{RULE_PACK_VERSION}</dd>
        </div>
        {revision && (
          <div className={styles.tbRow}>
            <dt className={styles.tbKey}>Revizyon</dt>
            <dd className={styles.tbVal}>{revision}</dd>
          </div>
        )}
        <div className={`${styles.tbRow} ${styles.tbWarn}`}>
          <dt className={styles.tbKey}>Demo</dt>
          <dd className={styles.tbVal}>sentetik veri · karar vermez</dd>
        </div>
      </dl>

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

      {intro && <ApproachScene onDone={endIntro} staticFrame={prefersReducedMotion()} />}
    </div>
  );
}
