/*
 * Acilista basvuru durumunu backend'den geri okuyan TanStack Query hook'u.
 * (TASK-018'in ertelenen "B" yolu: yenilemede durum sifirlanmasin.)
 *
 * GET /applications/{id} sahip-okumadir. Backend SAFE DENIAL: eksik/sahipsiz basvuru
 * 403 doner (404 degil). Bu ekranda 403, "bu demo ogrenci icin henuz gorunur bir
 * basvuru yok" demektir (backend in-memory; yeniden baslayinca sifirlanir). Bu yuzden
 * 403 bir HATA DEGIL, "durum yok" (null) olarak ele alinir ve ekran mock akisina duser.
 * Diger hatalar (ag, 5xx, beklenmeyen 401) gercek hata olarak yuzeye cikar; sahte durum
 * UYDURULMAZ.
 *
 * Tek okuma, acilista: staleTime Infinity + refetchOnWindowFocus kapali -> acilista bir kez
 * okur, kendiliginden yeniden cekmez. Gonderim sonrasi cagiran `setQueryData` ile sunucunun
 * DONDURDUGU gercek durumu cache'e yazar; ayri bir istek atilmaz.
 */
import { useQuery } from "@tanstack/react-query";
import { ApiError, getApplication, type ApplicationState } from "@/lib/api";

/** Bu basvurunun durum sorgusunun kanonik cache anahtari (setQueryData icin de kullanilir). */
export function applicationQueryKey(applicationId: string): readonly [string, string] {
  return ["application-state", applicationId];
}

export function useApplicationState(applicationId: string) {
  return useQuery<ApplicationState | null>({
    queryKey: applicationQueryKey(applicationId),
    staleTime: Infinity,
    refetchOnWindowFocus: false,
    retry: false,
    queryFn: async () => {
      try {
        return await getApplication(applicationId);
      } catch (error) {
        // Safe-denial: bu aktor icin gorunur bir basvuru yok -> durum yok (hata degil).
        if (error instanceof ApiError && error.status === 403) return null;
        throw error;
      }
    },
  });
}
