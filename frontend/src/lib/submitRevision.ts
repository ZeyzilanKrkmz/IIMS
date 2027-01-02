/*
 * "Revizyonu komisyona gonder" akisinin gercek workflow API'sine baglanmasi.
 *
 * Yasam dongusu: CreateApplication (DRAFT) -> SubmitApplication (SUBMITTED). Sonuc
 * SUNUCUDAN gelir; sahte onay uretilmez (RouteSendButton durustluk sozlesmesi).
 * Tek-basvuru modeli: sabit demo application_id; backend in-memory oldugundan
 * yeniden baslayinca sifirlanir. Makine denetimi FAIL bulsa bile submit engellenmez
 * (INV-16: makine sonucu kapi degildir; karari komisyon verir).
 */
import { ApiError, createApplication, submitApplication } from "@/lib/api";
import type { ApplicationState } from "@/lib/api";
import type { SendResult } from "@/components/RouteSendButton";

/**
 * Sabit demo basvuru kimligi. Acilista geri-okuma (useApplicationState) ile gonderim
 * akisi AYNI kimligi ve AYNI DEMO aktoru kullanmali ki okuma, yazilani gorsun.
 */
export const DEMO_APP_ID = "demo-app-bsv-2026-0147";

/** Ogrencinin formda girdigi basvuru alanlari (sabit DEMO degerler degil). */
export interface RevisionInput {
  internshipType: string;
  organizationName: string;
}

/**
 * Gonderme sonucu. `SendResult`e ek olarak SUNUCUNUN bildirdigi gercek basvuru
 * durumunu tasir ki ekran bunu yansitabilsin. Durum okunamadiginda (ag/HTTP
 * hatasi) `state` null kalir: ekran eski/mock duruma duser, sahte durum uydurmaz.
 */
export interface SubmitRevisionOutcome extends SendResult {
  state: ApplicationState | null;
}

export async function submitRevisionToCommission(
  input: RevisionInput,
): Promise<SubmitRevisionOutcome> {
  try {
    // 1. Basvuruyu idempotent olustur (varsa mevcut durumu doner). DIKKAT: ayni
    //    idempotency anahtari yuzunden basvuru bir kez olustuktan sonra ILK girilen
    //    kurum/tur kalici olur; sonraki form degisiklikleri mevcut basvuruyu DEGISTIRMEZ
    //    (dogru idempotency davranisi). Sunucu G-05 guard'i bos alanlari reddeder.
    const app = await createApplication({
      idempotency_key: `create-${DEMO_APP_ID}`,
      application_id: DEMO_APP_ID,
      internship_type: input.internshipType,
      organization_name: input.organizationName,
    });

    if (app.status !== "DRAFT") {
      return {
        ok: false,
        state: app,
        message: `Zaten komisyona gönderilmiş (durum: ${app.status}). Bu sürümde başvuru sıfırlanmaz; yeni revizyon için komisyon kararı gerekir.`,
      };
    }

    // 2. DRAFT -> SUBMITTED.
    const submitted = await submitApplication(DEMO_APP_ID, app.version, `submit-${DEMO_APP_ID}`);
    return {
      ok: true,
      state: submitted,
      message: `Komisyona gönderildi (durum: ${submitted.status}, sürüm ${submitted.version}). Makine denetimi ayrı bir kayıttır; kabul/ret kararını komisyon verir.`,
    };
  } catch (error) {
    if (error instanceof ApiError) {
      const code = error.reasonCode ?? String(error.status);
      return {
        ok: false,
        state: null,
        message: `Gönderilemedi (${code}). Sunucu durumu korunur; sahte onay gösterilmez.`,
      };
    }
    return { ok: false, state: null, message: "Gönderilemedi: sunucuya bağlanılamadı." };
  }
}
