/*
 * Gercek audit ledger'ini ceken TanStack Query hook'u.
 *
 * Akis: once fixture icin denetimi (idempotent) olustur, donen run_id ile ledger'i
 * getir. `fixture === null` ise sorgu CALISMAZ: o revizyon icin saklanmis bir
 * denetim kaydi yok demektir (sonuc UYDURULMAZ).
 */
import { useQuery } from "@tanstack/react-query";
import { createAudit, getAuditResults } from "@/lib/api";
import type { AuditResultsResponse } from "@/types/audit";

export function useAuditLedger(fixture: string | null, requestKey: string) {
  return useQuery<AuditResultsResponse>({
    queryKey: ["audit-ledger", fixture, requestKey],
    enabled: fixture !== null,
    queryFn: async () => {
      const header = await createAudit(requestKey, fixture as string);
      return getAuditResults(header.run_id);
    },
  });
}
