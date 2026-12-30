import { useState } from "react";
import { motion, useReducedMotion } from "motion/react";
import styles from "./SendRouteButton.module.css";

export type SendState = "ready" | "sending" | "success" | "error";

export interface SendResult {
  ok: boolean;
  /** Kullaniciya gosterilecek gercek sonuc mesaji. */
  message: string;
}

export interface SendRouteButtonProps {
  label: string;
  /** Bekleyen durumda gosterilecek aciklama. */
  idleHint?: string;
  /** Gercek gonderim. Sonucu SUNUCU belirler; burada uydurulmaz. */
  onSend: () => Promise<SendResult>;
  disabled?: boolean;
}

/**
 * Rota temali gonderme kontrolu (docs/DESIGN.md s.8/s.10).
 *
 * DURUSTLUK SOZLESMESI (s.1.6): `success` durumu YALNIZCA `onSend` gercekten
 * basarili dondugunde gosterilir. Backend yoksa cagri hata ile doner ve kontrol
 * hata durumunu gosterir - asla sahte basari.
 */
export function SendRouteButton({
  label,
  idleHint,
  onSend,
  disabled = false,
}: SendRouteButtonProps) {
  const [state, setState] = useState<SendState>("ready");
  const [message, setMessage] = useState<string | null>(null);
  const reduced = useReducedMotion();

  async function handleClick() {
    setState("sending");
    setMessage(null);
    try {
      const result = await onSend();
      setState(result.ok ? "success" : "error");
      setMessage(result.message);
    } catch (err) {
      setState("error");
      setMessage(err instanceof Error ? err.message : "Gönderim başarısız oldu.");
    }
  }

  const classes = [styles.control];
  if (state === "error") classes.push(styles.errorState);
  if (state === "success") classes.push(styles.successState);

  const text =
    state === "sending"
      ? "Gönderiliyor…"
      : state === "success"
        ? "Gönderildi"
        : state === "error"
          ? "Gönderilemedi"
          : label;

  return (
    <div className={styles.wrap}>
      <button
        type="button"
        className={classes.join(" ")}
        onClick={handleClick}
        disabled={disabled || state === "sending"}
        aria-busy={state === "sending" || undefined}
      >
        <span className={styles.rail} aria-hidden="true">
          <motion.span
            className={styles.dot}
            initial={false}
            animate={{ x: state === "sending" ? 48 : state === "success" ? 48 : 0 }}
            transition={
              reduced
                ? { duration: 0 }
                : state === "sending"
                  ? { duration: 0.9, repeat: Infinity, ease: "easeInOut" }
                  : { type: "spring", stiffness: 300, damping: 26 }
            }
          />
        </span>
        {text}
      </button>

      <p
        className={`${styles.message} ${
          state === "error" ? styles.messageError : styles.messageIdle
        }`}
        aria-live="polite"
      >
        {message ?? idleHint ?? ""}
      </p>
    </div>
  );
}
