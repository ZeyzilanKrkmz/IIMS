import { useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import { motion, useMotionValue, useSpring, useTransform, useReducedMotion } from "motion/react";
import styles from "./AvatarGroup.module.css";
import { TILT_SPRING } from "@/lib/motion";

export interface AvatarPerson {
  id: string;
  /** Sentetik bas harfler - gercek ad DEGIL. */
  initials: string;
  /** Rol etiketi (ornek: "Komisyon üyesi"). */
  role: string;
}

export interface AvatarGroupProps {
  people: AvatarPerson[];
  label: string;
  /** Gosterilecek en fazla avatar; kalani "+N" olarak yazilir. */
  max?: number;
  onSelect?: (id: string) => void;
}

/** Imlecin yataydaki konumu (px, grup icinde). -1 = imlec disarida. */
const OUTSIDE = -1;

/** Dock etkisinin yayilma yaricapi (px). */
const FALLOFF = 86;

/**
 * Yan yana avatar listesi: imlec yaklastikca avatarlar buyur (dock/wave) ve
 * uzerine gelinen avatarda disa dogru genisleyip seffaflasan bir hale (ripple)
 * calisir.
 *
 * Fizik: her avatarin olcegi imlece olan UZAKLIGIN fonksiyonudur ve `useSpring`
 * ile yumusatilir; bu yuzden imlec gectikce bir dalga gibi akar.
 *
 * Veri: bu projede gercek kullanici yok. `initials` sentetiktir; ekran
 * okuyucuya ROL okunur, kisisel veri tasinmaz.
 */
export function AvatarGroup({ people, label, max = 5, onSelect }: AvatarGroupProps) {
  const reduced = useReducedMotion();
  const ref = useRef<HTMLDivElement>(null);
  const pointerX = useMotionValue(OUTSIDE);
  const [hovered, setHovered] = useState<string | null>(null);

  const shown = people.slice(0, max);
  const rest = people.length - shown.length;

  function handleMove(event: ReactPointerEvent<HTMLDivElement>) {
    if (reduced) return;
    const rect = ref.current?.getBoundingClientRect();
    if (!rect) return;
    pointerX.set(event.clientX - rect.left);
  }

  return (
    <div
      ref={ref}
      className={styles.row}
      role="group"
      aria-label={label}
      onPointerMove={handleMove}
      onPointerLeave={() => {
        pointerX.set(OUTSIDE);
        setHovered(null);
      }}
    >
      {shown.map((person, i) => (
        <AvatarSlot
          key={person.id}
          person={person}
          index={i}
          pointerX={pointerX}
          reduced={Boolean(reduced)}
          hovered={hovered === person.id}
          onHover={setHovered}
          onSelect={onSelect}
        />
      ))}
      {rest > 0 && (
        <span className={styles.more}>
          +{rest} kişi daha
        </span>
      )}
    </div>
  );
}

function AvatarSlot({
  person,
  index,
  pointerX,
  reduced,
  hovered,
  onHover,
  onSelect,
}: {
  person: AvatarPerson;
  index: number;
  pointerX: ReturnType<typeof useMotionValue<number>>;
  reduced: boolean;
  hovered: boolean;
  onHover: (id: string | null) => void;
  onSelect?: (id: string) => void;
}) {
  const ref = useRef<HTMLDivElement>(null);

  // Imlecin bu avatarin merkezine uzakligi -> olcek. Uzaklik buyudukce 1'e doner.
  const scale = useSpring(
    useTransform(pointerX, (x) => {
      if (reduced || x === OUTSIDE) return 1;
      const el = ref.current;
      const parent = el?.parentElement;
      if (!el || !parent) return 1;
      const center = el.offsetLeft + el.offsetWidth / 2;
      const distance = Math.abs(x - center);
      if (distance > FALLOFF) return 1;
      // Kosinus yumusatma: merkeze yakin 1.42, kenarda 1
      const t = 1 - distance / FALLOFF;
      return 1 + 0.42 * t * t;
    }),
    TILT_SPRING,
  );

  const lift = useTransform(scale, (s) => -(s - 1) * 14);

  return (
    <motion.div
      ref={ref}
      className={styles.slot}
      style={reduced ? undefined : { scale, y: lift, zIndex: hovered ? 10 : undefined }}
    >
      <button
        type="button"
        className={`${styles.avatar} ${styles[`r${index % 4}` as keyof typeof styles] as string}`}
        onPointerEnter={() => onHover(person.id)}
        onFocus={() => onHover(person.id)}
        onBlur={() => onHover(null)}
        onClick={() => onSelect?.(person.id)}
      >
        <span aria-hidden="true">{person.initials}</span>
        <span className="sr-only">{person.role}</span>
        {hovered && !reduced && (
          <motion.span
            className={styles.ripple}
            aria-hidden="true"
            initial={{ scale: 1, opacity: 0.55 }}
            animate={{ scale: 1.85, opacity: 0 }}
            transition={{ duration: 1.1, repeat: Infinity, ease: "easeOut" }}
          />
        )}
      </button>
      {hovered && (
        <span className={styles.tip} role="presentation">
          {person.role}
        </span>
      )}
    </motion.div>
  );
}
