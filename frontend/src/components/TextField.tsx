import { useId } from "react";
import styles from "./TextField.module.css";

export interface TextFieldProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  hint?: string;
  maxLength?: number;
  /** Dogrulama hatasi metni; verilirse alan gecersiz sayilir. */
  error?: string | null;
}

/**
 * Tek satirlik, kontrollu metin girisi.
 *
 * NumberField ile ayni erisilebilirlik sozlesmesi: `label` htmlFor ile baglidir,
 * hata durumu `aria-invalid` + `aria-describedby` ile duyurulur ve hata mesaji
 * metindir - kirmizi kenarlik TEK gosterge degildir (s.9.8, s.9.9). Girdi mutate
 * edilmez; her degisiklik yeni degeri cagirana geri verir.
 */
export function TextField({
  label,
  value,
  onChange,
  placeholder,
  hint,
  maxLength,
  error = null,
}: TextFieldProps) {
  const id = useId();
  const invalid = Boolean(error);

  return (
    <div className={styles.field}>
      <label className={styles.label} htmlFor={id}>
        {label}
      </label>

      <div className={`${styles.box} ${invalid ? styles.invalid : ""}`}>
        <input
          id={id}
          className={styles.input}
          type="text"
          value={value}
          placeholder={placeholder}
          maxLength={maxLength}
          autoComplete="off"
          aria-invalid={invalid}
          aria-describedby={invalid ? `${id}-error` : hint ? `${id}-hint` : undefined}
          onChange={(e) => onChange(e.target.value)}
        />
      </div>

      {invalid ? (
        <p className={styles.error} id={`${id}-error`} role="alert">
          <span aria-hidden="true">!</span>
          {error}
        </p>
      ) : hint ? (
        <p className={styles.hint} id={`${id}-hint`}>
          {hint}
        </p>
      ) : null}
    </div>
  );
}
