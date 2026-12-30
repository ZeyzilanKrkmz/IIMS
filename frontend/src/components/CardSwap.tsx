import { type ReactNode, useEffect, useId, useRef, useState } from "react";

/* ══ Card swap ════════════════════════════════════════════
   Bencho "Card swap" (MIT, bencho.dev/licence) uyarlamasi.

   Bu projeye uyarlamalar (DESIGN 11): (1) foto yerine proje icerigi
   (SwapItem.node) gosterilir; (2) tasarim token'lari projeye eslenir
   (--fill-slab -> surface-card, --fill-on -> text-primary; CSS'te);
   (3) DESIGN 8 geregi KLAVYE erisimi + ARIA eklendi (Bencho surumunde
   yoktu); (4) otomatik dongu varsayilan KAPALI (zaten Bencho'da da oyle).
   Bencho'nun fiziksel surukle/firlat mekanigi ve aciklayici yorumlari
   korundu - kopyalamayi degerli kilan sey bu yorumlar.

   ── A CARD IS ITS SLOT ──────────────────────────────────
   The order is the only state: which card is in front, which is
   behind it. A slot is a fixed transform, so moving a card is
   changing its slot and letting the transition carry it - the card
   sent back takes the back slot's paint order AT ONCE and travels
   there behind the others. That needs the paint order to be the
   z-index and not the depth, so the stage is flat (no preserve-3d)
   and the perspective sits on the stage itself. */

const STEP_X = 26;
const STEP_Y = 20;
const STEP_Z = 60;

const slot = (k: number) =>
  `translate3d(${k * STEP_X}px, ${-k * STEP_Y}px, ${-k * STEP_Z}px) skewY(5deg)`;

export interface SwapItem {
  id: string;
  node: ReactNode;
}

export function CardSwap({
  items,
  label,
  /* off by default: a stack that reshuffles itself on a timer is a
     thing that keeps moving while you are reading the page */
  auto = false,
  every = 4,
}: {
  items: readonly SwapItem[];
  label: string;
  auto?: boolean;
  every?: number;
}) {
  const [order, setOrder] = useState(items.map((c) => c.id));
  const els = useRef<Record<string, HTMLDivElement | null>>({});
  const groupId = useId();
  const st = useRef({
    hover: false,
    drag: null as null | { id: string; real: boolean; pid: number; x: number; y: number; dx: number; dy: number; t: number },
  });
  const n = items.length;
  const frontId = order[0];

  /* every card goes back to its slot: no drag survives a swap, so a
     card can never be left holding where a hand once put it */
  const settle = () => {
    for (const el of Object.values(els.current)) if (el) { el.style.transition = ""; el.style.transform = ""; }
  };

  /* send the front card to the back: it takes the back slot now, from
     wherever it is - the front slot, or where a drag left it */
  const swap = () => {
    settle();
    setOrder((o) => [...o.slice(1), o[0]]);
  };

  /* ── the drag ────────────────────────────────────────────
     Only the card that was grabbed moves, and the window hears the
     gesture, so it cannot be lost off the edge of the block. Past a
     little way the card is on a rubber band, so a long drag cannot
     carry it out of the block. */
  const unhook = useRef(() => {});
  useEffect(() => () => unhook.current(), []);
  const grab = (e: React.PointerEvent<HTMLDivElement>, id: string, front: boolean) => {
    const s = st.current;
    if (s.drag && e.nativeEvent.isTrusted && !s.drag.real) { unhook.current(); s.drag = null; settle(); }
    if (!front || s.drag || e.button !== 0) return;
    const el = e.currentTarget;
    s.drag = { id, real: e.nativeEvent.isTrusted, pid: e.pointerId, x: e.clientX, y: e.clientY, dx: 0, dy: 0, t: performance.now() };
    el.style.transition = "none";
    const rub = (d: number) => 160 * Math.tanh(d / 160);
    const mine = (ev: PointerEvent) => !!s.drag && ev.pointerId === s.drag.pid && ev.isTrusted === s.drag.real;
    const mv = (ev: PointerEvent) => {
      if (!mine(ev) || !s.drag) return;
      const d = s.drag;
      d.dx = ev.clientX - d.x;
      d.dy = ev.clientY - d.y;
      const x = rub(d.dx), y = rub(d.dy);
      el.style.transform = `${slot(0)} translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) rotate(${(x * 0.05).toFixed(2)}deg)`;
    };
    const up = (ev: PointerEvent) => {
      if (!mine(ev) || !s.drag) return;
      const d = s.drag;
      s.drag = null;
      unhook.current();
      const far = Math.hypot(d.dx, d.dy);
      const quick = far / Math.max(1, performance.now() - d.t) > 0.6;
      /* a press, or a drag far or quick enough: to the back */
      if (ev.type !== "pointercancel" && (far < 6 || far > 70 || (quick && far > 24))) { swap(); return; }
      /* not far enough: it springs back into the front slot */
      settle();
    };
    window.addEventListener("pointermove", mv);
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", up);
    unhook.current = () => {
      window.removeEventListener("pointermove", mv);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", up);
      unhook.current = () => {};
    };
  };

  /* the timer: one swap every few seconds, unless a hand is on it */
  useEffect(() => {
    if (!auto) return;
    const id = window.setInterval(() => {
      if (!st.current.hover && !st.current.drag && !document.hidden) swap();
    }, Math.max(1.5, every) * 1000);
    return () => window.clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [auto, every, order]);

  return (
    <div
      className="csw"
      role="group"
      aria-roledescription="kart destesi"
      aria-label={label}
      onPointerEnter={() => { st.current.hover = true; }}
      onPointerLeave={() => { st.current.hover = false; }}
    >
      <div className="csw-stage">
        {items.map((c) => {
          const k = order.indexOf(c.id);
          const front = k === 0;
          return (
            <div
              key={c.id}
              ref={(el) => { els.current[c.id] = el; }}
              className="csw-card"
              data-front={front || undefined}
              aria-hidden={!front}
              /* the slot is a variable the stylesheet turns into the
                 transform; the drag writes the transform itself, which
                 wins until it is cleared */
              style={{ zIndex: n - k, ["--t" as string]: slot(k) }}
              onPointerDown={(e) => grab(e, c.id, front)}
              /* DESIGN 8: klavye ile de en one gelen karti geri gonder */
              tabIndex={front ? 0 : -1}
              onKeyDown={(e) => {
                if (!front) return;
                if (e.key === "Enter" || e.key === " " || e.key === "ArrowRight" || e.key === "ArrowDown") {
                  e.preventDefault();
                  swap();
                }
              }}
            >
              {c.node}
            </div>
          );
        })}
      </div>

      {/* Gorunur kontrol + nokta gostergesi (kesif ve a11y icin) */}
      <div className="csw-controls">
        <span className="csw-dots" aria-hidden="true">
          {items.map((c) => (
            <span key={c.id} className={`csw-dot${c.id === frontId ? " csw-dot--on" : ""}`} />
          ))}
        </span>
        <span id={`${groupId}-pos`} className="sr-only" aria-live="polite">
          {n} karttan biri önde
        </span>
        <button type="button" className="csw-next" onClick={swap} aria-label="Sonraki kart">
          Sonraki ›
        </button>
      </div>
    </div>
  );
}
