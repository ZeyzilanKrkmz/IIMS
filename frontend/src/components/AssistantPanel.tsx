import { useId, useRef, useState, type FormEvent } from "react";
import { useMutation } from "@tanstack/react-query";
import styles from "./AssistantPanel.module.css";
import { Button } from "./Button";
import { TextField } from "./TextField";
import { ApiError, askAssistant } from "@/lib/api";
import type { AssistantAnswer } from "@/types/assistant";

/** Backend sozlesmesiyle ayni ust sinir (AssistantQueryRequest.question). */
const MAX_QUESTION = 500;

function errorMessage(error: unknown): string {
  if (error instanceof ApiError) {
    if (error.reasonCode === "corpus_unavailable") {
      return "Asistan şu an kullanılamıyor: kural metni yüklenmedi.";
    }
    if (error.status === 0) return "Sunucuya bağlanılamadı. Birazdan tekrar deneyin.";
    return `Asistan isteği başarısız oldu (HTTP ${error.status}).`;
  }
  return "Asistan isteği başarısız oldu.";
}

function AnswerView({ result }: { result: AssistantAnswer }) {
  const state = result.refused ? "refused" : "answer";
  return (
    <div className={styles.result} data-state={state}>
      <p className={styles.answerText}>{result.answer}</p>
      {result.sources.length > 0 && (
        <p className={styles.sources}>{`Kaynak: ${result.sources.map((s) => s.label).join("; ")}`}</p>
      )}
      <p className={styles.disclaimer}>{result.disclaimer}</p>
      <p className={styles.provenance}>
        <span className={styles.tag}>Demo</span>
        {`Üretici: ${result.generator} · Korpus: ${result.corpus}`}
      </p>
    </div>
  );
}

/**
 * SSS asistani paneli (ADR-0007): kapanabilir, durumsuz, tek soru - tek cevap.
 *
 * Durumlar: kapali, bos, yukleniyor, cevap, ret, hata (503 ve ag dahil). Gonder
 * butonu bos/asiri uzun soruda ve istek surerken devre disidir; `inFlight` ref'i,
 * React yeniden cizmeden gelen ikinci tiklamayi da engeller. Cevap DAIMA sunucudan
 * gelir; hatada sahte cevap gosterilmez. Kisisel basvuru verisi tasinmaz.
 */
export function AssistantPanel() {
  const [open, setOpen] = useState(false);
  const [question, setQuestion] = useState("");
  const inFlight = useRef(false);
  const bodyId = useId();
  const mutation = useMutation({
    // Sarmalayici: TanStack, mutationFn'e degiskenin yaninda ek baglam da gecirir;
    // API istemcisi yalnizca soruyu almali.
    mutationFn: (value: string) => askAssistant(value),
    onSettled: () => {
      inFlight.current = false;
    },
  });

  const tooLong = question.length > MAX_QUESTION;
  const canSend = question.trim().length > 0 && !tooLong && !mutation.isPending;

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (!canSend || inFlight.current) return;
    inFlight.current = true;
    mutation.mutate(question.trim());
  }

  return (
    <section className={styles.panel} aria-label="SSS asistanı">
      <Button
        variant="secondary"
        aria-expanded={open}
        aria-controls={bodyId}
        onClick={() => setOpen((value) => !value)}
      >
        Asistan
      </Button>

      {open && (
        <div className={styles.body} id={bodyId}>
          <p className={styles.help}>
            Yalnızca resmî staj kuralları ve form metinleri hakkında sorabilirsiniz; başvurunuz veya
            belgeniz hakkında bilgi veremez. Yanıtlar bilgilendirme amaçlıdır.
          </p>

          <form className={styles.form} onSubmit={handleSubmit}>
            <TextField
              label="Sorunuz"
              value={question}
              onChange={setQuestion}
              error={tooLong ? `Soru en fazla ${MAX_QUESTION} karakter olabilir.` : null}
            />
            <span className={styles.counter}>{`${question.length}/${MAX_QUESTION}`}</span>
            <Button type="submit" disabled={!canSend} loading={mutation.isPending}>
              Sor
            </Button>
          </form>

          <div aria-live="polite">
            {mutation.isPending && <p className={styles.status}>Aranıyor</p>}
            {mutation.isError && (
              <p className={styles.error} role="alert">
                {errorMessage(mutation.error)}
              </p>
            )}
            {mutation.isSuccess && <AnswerView result={mutation.data} />}
          </div>
        </div>
      )}
    </section>
  );
}
