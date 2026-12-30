/*
 * EK-1 formunun SEMATIK alan yerlesimi.
 *
 * ONEMLI: Bu GERCEK BIR PDF DEGILDIR ve gercek bir belgenin goruntusu degildir.
 * Gercek belge isleme/render katmani (BC-04) henuz yok. Burasi yalnizca
 * "secili maddenin formda hangi alana denk geldigini" gosteren teknik bir
 * sematik cizimdir; icinde hicbir gercek deger veya PII yoktur.
 *
 * Koordinatlar yuzde (%) cinsindendir.
 */

export interface SchematicRegion {
  ruleCode: string;
  /** Alan adi (deger degil, yalnizca etiket). */
  label: string;
  page: number;
  x: number;
  y: number;
  w: number;
  h: number;
}

export const SCHEMATIC_PAGES = [1, 2] as const;

export const SCHEMATIC_REGIONS: SchematicRegion[] = [
  // --- Sayfa 1: ogrenci ve firma kimlik blogu ---
  { ruleCode: "BR-EK1-025", label: "Şablon başlık bloğu", page: 1, x: 8, y: 5, w: 84, h: 9 },
  { ruleCode: "BR-EK1-000", label: "Belge türü / yönlendirme", page: 1, x: 8, y: 16, w: 40, h: 6 },
  { ruleCode: "BR-EK1-001", label: "Öğrenci numarası", page: 1, x: 8, y: 26, w: 40, h: 6 },
  { ruleCode: "BR-EK1-002", label: "Öğrenci adı soyadı", page: 1, x: 52, y: 26, w: 40, h: 6 },
  { ruleCode: "BR-EK1-003", label: "Kimlik numarası", page: 1, x: 8, y: 34, w: 40, h: 6 },
  { ruleCode: "BR-EK1-004", label: "Öğrenci e-posta / cep", page: 1, x: 52, y: 34, w: 40, h: 6 },
  { ruleCode: "BR-EK1-005", label: "Firma adı", page: 1, x: 8, y: 48, w: 84, h: 6 },
  { ruleCode: "BR-EK1-006", label: "Faaliyet alanı", page: 1, x: 8, y: 56, w: 40, h: 6 },
  { ruleCode: "BR-EK1-007", label: "Firma telefonu", page: 1, x: 52, y: 56, w: 40, h: 6 },
  { ruleCode: "BR-EK1-008", label: "Firma e-posta", page: 1, x: 8, y: 64, w: 40, h: 6 },
  { ruleCode: "BR-EK1-021", label: "Öğrenci onay tarihi", page: 1, x: 52, y: 78, w: 40, h: 6 },
  { ruleCode: "BR-EK1-022", label: "Öğrenci imzası", page: 1, x: 8, y: 78, w: 40, h: 12 },

  // --- Sayfa 2: staj kosullari ve yetkili blogu ---
  { ruleCode: "BR-EK1-009", label: "Çalışan sayısı", page: 2, x: 8, y: 8, w: 40, h: 6 },
  { ruleCode: "BR-EK1-010", label: "Mühendis sayısı", page: 2, x: 52, y: 8, w: 40, h: 6 },
  { ruleCode: "BR-EK1-011", label: "Yurt dışı stajı (E/H)", page: 2, x: 8, y: 18, w: 26, h: 6 },
  { ruleCode: "BR-EK1-013", label: "Cumartesi çalışma (E/H)", page: 2, x: 37, y: 18, w: 26, h: 6 },
  { ruleCode: "BR-EK1-014", label: "Ücret (E/H)", page: 2, x: 66, y: 18, w: 26, h: 6 },
  { ruleCode: "BR-EK1-012", label: "Staj başlangıç / bitiş", page: 2, x: 8, y: 28, w: 54, h: 6 },
  { ruleCode: "BR-EK1-026", label: "Staj gün sayısı", page: 2, x: 66, y: 28, w: 26, h: 6 },
  { ruleCode: "BR-EK1-015", label: "Yetkili adı soyadı", page: 2, x: 8, y: 44, w: 40, h: 6 },
  { ruleCode: "BR-EK1-016", label: "Yetkili görev unvanı", page: 2, x: 52, y: 44, w: 40, h: 6 },
  { ruleCode: "BR-EK1-017", label: "Yetkili e-posta", page: 2, x: 8, y: 52, w: 40, h: 6 },
  { ruleCode: "BR-EK1-018", label: "Yetkili telefonu", page: 2, x: 52, y: 52, w: 40, h: 6 },
  { ruleCode: "BR-EK1-019", label: "Firma kaşesi", page: 2, x: 8, y: 70, w: 38, h: 18 },
  { ruleCode: "BR-EK1-020", label: "Yetkili imzası", page: 2, x: 54, y: 70, w: 38, h: 18 },
];

export function regionFor(ruleCode: string): SchematicRegion | undefined {
  return SCHEMATIC_REGIONS.find((r) => r.ruleCode === ruleCode);
}
