import { applicationStatus } from "./status";

/**
 * Acilis sahnesindeki "surec hatti" (devre semasi) icin basvuru akisi.
 *
 * KAYNAK: backend'deki gecis tablosu,
 * `backend/app/modules/workflow/transitions.py` (_SIMPLE_TRANSITIONS ve
 * _DECISION_TARGETS) ile `models.py` icindeki `ApplicationStatus`.
 * Buradaki dugum ve kenarlar O TABLONUN aynisidir; uydurulmus ya da
 * "ornek" bir staj akisi DEGILDIR.
 *
 * NE IDDIA ETMEZ
 * - Resmi surec tanimi degildir. docs/00 s.3'te resmi gecis tanimi hala
 *   PROPOSED; bu sema yalnizca KODDAKI tabloyu gosterir (ayni uyari
 *   `lib/status.ts` icinde de yazili).
 * - Makine denetimi bir gecis DEGILDIR: ayri bir kenar olarak, kesik cizgiyle
 *   ve "kanit" etiketiyle cizilir. Karari komisyon verir.
 * - Tabloda karsiligi olmayan durumlar (ADMIN_PENDING, ACTIVE, ...) bagli
 *   olmayan pad olarak, "bu dilimde bagli degil" notuyla gosterilir.
 */

export type FlowStatus =
  | "DRAFT"
  | "SUBMITTED"
  | "VALIDATING"
  | "REVIEW_PENDING"
  | "APPROVED"
  | "REJECTED"
  | "REVISION_REQUIRED";

export interface FlowNode {
  id: FlowStatus;
  /** Hat uzerindeki yeri: 0..1 yatay, 0..1 dikey. */
  x: number;
  y: number;
  /** TR etiket `applicationStatus()` ile uretilir: iki yerde ayri yazilmaz. */
  label: string;
}

export interface FlowEdge {
  from: FlowStatus;
  to: FlowStatus;
  /** Gecisi tetikleyen komut (backend CommandKind / ReviewDecision). */
  command: string;
}

function node(id: FlowStatus, x: number, y: number): FlowNode {
  return { id, x, y, label: applicationStatus(id).label };
}

/** Ana hat: DRAFT -> SUBMITTED -> VALIDATING -> REVIEW_PENDING, sonra karar. */
export const FLOW_NODES: readonly FlowNode[] = [
  node("DRAFT", 0.08, 0.5),
  node("SUBMITTED", 0.29, 0.5),
  node("VALIDATING", 0.5, 0.5),
  node("REVIEW_PENDING", 0.71, 0.5),
  node("APPROVED", 0.93, 0.26),
  node("REJECTED", 0.93, 0.5),
  node("REVISION_REQUIRED", 0.93, 0.74),
];

export const FLOW_EDGES: readonly FlowEdge[] = [
  { from: "DRAFT", to: "SUBMITTED", command: "SUBMIT" },
  { from: "SUBMITTED", to: "VALIDATING", command: "START_VALIDATION" },
  { from: "VALIDATING", to: "REVIEW_PENDING", command: "FINALIZE_VALIDATION" },
  { from: "REVIEW_PENDING", to: "APPROVED", command: "APPROVE" },
  { from: "REVIEW_PENDING", to: "REJECTED", command: "REJECT" },
  { from: "REVIEW_PENDING", to: "REVISION_REQUIRED", command: "REQUEST_REVISION" },
];

/**
 * Makine denetimi: gecis DEGIL, yan hat. VALIDATING sirasinda calisir ve
 * ciktisi komisyona KANIT olarak gider; karari komisyon verir.
 */
export const AUDIT_BRANCH = {
  /** Hangi dugumun altinda durur. */
  from: "VALIDATING" as FlowStatus,
  /** Ciktisi hangi dugume kanit olarak gider. */
  to: "REVIEW_PENDING" as FlowStatus,
  y: 0.86,
  label: "Makine denetimi (K)",
  note: "kanıt — karar değil",
} as const;

/**
 * `ApplicationStatus` icinde tanimli ama bu dilimde HICBIR gecisi olmayan
 * durumlar (models.py: "defined for fidelity ... no transitions this slice").
 * Semada bagli olmayan pad olarak gosterilirler.
 */
export const UNWIRED: readonly string[] = [
  "ADMIN_PENDING",
  "ACTIVE",
  "CHANGE_REQUESTED",
  "POST_INTERNSHIP_REVIEW",
  "COMPLETED",
  "ARCHIVED",
];

export function flowNode(id: FlowStatus): FlowNode {
  const n = FLOW_NODES.find((f) => f.id === id);
  if (!n) throw new Error(`bilinmeyen dugum: ${id}`);
  return n;
}
