import { afterEach, describe, expect, it, vi } from "vitest";
import { ApiError, createApplication, submitApplication } from "@/lib/api";
import type { ApplicationState } from "@/lib/api";
import { submitRevisionToCommission } from "@/lib/submitRevision";

// createApplication/submitApplication mock'lanir; ApiError GERCEK sinif kalir ki
// submitRevision icindeki instanceof denetimi calissin.
vi.mock("@/lib/api", async () => {
  const actual = await vi.importActual<typeof import("@/lib/api")>("@/lib/api");
  return { ...actual, createApplication: vi.fn(), submitApplication: vi.fn() };
});

function appState(overrides: Partial<ApplicationState>): ApplicationState {
  return {
    application_id: "demo-app-bsv-2026-0147",
    owner_id: "demo-student",
    status: "DRAFT",
    version: 1,
    internship_type: "GÖNÜLLÜ",
    organization_name: "Örnek Teknoloji A.Ş. (sentetik)",
    submitted_at: null,
    ...overrides,
  };
}

afterEach(() => vi.clearAllMocks());

// Ogrencinin formda girdigi ornek degerler (sabit DEMO degil).
const INPUT = { internshipType: "Gönüllü", organizationName: "Deneme Kurumu" };

describe("submitRevisionToCommission", () => {
  it("DRAFT başvuruyu oluşturup gönderir ve sunucu durumunu bildirir", async () => {
    vi.mocked(createApplication).mockResolvedValue(appState({ status: "DRAFT", version: 1 }));
    vi.mocked(submitApplication).mockResolvedValue(appState({ status: "SUBMITTED", version: 2 }));

    const result = await submitRevisionToCommission(INPUT);

    expect(result.ok).toBe(true);
    expect(result.message).toMatch(/SUBMITTED/);
    expect(result.message).toMatch(/sürüm 2/);
    // Ekranin yansitabilmesi icin gercek durum da doner.
    expect(result.state?.status).toBe("SUBMITTED");
    expect(result.state?.version).toBe(2);
    // Basvuru, SABIT DEMO degil, GIRILEN kurum/tur ile olusturulur.
    expect(vi.mocked(createApplication)).toHaveBeenCalledWith(
      expect.objectContaining({
        internship_type: "Gönüllü",
        organization_name: "Deneme Kurumu",
        application_id: "demo-app-bsv-2026-0147",
      }),
    );
    // Submit, create'in döndürdüğü sürümle (1) çağrılır.
    expect(vi.mocked(submitApplication)).toHaveBeenCalledWith(
      "demo-app-bsv-2026-0147",
      1,
      expect.any(String),
    );
  });

  it("başvuru zaten DRAFT değilse göndermez, dürüstçe bildirir", async () => {
    vi.mocked(createApplication).mockResolvedValue(appState({ status: "SUBMITTED", version: 2 }));

    const result = await submitRevisionToCommission(INPUT);

    expect(result.ok).toBe(false);
    expect(result.message).toMatch(/Zaten/);
    expect(vi.mocked(submitApplication)).not.toHaveBeenCalled();
  });

  it("workflow hatasında SAHTE onay göstermez, reason_code'u bildirir", async () => {
    vi.mocked(createApplication).mockRejectedValue(
      new ApiError(409, "INVALID_TRANSITION", "İstek başarısız (HTTP 409)."),
    );

    const result = await submitRevisionToCommission(INPUT);

    expect(result.ok).toBe(false);
    expect(result.message).toMatch(/INVALID_TRANSITION/);
    // Durum okunamadi: ekran mock'a dusmeli, sahte durum uydurulmamali.
    expect(result.state).toBeNull();
  });

  it("ağ hatasında sunucuya bağlanılamadığını bildirir", async () => {
    vi.mocked(createApplication).mockRejectedValue(new ApiError(0, "NETWORK", "Sunucuya bağlanılamadı."));

    const result = await submitRevisionToCommission(INPUT);

    expect(result.ok).toBe(false);
    expect(result.message).toMatch(/NETWORK|bağlanılamadı/);
  });
});
