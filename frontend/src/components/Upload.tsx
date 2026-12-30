import { useId, useState } from "react";
import styles from "./Upload.module.css";

const MAX_BYTES = 10 * 1024 * 1024; // 10 MB on eleme siniri
const ACCEPT = "application/pdf";

export interface UploadProps {
  label: string;
  hint: string;
}

/**
 * Belge secme alani (docs/DESIGN.md s.8/s.9.11).
 *
 * DURUSTLUK: Bu surumde backend YOK. Secilen dosya yalnizca TARAYICIDA onizlenir,
 * hicbir yere yuklenmez. Tur/boyut kontrolu gercekten calisir ama on elemedir;
 * nihai gecerlilik sunucuda dogrulanir. Dosya secmek AI denetimi veya komisyon
 * onayi anlamina GELMEZ.
 */
export function Upload({ label, hint }: UploadProps) {
  const inputId = useId();
  const [file, setFile] = useState<File | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [dragging, setDragging] = useState(false);

  function accept(selected: File | undefined) {
    if (!selected) return;
    if (selected.type !== ACCEPT) {
      setFile(null);
      setError("Yalnızca PDF kabul edilir. Seçilen dosyanın türü uygun değil.");
      return;
    }
    if (selected.size > MAX_BYTES) {
      setFile(null);
      setError("Dosya 10 MB sınırını aşıyor.");
      return;
    }
    setError(null);
    setFile(selected);
  }

  return (
    <div
      className={`${styles.zone} ${dragging ? styles.zoneActive : ""}`}
      onDragOver={(e) => {
        e.preventDefault();
        setDragging(true);
      }}
      onDragLeave={() => setDragging(false)}
      onDrop={(e) => {
        e.preventDefault();
        setDragging(false);
        accept(e.dataTransfer.files[0]);
      }}
    >
      <p className={styles.hint}>{hint}</p>

      <input
        id={inputId}
        type="file"
        accept={ACCEPT}
        className={styles.input}
        onChange={(e) => accept(e.target.files?.[0])}
      />
      <label htmlFor={inputId} className={styles.labelBtn}>
        {label}
      </label>

      {error && (
        <p className={styles.error} role="alert">
          {error}
        </p>
      )}

      {file && (
        <div className={styles.preview}>
          <span className={styles.fileName}>{file.name}</span>
          <span className={styles.fileMeta}>
            {(file.size / 1024).toFixed(0)} KB · {file.type}
          </span>
          <span className={styles.notUploaded}>
            Yalnızca tarayıcıda seçildi — sunucuya YÜKLENMEDİ. Bu sürümde yükleme uç noktası yok.
          </span>
        </div>
      )}
    </div>
  );
}
