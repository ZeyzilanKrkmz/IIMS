import { AnimatePresence, motion, useReducedMotion } from "motion/react";

export interface TextDisperseProps {
  /** Gosterilecek metin; `null` oldugunda dagilarak kaybolur. */
  text: string | null;
  className?: string;
  /** Dagilmanin yonu: her karakter bu yone dogru savrulur. */
  direction?: "up" | "down";
}

/**
 * Bir oge silindiginde / kapatildiginda metin karakterleri hafifce buyuyerek,
 * bulaniklasarak ve yon degistirerek dagilip kaybolur.
 *
 * Her karakter kendi gecikmesiyle savrulur, bu yuzden metin tek parca halinde
 * degil soldan saga dagilir. Bulaniklik `filter` ile yapilir; bu GPU'da
 * pahali olabildigi icin yalnizca CIKIS aninda ve kisa sureyle uygulanir.
 *
 * Erisilebilirlik: dagilan metin `aria-hidden`; gercek metin tek parca olarak
 * ayrica sunulur, yani ekran okuyucu karakterleri tek tek okumaz.
 * `prefers-reduced-motion` altinda metin dagilmadan kaybolur.
 */
export function TextDisperse({ text, className, direction = "up" }: TextDisperseProps) {
  const reduced = useReducedMotion();
  const sign = direction === "up" ? -1 : 1;

  return (
    <span className={className} style={{ display: "inline-block", position: "relative" }}>
      <AnimatePresence mode="wait">
        {text !== null && (
          <motion.span key={text} style={{ display: "inline-block" }}>
            <span className="sr-only">{text}</span>
            <span aria-hidden="true" style={{ display: "inline-block" }}>
              {Array.from(text).map((ch, i) => (
                <motion.span
                  key={`${i}-${ch}`}
                  style={{ display: "inline-block", whiteSpace: "pre" }}
                  initial={reduced ? false : { opacity: 0, y: sign * -6, filter: "blur(4px)" }}
                  animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
                  exit={
                    reduced
                      ? { opacity: 0 }
                      : {
                          opacity: 0,
                          scale: 1.35,
                          y: sign * 14,
                          x: (i % 2 === 0 ? 1 : -1) * (4 + i),
                          filter: "blur(6px)",
                        }
                  }
                  transition={
                    reduced
                      ? { duration: 0 }
                      : { duration: 0.34, delay: i * 0.018, ease: "easeOut" }
                  }
                >
                  {ch}
                </motion.span>
              ))}
            </span>
          </motion.span>
        )}
      </AnimatePresence>
    </span>
  );
}
