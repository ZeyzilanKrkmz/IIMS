/**
 * Kural paketi surumunden (`RULE_PACK_VERSION`) okunabilir revizyon tarihi.
 *
 * Surum kimligi "S1-2026-10-17-v1" bicimindedir ve ICINDE paketin revizyon
 * tarihini tasir. Antet kutusunda gosterilen tarih BU tarihtir; uydurma ya da
 * "bugun" gibi turetilmis bir deger DEGILDIR.
 *
 * Bicim tutmazsa `null` doner ve cagiran taraf satiri hic gostermez - tahmin
 * edilmis bir tarih yazmaktansa bosluk birakilir (AGENTS.md: belirsiz olani
 * uygulanmis gibi gostermeyin).
 */
export function rulePackRevision(version: string): string | null {
  const m = /(\d{4})-(\d{2})-(\d{2})/.exec(version);
  if (!m) return null;
  const [, y, mo, d] = m;
  const month = Number(mo);
  const day = Number(d);
  // Takvim olarak gecerli mi? "2026-13-40" gibi bir dizgi tarih sayilmaz.
  if (month < 1 || month > 12 || day < 1 || day > 31) return null;
  return `${d}.${mo}.${y}`;
}
